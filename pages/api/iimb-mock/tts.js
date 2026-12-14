// POST /api/iimb-mock/tts  Body: { uid, text, speaker: "ds" | "eco" }
// Returns audio/wav of the panelist speaking the line (Gemini 3.8 Flash-Lite TTS).
// Only works for a real, live interview session (so the endpoint cannot be used as a free TTS service).
// The client falls back to the browser's own voice if this fails or is slow.
import { catDb } from "../../../lib/catServer";
import { opsAlert } from "../../../lib/opsAlert";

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

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Only POST allowed" });
  const { uid, speaker } = req.body || {};
  const text = String(req.body?.text || "").replace(/\s+/g, " ").trim().slice(0, 600);
  if (!UUID.test(String(uid || "")) || !text || !VOICE[speaker]) return res.status(400).json({ error: "Bad request" });
  if (!process.env.GEMINI_API_KEY) return res.status(500).json({ error: "Not configured" });

  try {
    const { data } = await catDb().from("iimb_mock_sessions").select("status, created_at").eq("uid", uid).single();
    if (!data || data.status === "reported" || Date.now() - new Date(data.created_at).getTime() > 3 * 3600 * 1000) return res.status(403).json({ error: "Session not active" });
  } catch { return res.status(403).json({ error: "Session not active" }); }

  const t0 = Date.now();
  let audio = null;
  try { audio = await synth(text, speaker, true); }
  catch (e) {
    console.error("iimb-mock tts (styled) failed:", e?.name === "AbortError" ? "timeout" : e?.message);
    try { audio = await synth(text, speaker, false); } catch (e2) { console.error("iimb-mock tts failed:", e2?.name === "AbortError" ? "timeout" : e2?.message); }
  }
  if (!audio) {
    // Once a day at most: the free Gemini voice quota is used up, students now hear the browser voice
    await opsAlert("iimb-voice-unavailable", "IIMB mock: the natural professor voice is unavailable right now (usually the free daily Gemini voice limit). Students still get their interview, but hear the browser's robotic voice until the limit resets at about 1:30 PM IST. Turning on Gemini billing fixes this.", { throttleMin: 720 });
    return res.status(502).json({ error: "TTS unavailable" });
  }
  res.setHeader("Content-Type", "audio/wav");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-TTS-Ms", String(Date.now() - t0));
  return res.status(200).send(audio);
}

export const config = { maxDuration: 40 };
