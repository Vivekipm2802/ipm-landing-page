// POST /api/xat-score
// Body: { name, email, phone, category, city, url }  or  { ..., html } for an uploaded file
// Fetches the XAT response sheet (*.digialm.com), parses it, scores it with the XAT 2027 marking
// scheme (+1 / -0.25, 12 free skips then -0.10 each, GK separate), saves it and returns the scorecard.
import { parseXatSheet } from "../../lib/xatSheet";
import { scoreXat, EXAM_YEAR } from "../../lib/xatScoring";
import { xatDb, loadXatKeys, xatScoreColumns } from "../../lib/xatServer";
import { notifyLead } from "../../lib/leadNotify";

const MAX_BYTES = 6 * 1024 * 1024;
const HOST_OK = (h) => /^([a-z0-9-]+\.)*digialm\.com$/i.test(h);
const clip = (v, n = 200) => String(v == null ? "" : v).trim().slice(0, n);
const niceName = (n) => { const t = String(n || "").replace(/\s+/g, " ").trim(); return t && t === t.toUpperCase() ? t.toLowerCase().replace(/\b[a-z]/g, (ch) => ch.toUpperCase()) : t; };

async function fetchSheet(raw) {
  let target;
  try { target = new URL(String(raw || "").trim()); } catch { return { error: "Please paste the full XAT response sheet link." }; }
  if (target.protocol !== "https:" || !HOST_OK(target.hostname) || target.port) {
    return { error: "Only official XAT response sheet links from cdn.digialm.com are supported." };
  }
  if (!/\.html?$/i.test(target.pathname)) return { error: "This does not look like a response sheet link. It should end with .html" };
  target.hash = "";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const upstream = await fetch(target.toString(), {
      redirect: "manual",
      signal: controller.signal,
      headers: { "User-Agent": "Mozilla/5.0 (IPM Careers XAT Score Calculator)", Accept: "text/html" },
    });
    if (upstream.status !== 200) return { error: "This link has expired or is not public. Save the response sheet page and use 'Upload file' instead." };
    const html = await upstream.text();
    if (html.length > MAX_BYTES) return { error: "Response sheet is too large to process." };
    return { html, url: target.toString() };
  } catch (e) {
    return { error: e?.name === "AbortError" ? "The response sheet server took too long. Try again, or upload the saved page." : "Could not open the response sheet link. Try again, or upload the saved page." };
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Only POST allowed" });
  res.setHeader("Cache-Control", "no-store");

  const b = req.body || {};
  let name = clip(b.name, 120); // optional: read from the response sheet below
  const email = clip(b.email, 200).toLowerCase();
  const phone = clip(b.phone, 20).replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  const category = clip(b.category, 20);
  const city = clip(b.city, 80);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return res.status(400).json({ error: "Please enter a valid email address." });
  if (!/^[6-9]\d{9}$/.test(phone)) return res.status(400).json({ error: "Please enter a valid 10-digit mobile number." });

  const ping = (extra = {}) => notifyLead("XAT Score Calculator", { name, phone, email, Category: category, City: city, ...extra }, "https://register.ipmcareer.com/xat-score-calculator");
  const logFail = async (reason) => {
    try { await xatDb().from("cat_score_failures").insert({ name, email, phone, category, city, url: clip(b.url, 500) || null, input_mode: b.html ? "upload" : "link", reason: clip(`XAT: ${reason}`, 300) }); } catch {}
  };

  let html = "", responseUrl = null, mode = "link";
  if (typeof b.html === "string" && b.html.length > 0) {
    if (b.html.length > MAX_BYTES) { await Promise.all([ping({ Note: "XAT sheet upload too large" }), logFail("upload too large")]); return res.status(413).json({ error: "File is too large." }); }
    html = b.html; mode = "upload";
  } else {
    const got = await fetchSheet(b.url);
    if (got.error) { await Promise.all([ping({ Note: `XAT sheet not read: ${got.error}` }), logFail(got.error)]); return res.status(400).json({ error: got.error }); }
    html = got.html; responseUrl = got.url;
  }

  const parsed = parseXatSheet(html);
  if (parsed.error) { await Promise.all([ping({ Note: `XAT sheet not read: ${parsed.error}` }), logFail(`parse: ${parsed.error}`)]); return res.status(400).json({ error: parsed.error }); }

  if (name.length < 2) name = clip(niceName(parsed.candidate.name), 120) || "Student";

  let db;
  try { db = xatDb(); } catch { return res.status(500).json({ error: "Server is not configured. Please try again later." }); }

  const examYear = parsed.candidate.year && parsed.candidate.year >= 2015 && parsed.candidate.year <= EXAM_YEAR + 1 ? parsed.candidate.year : EXAM_YEAR;
  let keys = {};
  try {
    const need = parsed.answers.filter((a) => !a.k && a.q).map((a) => a.q);
    if (need.length) keys = await loadXatKeys(db, need, examYear);
  } catch (e) { console.error("xat-score: key lookup failed", e?.message); }

  const result = scoreXat(parsed.answers, keys, examYear);
  const row = {
    exam_year: examYear, name, email, phone, category, city,
    candidate_name: clip(parsed.candidate.name, 120),
    response_url: responseUrl,
    input_mode: mode,
    ...xatScoreColumns(result),
    updated_at: new Date().toISOString(),
  };

  // Same student + same sheet → update instead of adding a duplicate
  let uid = null;
  try {
    let q = db.from("xat_responses").select("id, uid").eq("exam_year", examYear).eq("phone", phone).limit(1);
    q = responseUrl ? q.eq("response_url", responseUrl) : q.eq("candidate_name", row.candidate_name);
    const { data: existing } = await q;
    if (existing && existing.length) {
      const { error } = await db.from("xat_responses").update(row).eq("id", existing[0].id);
      if (error) throw error;
      uid = existing[0].uid;
    } else {
      const { data, error } = await db.from("xat_responses").insert(row).select("uid").single();
      if (error) throw error;
      uid = data.uid;
    }
  } catch (e) { console.error("xat-score: save failed", e?.message); }

  let rank = null, count = null;
  const pinged = ping({
    Score: `${result.total} / ${result.part1Max} (VA&LR ${result.sections.VALR.score}, DM ${result.sections.DM.score}, QA&DI ${result.sections.QADI.score}, GK ${result.gk.score}; skip penalty ${result.penalty})`,
    Year: examYear,
    Report: uid ? `https://register.ipmcareer.com/xat-report/${uid}` : "",
  });
  const stats = (async () => {
    try {
      const { data } = await db.rpc("xat_score_stats", { p_year: examYear, p_score: result.total });
      if (data && data[0]) {
        count = Number(data[0].total_students) || null;
        rank = data[0].better_than_you != null ? Number(data[0].better_than_you) + 1 : null;
      }
    } catch {}
  })();
  await Promise.all([pinged, stats]);

  return res.status(200).json({
    uid, examYear,
    candidate: { name: parsed.candidate.name, year: examYear },
    warnings: parsed.warnings,
    result: {
      total: result.total, raw: result.raw, penalty: result.penalty, freeSkips: result.freeSkips, skippedPart1: result.skippedPart1,
      part1Max: result.part1Max, gk: result.gk, sections: result.sections,
      correct: result.correct, wrong: result.wrong, unattempted: result.unattempted,
      pendingKey: result.pendingKey, keySource: result.keySource,
      answers: result.answers.map(({ n, s, c, k, r, m }) => ({ n, s, c, k: r === "N" ? "" : k, r, m })),
    },
    rank, count,
  });
}

export const config = { api: { bodyParser: { sizeLimit: "4mb" }, responseLimit: "2mb" } };
