// POST /api/iimb-mock/report
// Body: { uid }
// Builds the feedback report once, with Claude Opus (ANTHROPIC_API_KEY). If Claude is unavailable it falls back
// to Gemini so the student is never left without a report.
// Returns 200 { ok, uid } when the report exists, 202 { pending } while another request is already writing it,
// 400 for too-short interviews and 502 if every model failed (the report page retries).
import { catDb } from "../../../lib/catServer";
import { MIN_ANSWERS_FOR_REPORT, pairQA } from "../../../lib/iimbMock";
import { ask, askClaude, reportPrompt, safeParse, normaliseReport } from "../../../lib/iimbMockServer";
import { opsAlert } from "../../../lib/opsAlert";

const UUID = /^[0-9a-f-]{36}$/i;
const LOCK_SECS = 170; // longer than one Claude attempt, so two tabs never pay for two reports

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
  if (pairQA(turns).length < MIN_ANSWERS_FOR_REPORT) return res.status(400).json({ error: `Answer at least ${MIN_ANSWERS_FOR_REPORT} questions to get a report.` });

  // Take the lock (only one request writes the report)
  const staleBefore = new Date(Date.now() - LOCK_SECS * 1000).toISOString();
  const { data: locked } = await db.from("iimb_mock_sessions")
    .update({ report_started_at: new Date().toISOString() })
    .eq("uid", uid).is("report", null)
    .or(`report_started_at.is.null,report_started_at.lt.${staleBefore}`)
    .select("uid");
  if (!locked || !locked.length) return res.status(202).json({ pending: true, uid });

  const { qa, delivery, prompt } = reportPrompt(s);
  const validate = (txt) => normaliseReport(safeParse(txt), qa, { delivery, sop: s.sop || "" });
  let report = null;
  try {
    const out = await askClaude({ prompt, validate });
    report = out.value; report.model = out.model;
  } catch (e) {
    console.error("iimb-mock report: Claude failed, falling back to Gemini:", e?.name === "AbortError" ? "timeout" : e?.message);
    try {
      const out = await ask({ tier: "report", prompt, json: true, maxTokens: 16000, temperature: 0.4, validate });
      report = out.value; report.model = out.model;
    } catch (e2) { console.error("iimb-mock report: all models failed", e2?.message); }
  }
  if (!report) {
    await db.from("iimb_mock_sessions").update({ report_started_at: null }).eq("uid", uid);
    await opsAlert("iimb-report-failed", `IIMB mock: the AI could not write the report for ${s.name || "a student"}. The report page keeps retrying by itself. Report link: https://register.ipmcareer.com/iimb-mock-report/${uid}`, { throttleMin: 20 });
    return res.status(502).json({ error: "The report could not be generated right now. Please tap retry in a minute." });
  }

  await db.from("iimb_mock_sessions").update({ report, overall_score: report.overall, status: "reported", updated_at: new Date().toISOString() }).eq("uid", uid);
  return res.status(200).json({ ok: true, uid });
}

export const config = { maxDuration: 300 };
