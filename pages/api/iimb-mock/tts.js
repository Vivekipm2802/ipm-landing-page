// POST /api/iimb-mock/tts  Body: { uid, text, speaker: "ds" | "eco" }
// Returns audio/wav of the panelist speaking the line (Gemini 3.8 Flash-Lite TTS).
// Only works for a real, live interview session (so the endpoint cannot be used as a free TTS service).
// The client falls back to the browser's own voice if this fails or is slow.
import { catDb } from "../../../lib/catServer";
import { opsAlert } from "../../../lib/opsAlert";
import { geminiReason } from "../../../lib/iimbMockServer";

const UUID = /^[0-9a-f-]{36}$/i;
const MODEL = process.env.IIMB_TTS_MODEL || "gemini-3.8-flash-lite-tts";
const VOICE = { ds: process.env.IIMB_TTS_VOICE_DS || "Charon", eco: process.env.IIMB_TTS_VOICE_ECO || "Kore", narrator: "Puck" };
const STYLE = {
  ds: "Calm, thoughtful Indian English male professor interviewing a Class 12 student for IIM Bangalore. Warm but serious, natural conversational pace, clear diction.",
  eco: "Composed, articulate Indian English female professor interviewing a Class 12 student for IIM Bangalore. Friendly but probing, natural conversational pace, clear diction.",
  narrator: "Upbeat, confident young Indian English narrator for a short social media video. Warm, energetic, clear, brisk pace.",
};

function wavFromPcm(pcm, rate = 24000) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8); h.write("fmt ", 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

async function synth(text, speaker, withStyle) {
  const key = process.env.GEMINI_API_KEY;
  const part = { text };
  if (withStyle) part.speech_metadata = { style: STYLE[speaker] };
  const body = {
    contents: [{ role: "user", parts: [part] }],
    generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE[speaker] } } } },
  };
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 15000);
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${key}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctrl.signal,
    });
    const data = await r.json();
    if (data.error) throw new Error(data.error.message || `TTS ${r.status}`);
    const p = (data.candidates?.[0]?.content?.parts || []).find((x) => x.inlineData);
    if (!p) throw new Error("no audio");
    const buf = Buffer.from(p.inlineData.data, "base64");
    const mime = String(p.inlineData.mimeType || "").toLowerCase();
    if (mime.includes("wav") || buf.slice(0, 4).toString() === "RIFF") return buf;
    const rate = Number((mime.match(/rate=(\d+)/) || [])[1]) || 24000;
    return wavFromPcm(buf, rate);
  } finally {
    clearTimeout(t);
  }
}

// Backup voice: ElevenLabs (calm Indian English professors). Used only when Gemini's voice fails and ELEVENLABS_API_KEY is set.
const EL_VOICE = {
  ds: process.env.IIMB_EL_VOICE_DS || "gWtQcILcL6LhSLaUvZWx",   // Karan: calm, authoritative Indian English male
  eco: process.env.IIMB_EL_VOICE_ECO || "nNRgGlLjuPRE3GCx084M", // Anjali: calm, articulate Indian English female
};
async function elevenSynth(text, speaker) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error("no ELEVENLABS_API_KEY");
  const voice = EL_VOICE[speaker] || EL_VOICE.ds;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 7000);
  try {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "xi-api-key": key, Accept: "audio/mpeg" },
      body: JSON.stringify({ text, model_id: process.env.IIMB_EL_MODEL || "eleven_flash_v2_5", voice_settings: { stability: 0.55, similarity_boost: 0.8 } }),
      signal: ctrl.signal,
    });
    if (!r.ok) throw new Error(`ElevenLabs ${r.status}: ${(await r.text().catch(() => "")).slice(0, 160)}`);
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 1000) throw new Error("ElevenLabs returned no audio");
    return buf;
  } finally {
    clearTimeout(t);
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Only POST allowed" });
  const { uid, speaker } = req.body || {};
  const text = String(req.body?.text || "").replace(/\s+/g, " ").trim().slice(0, 600);
  if (!UUID.test(String(uid || "")) || !text || !VOICE[speaker]) return res.status(400).json({ error: "Bad request" });
  if (!process.env.GEMINI_API_KEY && !process.env.ELEVENLABS_API_KEY) return res.status(500).json({ error: "Not configured" });

  try {
    const { data } = await catDb().from("iimb_mock_sessions").select("status, created_at").eq("uid", uid).single();
    if (!data || data.status === "reported" || Date.now() - new Date(data.created_at).getTime() > 3 * 3600 * 1000) return res.status(403).json({ error: "Session not active" });
  } catch { return res.status(403).json({ error: "Session not active" }); }

  const t0 = Date.now();
  let audio = null, mime = "audio/wav", why = null;
  try { audio = await synth(text, speaker, true); }
  catch (e) {
    console.error("iimb-mock tts (styled) failed:", e?.name === "AbortError" ? "timeout" : e?.message);
    why = geminiReason(e?.name === "AbortError" ? "timeout" : e?.message);
    // a billing or quota error will not fix itself on a retry, so go straight to the backup voice
    if (why.kind !== "credits" && why.kind !== "limit") {
      try { audio = await synth(text, speaker, false); } catch (e2) { console.error("iimb-mock tts failed:", e2?.name === "AbortError" ? "timeout" : e2?.message); }
    }
  }
  if (!audio && process.env.ELEVENLABS_API_KEY) {
    try {
      audio = await elevenSynth(text, speaker); mime = "audio/mpeg";
      await opsAlert("iimb-voice-elevenlabs", `IIMB mock: Gemini's voice is not working (${why ? why.text : "unknown error"}), so the professors now speak with the ElevenLabs backup voice. Students are not affected; this uses ElevenLabs credits.`, { throttleMin: 360 });
    } catch (e3) { console.error("iimb-mock tts elevenlabs failed:", e3?.name === "AbortError" ? "timeout" : e3?.message); }
  }
  if (!audio) {
    await opsAlert("iimb-voice-unavailable", `IIMB mock: the natural professor voice is unavailable (${why ? why.text : "Gemini voice error"}${process.env.ELEVENLABS_API_KEY ? "; the ElevenLabs backup also failed" : "; no ElevenLabs backup key is set"}). Students still get their interview, but hear the browser's robotic voice.`, { throttleMin: 360 });
    return res.status(502).json({ error: "TTS unavailable" });
  }
  res.setHeader("Content-Type", mime);
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-TTS-Ms", String(Date.now() - t0));
  return res.status(200).send(audio);
}

export const config = { maxDuration: 40 };
