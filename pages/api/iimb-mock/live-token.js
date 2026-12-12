// POST /api/iimb-mock/live-token  Body: { uid, model? }
// Mints a single-use Gemini Live ephemeral token for a real, active interview session.
// The model, voice and system instruction are locked into the token on the server (fieldMask), so the
// browser never sees the API key or the prompt; it may only add sessionResumption to reconnect.
import { catDb } from "../../../lib/catServer";
import { liveInstruction } from "../../../lib/iimbMockServer";

const UUID = /^[0-9a-f-]{36}$/i;
const MODELS = ["gemini-3.8-live", "gemini-3.8-live-extended-thinking"];
const VOICES = ["Charon", "Kore", "Puck", "Fenrir", "Aoede", "Orus", "Leda", "Zephyr"];

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Only POST allowed" });
  res.setHeader("Cache-Control", "no-store");
  const { uid } = req.body || {};
  const model = MODELS.includes(req.body?.model) ? req.body.model : MODELS[0];
  const voice = VOICES.includes(req.body?.voice) ? req.body.voice : "Charon";
  if (!UUID.test(String(uid || ""))) return res.status(400).json({ error: "Invalid session." });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "Not configured" });

  const db = catDb();
  const { data: s } = await db.from("iimb_mock_sessions").select("uid, name, major, sop, status, created_at, live_tokens").eq("uid", uid).single();
  if (!s || s.status !== "live" || Date.now() - new Date(s.created_at).getTime() > 3 * 3600 * 1000) return res.status(403).json({ error: "Session not active" });
  // A few tokens per interview (first connect + a couple of reconnects); stops the endpoint being reused as free Gemini Live access
  if ((s.live_tokens || 0) >= 4) return res.status(429).json({ error: "Too many live connections for this interview." });
  await db.from("iimb_mock_sessions").update({ live_tokens: (s.live_tokens || 0) + 1, mode: "live" }).eq("uid", uid);

  const now = Date.now();
  // With bidiGenerateContentSetup set and no fieldMask, Google uses this setup in full and ignores
  // whatever setup the browser sends, so the prompt and voice stay locked on the server.
  const setup = {
    model: `models/${model}`,
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } },
      ...(model.includes("extended-thinking") ? { thinkingConfig: { thinkingLevel: "low" } } : {}),
    },
    systemInstruction: { parts: [{ text: liveInstruction(s) }] },
    inputAudioTranscription: {},
    outputAudioTranscription: {},
  };
  try {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/auth_tokens", {
      method: "POST",
      headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        uses: 1,
        expireTime: new Date(now + 30 * 60 * 1000).toISOString(),
        newSessionExpireTime: new Date(now + 2 * 60 * 1000).toISOString(),
        bidiGenerateContentSetup: setup,
        // Lock these fields to the server's values; the browser may only add sessionResumption (to reconnect)
        fieldMask: "model,generationConfig,systemInstruction,inputAudioTranscription,outputAudioTranscription",
      }),
    });
    const data = await r.json();
    if (!r.ok || !data.name) {
      console.error("iimb-mock live-token failed:", r.status, data?.error?.message);
      return res.status(502).json({ error: "Live voice is not available right now.", detail: data?.error?.message || `HTTP ${r.status}` });
    }
    return res.status(200).json({ token: data.name, model, voice });
  } catch (e) {
    return res.status(502).json({ error: "Live voice is not available right now.", detail: e?.message });
  }
}
