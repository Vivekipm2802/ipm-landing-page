// POST /api/iimb-mock/start
// Body: { name, phone, email, city, major, sop, utm }
// Creates a mock-interview session and returns { uid, question } (the first, fixed panel question).
import { catDb } from "../../../lib/catServer";
import { notifyLead } from "../../../lib/leadNotify";
import { opsAlert } from "../../../lib/opsAlert";
import { MAJORS, MAX_SESSIONS_PER_DAY, SOP_MAX, openingLine, majorLabel } from "../../../lib/iimbMock";

// IIMB mock interview leads are not CAT leads: they go to the IPM Careers inbox, not the CAT/MBA lead inbox.
const IIMB_LEADS_TO = process.env.IIMB_LEADS_TO || "ipmcareeronline@gmail.com";

const clip = (v, n = 200) => String(v == null ? "" : v).trim().slice(0, n);

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Only POST allowed" });
  res.setHeader("Cache-Control", "no-store");
  const b = req.body || {};
  const name = clip(b.name, 80);
  const email = clip(b.email, 200).toLowerCase();
  const phone = clip(b.phone, 20).replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  const city = clip(b.city, 80);
  const major = MAJORS.some((m) => m.key === b.major) ? b.major : "both";
  const sop = clip(b.sop, SOP_MAX);
  const utm = b.utm && typeof b.utm === "object" ? Object.fromEntries(Object.entries(b.utm).slice(0, 8).map(([k, v]) => [clip(k, 30), clip(v, 120)])) : null;

  if (name.length < 2) return res.status(400).json({ error: "Please enter your name." });
  if (!/^[6-9]\d{9}$/.test(phone)) return res.status(400).json({ error: "Please enter a valid 10-digit mobile number." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return res.status(400).json({ error: "Please enter a valid email address." });

  let db;
  try { db = catDb(); } catch { return res.status(500).json({ error: "Server is not configured. Please try again later." }); }

  // Fair use: a few full mocks per number per day (each mock uses AI time)
  try {
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { count } = await db.from("iimb_mock_sessions").select("id", { count: "exact", head: true }).eq("phone", phone).gte("created_at", since);
    if ((count || 0) >= MAX_SESSIONS_PER_DAY) {
      return res.status(429).json({ error: `You have taken ${MAX_SESSIONS_PER_DAY} mock interviews in the last 24 hours. Come back tomorrow, or book a 1-on-1 mock with our mentors on WhatsApp.` });
    }
  } catch {}

  const question = openingLine(name, major);
  const turns = [{ role: "panel", speaker: "eco", phase: "intro", text: question, at: new Date().toISOString() }];
  const { data, error } = await db.from("iimb_mock_sessions")
    .insert({ name, phone, email, city, major, sop, turns, utm, user_agent: clip(req.headers["user-agent"], 300) })
    .select("uid").single();
  if (error || !data) {
    await opsAlert("iimb-start-failed", `IIMB mock: ${name || "a student"} could not start an interview (database error: ${String(error?.message || "no row").slice(0, 120)}).`, { throttleMin: 15 });
    return res.status(500).json({ error: "Could not start the interview. Please try again." });
  }

  await notifyLead("IIMB UG Mock Interview", {
    name, phone, email, City: city, Major: majorLabel(major), "Interview form pasted": sop ? `Yes (${sop.length} characters)` : "No",
    Report: `https://register.ipmcareer.com/iimb-mock-report/${data.uid}`, ...(utm || {}),
  }, "https://register.ipmcareer.com/iimb-ug-mock-interview", IIMB_LEADS_TO);

  return res.status(200).json({ uid: data.uid, question, speaker: "eco", phase: "intro", index: 0 });
}
