// POST /api/mba-planb-lead → lead from "MBA colleges by CAT percentile" (and the Plan B panel in the CAT tools).
// Saves the student, emails the team, and (if they gave an email) sends them their shortlist.
import { catDb, cleanText, validPhone, normPhone } from "../../lib/catPlannerServer";
import { notifyLead } from "../../lib/leadNotify";
import { sharedMailer, mailConfigured } from "../../lib/mail";
import { cutoffsFor, KIND_LABEL, FINDER_PATH, CUTOFFS_CHECKED_ON } from "../../lib/catCutoffs";
import { PARTNER_LINKS, goHref } from "../../lib/partnerLinks";

const SITE = "https://register.ipmcareer.com";
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function shortlistEmail(name, p, to) {
  const { ok, near } = cutoffsFor(p);
  const f = (name || "").split(" ")[0];
  const row = (c) => `<li style="margin:0 0 8px"><b>${esc(c.name)}</b>: ${c.cat == null ? "section minimum only" : `${KIND_LABEL[c.kind]} ${c.cat} percentile`}<br><span style="color:#666;font-size:13px">${esc(c.detail)}</span></li>`;
  const fb = PARTNER_LINKS.fbbs;
  const html = `<div style="font-family:Arial,sans-serif;max-width:580px;line-height:1.5">
<h2 style="font-size:19px;margin:0 0 8px">${f ? `${esc(f)}, here` : "Here"} is your MBA shortlist for ${p} percentile</h2>
<p style="margin:0 0 14px;color:#444">Only cut-offs that colleges print on their own official websites (checked ${CUTOFFS_CHECKED_ON}). Every college decides on your full profile, so treat these as where you can apply, not a guarantee.</p>
<h3 style="font-size:15px;margin:16px 0 6px">Published CAT cut-off at or below ${p}</h3>
<ul style="padding-left:18px;margin:0">${ok.map(row).join("") || "<li>None of the colleges we track publish a cut-off this low. See the colleges below that do not use a fixed cut-off.</li>"}</ul>
${near.length ? `<h3 style="font-size:15px;margin:16px 0 6px">Just above you</h3><ul style="padding-left:18px;margin:0">${near.map(row).join("")}</ul>` : ""}
<h3 style="font-size:15px;margin:16px 0 6px">No fixed CAT cut-off: apply on your full profile</h3>
<p style="margin:0 0 8px"><b>First Bridge Business School, Gurugram (PGDM)</b>: CAT, XAT or GMAT welcome but not mandatory. Application fee ₹1,000 instead of ₹1,500 with code <b>${esc(fb.coupon)}</b>.<br><a href="${goHref("fbbs", "planb-email", true)}">Apply to First Bridge</a></p>
<p style="margin:0 0 8px"><b>Scaler School of Business, Bengaluru (PGP in Management &amp; Tech)</b>: 18 months, full-time. CAT not mandatory: selection is on your profile, a video essay and interviews. Course fee ₹23 lakh; you get a PGP certificate, not an MBA degree.<br><a href="${goHref("scaler", "planb-email", true)}">Apply to Scaler</a></p>
<p style="margin:16px 0"><a href="${SITE}${FINDER_PATH}?p=${encodeURIComponent(p)}" style="background:#f9a01b;color:#14110b;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:bold">See all colleges and exams still open</a></p>
<p style="color:#888;font-size:12px">You got this because you asked for your shortlist on IPM Careers. Reply to this email if you have a question.</p>
</div>`;
  return { from: { name: "IPM Careers", address: "info@ipmcareer.com" }, to, subject: `Your MBA shortlist for ${p} percentile in CAT`, html };
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Only POST allowed" });
  const b = req.body || {};
  const name = cleanText(b.name, 80);
  const phone = normPhone(b.phone);
  const email = cleanText(b.email, 120).toLowerCase();
  const p = Number(b.percentile);
  const city = cleanText(b.city, 60);
  const consent = b.consent === true;
  const src = cleanText(b.src, 40) || "finder";
  if (name.length < 2) return res.status(400).json({ error: "Please enter your name." });
  if (!validPhone(phone)) return res.status(400).json({ error: "Please enter a valid 10-digit WhatsApp number." });
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return res.status(400).json({ error: "Please check your email address." });
  if (!Number.isFinite(p) || p < 0 || p > 100) return res.status(400).json({ error: "Please enter your CAT percentile (0 to 100)." });
  const pct = Math.round(p * 100) / 100;

  const notify = notifyLead("MBA colleges by CAT percentile", {
    name, phone, email, "CAT percentile": pct, "Preferred city": city || "Any",
    "OK to share with colleges": consent ? "Yes" : "No", Source: src,
  }, `${SITE}${FINDER_PATH}`);

  let saved = false;
  try {
    const db = catDb();
    const row = { name, phone, email: email || null, percentile: pct, city: city || null, partner_consent: consent, src, updated_at: new Date().toISOString() };
    const { data: ex } = await db.from("mba_planb_leads").select("id, uses, partner_consent").eq("phone", phone).maybeSingle();
    if (ex) await db.from("mba_planb_leads").update({ ...row, partner_consent: consent || ex.partner_consent, uses: (ex.uses || 1) + 1 }).eq("id", ex.id);
    else await db.from("mba_planb_leads").insert({ ...row, utm: b.utm && typeof b.utm === "object" ? b.utm : null });
    saved = true;
  } catch (e) { console.error("planb lead save failed", e?.message); }

  let emailed = false;
  if (email && mailConfigured()) {
    try { await Promise.race([sharedMailer().sendMail(shortlistEmail(name, pct, email)), new Promise((_, r) => setTimeout(() => r(new Error("timeout")), 7000))]); emailed = true; }
    catch (e) { console.error("planb shortlist email failed", e?.message); }
  }
  await notify;
  return res.status(200).json({ ok: true, saved, emailed });
}
