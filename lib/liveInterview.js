// Browser-only: real-time voice interview with Gemini Live (WebSocket, mic in, audio out).
// The server mints a single-use ephemeral token with the prompt/voice locked in (/api/iimb-mock/live-token),
// so no API key or prompt ever reaches the browser.
//
// Usage:
//   const live = new LiveInterview({ uid, audioCtx, onState, onCaption, onTurns, onEnded, onFail });
//   await live.start();   // resolves once the panel session is set up, rejects if Live is unavailable
//   live.setMicMuted(true|false); await live.stop();

const WS_BASE = "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained";
const IN_RATE = 16000;
const OUT_RATE = 24000;
const KICKOFF = "(The student has just sat down and is ready. Begin the interview now with your greeting and first question.)";

const WORKLET = `
class MicTap extends AudioWorkletProcessor {
  process(inputs) { const ch = inputs[0] && inputs[0][0]; if (ch) this.port.postMessage(ch.slice(0)); return true; }
}
registerProcessor("mic-tap", MicTap);`;

function b64FromInt16(i16) {
  const u8 = new Uint8Array(i16.buffer, i16.byteOffset, i16.byteLength);
  let s = "";
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
function int16FromB64(b64) {
  const bin = atob(b64), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new Int16Array(u8.buffer, 0, Math.floor(u8.length / 2));
}

export function liveSupported() {
  return typeof window !== "undefined" && !!(window.AudioContext || window.webkitAudioContext) && !!window.WebSocket &&
    !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && typeof AudioWorkletNode !== "undefined";
}

export class LiveInterview {
  constructor({ uid, audioCtx, onState, onCaption, onTurns, onEnded, onFail }) {
    Object.assign(this, { uid, ctx: audioCtx, onState, onCaption, onTurns, onEnded, onFail });
    this.turns = [];
    this.panelBuf = ""; this.studentBuf = "";
    this.handle = null; this.token = null; this.model = null;
    this.stopped = false; this.micMuted = false; this.setupDone = false; this.kicked = false;
    this.nextTime = 0; this.sources = [];
    this.inBuf = []; this.inLen = 0;
    this.reconnects = 0; this.endPending = false;
  }

  emit(state) { if (this.state !== state) { this.state = state; this.onState && this.onState(state); } }
  speaking() { return this.ctx && this.ctx.currentTime < this.nextTime - 0.05; }
  panelCount() { return this.turns.filter((t) => t.role === "panel").length; }
  studentCount() { return this.turns.filter((t) => t.role === "student").length; }

  async start() {
    this.emit("connecting");
    if (this.ctx.state === "suspended") { try { await this.ctx.resume(); } catch {} }
    await this.startMic(); // mic first: no point using up a live token if there is no microphone
    const r = await fetch("/api/iimb-mock/live-token", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ uid: this.uid }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.token) throw new Error(j.error || "Live voice unavailable");
    this.token = j.token; this.model = j.model;
    await this.connect();
    this.tick = setInterval(() => this.poll(), 200);
  }

  async startMic() {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    const url = URL.createObjectURL(new Blob([WORKLET], { type: "application/javascript" }));
    await this.ctx.audioWorklet.addModule(url);
    this.src = this.ctx.createMediaStreamSource(this.stream);
    this.tap = new AudioWorkletNode(this.ctx, "mic-tap");
    this.mute = this.ctx.createGain(); this.mute.gain.value = 0; // keep the graph running without echoing the mic
    this.src.connect(this.tap); this.tap.connect(this.mute); this.mute.connect(this.ctx.destination);
    const ratio = this.ctx.sampleRate / IN_RATE;
    this.tap.port.onmessage = (e) => {
      if (!this.setupDone || this.stopped || !this.ws || this.ws.readyState !== 1) return;
      const f = e.data;
      // Downsample to 16 kHz by averaging
      const n = Math.floor(f.length / ratio), out = new Float32Array(n);
      for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let k = Math.floor(i * ratio); k < Math.min(f.length, Math.floor((i + 1) * ratio)); k++) { s += f[k]; c++; } out[i] = c ? s / c : 0; }
      this.inBuf.push(out); this.inLen += n;
      if (this.inLen < IN_RATE / 10) return; // send ~100 ms at a time
      const all = new Float32Array(this.inLen); let o = 0; for (const b of this.inBuf) { all.set(b, o); o += b.length; }
      this.inBuf = []; this.inLen = 0;
      let rms = 0; for (let i = 0; i < all.length; i++) rms += all[i] * all[i]; rms = Math.sqrt(rms / all.length);
      // While the panel is talking, only pass clearly louder speech (the student interrupting) so the
      // panel does not hear its own voice through laptop speakers
      const gate = this.micMuted || (this.speaking() && rms < 0.04);
      const i16 = new Int16Array(all.length);
      if (!gate) for (let i = 0; i < all.length; i++) { const v = Math.max(-1, Math.min(1, all[i])); i16[i] = v < 0 ? v * 0x8000 : v * 0x7fff; }
      this.send({ realtimeInput: { audio: { data: b64FromInt16(i16), mimeType: `audio/pcm;rate=${IN_RATE}` } } });
    };
  }

  connect() {
    return new Promise((resolve, reject) => {
      let settled = false;
      const ws = new WebSocket(`${WS_BASE}?access_token=${encodeURIComponent(this.token)}`);
      this.ws = ws; this.setupDone = false;
      const fail = (msg) => { if (!settled) { settled = true; reject(new Error(msg)); } };
      const timer = setTimeout(() => fail("Live connection timed out"), 10000);
      ws.onopen = () => this.send({ setup: { model: `models/${this.model}`, sessionResumption: this.handle ? { handle: this.handle } : {} } });
      ws.onerror = () => fail("Live connection error");
      ws.onclose = (e) => {
        clearTimeout(timer);
        if (!settled) { fail(`Live connection closed (${e.code}${e.reason ? `: ${e.reason}` : ""})`); return; }
        if (!this.stopped) this.reconnect(e);
      };
      ws.onmessage = async (ev) => {
        const raw = typeof ev.data === "string" ? ev.data : await ev.data.text();
        let m; try { m = JSON.parse(raw); } catch { return; }
        if (m.setupComplete) {
          clearTimeout(timer); this.setupDone = true;
          if (!settled) { settled = true; resolve(); }
          if (!this.kicked) { this.kicked = true; this.send({ realtimeInput: { text: KICKOFF } }); }
          this.emit("listening");
          return;
        }
        if (m.sessionResumptionUpdate?.resumable && m.sessionResumptionUpdate.newHandle) this.handle = m.sessionResumptionUpdate.newHandle;
        if (m.goAway) { setTimeout(() => { try { this.ws && this.ws.close(); } catch {} }, 500); return; }
        const sc = m.serverContent;
        if (!sc) return;
        if (sc.inputTranscription?.text) { this.studentBuf += sc.inputTranscription.text; this.onCaption && this.onCaption({ heard: this.studentBuf.trim() }); }
        const parts = sc.modelTurn?.parts || [];
        if (parts.length || sc.outputTranscription?.text) this.flushStudent();
        for (const p of parts) if (p.inlineData?.data) this.play(p.inlineData.data);
        if (sc.outputTranscription?.text) { this.panelBuf += sc.outputTranscription.text; this.onCaption && this.onCaption({ panel: this.panelBuf.trim() }); }
        if (sc.interrupted) { this.stopPlayback(); this.flushPanel(); }
        if (sc.turnComplete) this.flushPanel();
      };
    });
  }

  async reconnect(e) {
    if (this.stopped) return;
    if (!this.handle || this.reconnects >= 3) { this.giveUp(`Live voice dropped (${e?.code || "closed"})`); return; }
    this.reconnects++; this.emit("reconnecting");
    try { await this.connect(); } catch (err) { this.giveUp(err.message); }
  }

  giveUp(msg) {
    if (this.stopped) return;
    this.flushStudent(); this.flushPanel();
    this.cleanup();
    this.emit("failed");
    this.onFail && this.onFail(msg, this.turns.slice());
  }

  flushStudent() {
    const t = this.studentBuf.trim();
    if (t) { this.turns.push({ role: "student", text: t }); this.studentBuf = ""; this.onTurns && this.onTurns(this.turns.slice()); this.onCaption && this.onCaption({ heard: "" }); }
  }
  flushPanel() {
    const t = this.panelBuf.trim();
    if (!t) return;
    this.turns.push({ role: "panel", text: t }); this.panelBuf = "";
    this.onTurns && this.onTurns(this.turns.slice());
    // Closing line: the panel thanks the student and mentions the report, or 9+ panel turns
    if (this.panelCount() >= 9 || (this.panelCount() >= 5 && /feedback|report/i.test(t) && /thank/i.test(t))) this.endPending = true;
  }

  play(b64) {
    const i16 = int16FromB64(b64);
    if (!i16.length) return;
    const buf = this.ctx.createBuffer(1, i16.length, OUT_RATE);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < i16.length; i++) ch[i] = i16[i] / 0x8000;
    const s = this.ctx.createBufferSource();
    s.buffer = buf; s.connect(this.ctx.destination);
    const at = Math.max(this.ctx.currentTime + 0.03, this.nextTime);
    s.start(at); this.nextTime = at + buf.duration;
    this.sources.push(s);
    s.onended = () => { this.sources = this.sources.filter((x) => x !== s); };
    this.emit("panel");
  }
  stopPlayback() { for (const s of this.sources) { try { s.stop(); } catch {} } this.sources = []; this.nextTime = 0; }

  poll() {
    if (this.stopped) return;
    if (this.state === "panel" && !this.speaking()) this.emit("listening");
    if (this.endPending && !this.speaking()) { this.endPending = false; this.onEnded && this.onEnded(this.turns.slice()); }
  }

  setMicMuted(v) { this.micMuted = !!v; }
  send(obj) { try { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(obj)); } catch {} }

  cleanup() {
    this.stopped = true;
    clearInterval(this.tick);
    this.stopPlayback();
    try { this.ws && this.ws.close(); } catch {}
    try { this.tap && (this.tap.port.onmessage = null); this.src && this.src.disconnect(); this.tap && this.tap.disconnect(); this.mute && this.mute.disconnect(); } catch {}
    try { this.stream && this.stream.getTracks().forEach((t) => t.stop()); } catch {}
  }

  async stop() {
    if (this.stopped) return this.turns.slice();
    this.flushStudent(); this.flushPanel();
    this.cleanup();
    this.emit("ended");
    return this.turns.slice();
  }
}
