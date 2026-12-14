// Server-only: tell the team the moment something breaks (WhatsApp via Interakt + email).
// Each alert key is throttled, so one problem never floods the phone.
//
// WhatsApp needs an APPROVED Interakt template (business-initiated message). Default template name: "ops_alert",
// language "en", one body variable {{1}}. Override with INTERAKT_ALERT_TEMPLATE / INTERAKT_ALERT_LANG.
import { catDb } from "./catServer";
import { sharedMailer, mailConfigured } from "./mail";

const WA_TO = () => String(process.env.ALERT_WHATSAPP || "7408344401").replace(/\D/g, "").slice(-10);
const EMAIL_TO = () => process.env.ALERT_EMAIL || "ipmcareeronline@gmail.com";
const TEMPLATE = () => process.env.INTERAKT_ALERT_TEMPLATE || "ops_alert";
const LANG = () => process.env.INTERAKT_ALERT_LANG || "en";
const ist = () => new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date());

// WhatsApp template variables cannot contain new lines, tabs or long runs of spaces
const waSafe = (s) => String(s || "").replace(/\s+/g, " ").trim().slice(0, 900);

async function withTimeout(p, ms) { return Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error("timeout")), ms))]); }

export async function sendWhatsAppAlert(text) {
  const key = process.env.INTERAKT_API_KEY;
  if (!key) return "no INTERAKT_API_KEY";
  const r = await withTimeout(fetch("https://api.interakt.ai/v1/public/message/", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Basic ${key}` },
    body: JSON.stringify({ countryCode: "+91", phoneNumber: WA_TO(), callbackData: "ops-alert", type: "Template", template: { name: TEMPLATE(), languageCode: LANG(), bodyValues: [waSafe(text)] } }),
  }), 6000);
  const body = await r.text().catch(() => "");
  return r.ok ? "wa ok" : `wa ${r.status} ${body.slice(0, 160)}`;
}

async function sendEmailAlert(text) {
  if (!mailConfigured()) return "mail not configured";
  await withTimeout(sharedMailer().sendMail({
    from: { name: "IPM Careers Alerts", address: "info@ipmcareer.com" }, to: EMAIL_TO(),
    subject: `⚠️ Site alert: ${String(text).slice(0, 80)}`,
    text: `${text}\n\nTime: ${ist()} IST`,
    html: `<div style="font-family:Arial,sans-serif;font-size:14px"><p><b>⚠️ Site alert</b></p><p>${String(text).replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]))}</p><p style="color:#888">${ist()} IST</p></div>`,
  }), 6000);
  return "email ok";
}

/**
 * opsAlert("report-failed", "IIMB mock: report failed for Riya", { throttleMin: 20 })
 * Never throws. Returns what happened.
 */
export async function opsAlert(key, text, { throttleMin = 30 } = {}) {
  const msg = `${text} (${ist()} IST)`;
  let db = null, row = null;
  try {
    db = catDb();
    const { data } = await db.from("ops_alerts").select("*").eq("key", key).maybeSingle();
    row = data;
    if (row?.last_sent_at && Date.now() - new Date(row.last_sent_at).getTime() < throttleMin * 60000) {
      await db.from("ops_alerts").update({ suppressed: (row.suppressed || 0) + 1, last_text: msg.slice(0, 1000), updated_at: new Date().toISOString() }).eq("key", key);
      return "throttled";
    }
    const extra = row?.suppressed ? ` (+${row.suppressed} similar since the last alert)` : "";
    const full = msg + extra;
    const res = await Promise.allSettled([sendWhatsAppAlert(full), sendEmailAlert(full)]);
    const result = res.map((x) => (x.status === "fulfilled" ? x.value : `err ${x.reason?.message || x.reason}`)).join(" | ");
    const up = { key, last_sent_at: new Date().toISOString(), sent_count: (row?.sent_count || 0) + 1, suppressed: 0, last_text: full.slice(0, 1000), last_result: result.slice(0, 500), updated_at: new Date().toISOString() };
    await db.from("ops_alerts").upsert(up, { onConflict: "key" });
    if (!/wa ok/.test(result)) console.error("opsAlert:", key, result);
    return result;
  } catch (e) {
    console.error("opsAlert failed", key, e?.message);
    return "error";
  }
}
