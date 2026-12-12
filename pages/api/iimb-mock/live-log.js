// POST /api/iimb-mock/live-log  Body: { uid, turns: [{ role: "panel"|"student", text }], final }
// Saves the transcript of a Gemini Live interview (sent from the browser as the conversation goes),
// so the report can be built from it. Only for live-mode sessions that are still open.
import { catDb } from "../../../lib/catServer";

const UUID = /^[0-9a-f-]{36}$/i;

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Only POST allowed" });
  res.setHeader("Cache-Control", "no-store");
  const { uid, final } = req.body || {};
  if (!UUID.test(String(uid || ""))) return res.status(400).json({ error: "Invalid session." });
  const raw = Array.isArray(req.body?.turns) ? req.body.turns.slice(0, 40) : [];
  const turns = raw
    .map((t) => ({ role: t?.role === "student" ? "student" : "panel", text: String(t?.text || "").replace(/\s+/g, " ").trim().slice(0, 4000) }))
    .filter((t) => t.text)
    .map((t, i) => (t.role === "panel" ? { ...t, speaker: "panel", phase: i === 0 ? "intro" : "live", model: "gemini-3.8-live" } : t));
  if (!turns.length) return res.status(400).json({ error: "Empty transcript." });

  const db = catDb();
  const { data: s } = await db.from("iimb_mock_sessions").select("status, mode, created_at").eq("uid", uid).single();
  if (!s || s.mode !== "live" || s.status !== "live") return res.status(409).json({ error: "Session not open." });
  if (Date.now() - new Date(s.created_at).getTime() > 3 * 3600 * 1000) return res.status(410).json({ error: "Session expired." });

  const at = new Date().toISOString();
  await db.from("iimb_mock_sessions").update({ turns: turns.map((t) => ({ ...t, at })), status: final ? "done" : "live", updated_at: at }).eq("uid", uid);
  return res.status(200).json({ ok: true, saved: turns.length });
}
