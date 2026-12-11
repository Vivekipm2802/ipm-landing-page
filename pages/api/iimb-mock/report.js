// POST /api/iimb-mock/report
// Body: { uid }
// Ends the interview (if still live) and builds the feedback report once. Returns { ok: true, uid }.
import { catDb } from "../../../lib/catServer";
import { MIN_ANSWERS_FOR_REPORT } from "../../../lib/iimbMock";
import { ask, reportPrompt, safeParse, normaliseReport } from "../../../lib/iimbMockServer";

const UUID = /^[0-9a-f-]{36}$/i;

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Only POST allowed" });
  res.setHeader("Cache-Control", "no-store");
  const { uid } = req.body || {};
  if (!UUID.test(String(uid || ""))) return res.status(400).json({ error: "Invalid session." });

  let db;
  try { db = catDb(); } catch { return res.status(500).json({ error: "Server is not configured." }); }
  const { data: s, error } = await db.from("iimb_mock_sessions").select("uid, name, major, sop, status, turns, report").eq("uid", uid).single();
  if (error || !s) return res.status(404).json({ error: "Session not found." });
  if (s.report) return res.status(200).json({ ok: true, uid });

  const turns = Array.isArray(s.turns) ? s.turns : [];
  const answers = turns.filter((t) => t.role === "student").length;
  if (answers < MIN_ANSWERS_FOR_REPORT) return res.status(400).json({ error: `Answer at least ${MIN_ANSWERS_FOR_REPORT} questions to get a report.` });

  const { qa, prompt } = reportPrompt(s);
  let report = null;
  try {
    const out = await ask({ tier: "report", prompt, json: true, maxTokens: 16000, temperature: 0.4, validate: (txt) => normaliseReport(safeParse(txt), qa) });
    report = out.value;
    if (report) report.model = out.model;
  } catch (e) { console.error("iimb-mock report: all models failed", e?.message); }
  if (!report) return res.status(502).json({ error: "The report could not be generated right now. Please tap retry in a minute." });

  await db.from("iimb_mock_sessions").update({ report, overall_score: report.overall, status: "reported", updated_at: new Date().toISOString() }).eq("uid", uid);
  return res.status(200).json({ ok: true, uid });
}

export const config = { maxDuration: 60 };
