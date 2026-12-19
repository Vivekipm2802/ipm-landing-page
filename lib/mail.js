// One place to send email. Since 4 Dec 2026 ALL IPM Careers email goes out from info@ipmcareer.com
// (Hostinger mailbox, SMTP cpl28.main-hosting.eu:465), on Vivek's instruction, until he says otherwise.
// Env: INFO_SMTP_USER (default info@ipmcareer.com), INFO_SMTP_PASS (+ optional INFO_SMTP_HOST / _PORT).
// Hostinger allows 200 emails an hour for the whole domain, so callers queue on failure and retry
// slowly (lib/leadNotify.js); nothing may loop on a failed send.
// Until INFO_SMTP_PASS is set, the old senders (ZeptoMail, then Gmail) are used so nothing stops.
// Server only.
import nodemailer from "nodemailer";

const INFO = () => ({
  host: process.env.INFO_SMTP_HOST || "cpl28.main-hosting.eu",
  port: Number(process.env.INFO_SMTP_PORT || 465),
  user: (process.env.INFO_SMTP_USER || "info@ipmcareer.com").trim(),
  pass: process.env.INFO_SMTP_PASS || "",
});
const GMAIL_USER = () => (process.env.GMAIL_USER || "ipmcareers24@gmail.com").trim();
const GMAIL_PASS = () => String(process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");

// 20 Dec 2026: the Hostinger plan (and its info@ mailbox) expired on 17 Dec. info@ipmcareer.com now sends
// through Resend (smtp.resend.com, user "resend", password = RESEND_API_KEY); incoming info@ mail is forwarded
// to Gmail by Cloudflare Email Routing. Gmail is a fallback ONLY for internal alerts (Vivek's rule: no student
// email from a Gmail account). Resend's free plan allows 100 emails a day: when it is used up, student
// emails fail and wait for the next run instead of falling back to Gmail.
const RESEND = () => String(process.env.RESEND_API_KEY || "").trim();
export const INFO_DOWN = !RESEND();

const creds = () => [
  RESEND() && { id: "resend", host: "smtp.resend.com", user: "resend", pass: RESEND(), port: 465, secure: true, ownFrom: true, from: INFO().user },
  GMAIL_PASS() && { id: "gmail", host: "smtp.gmail.com", user: GMAIL_USER(), pass: GMAIL_PASS(), port: 465, secure: true, ownFrom: true },
].filter(Boolean);

const transports = {};

export const mailConfigured = () => creds().length > 0;
export const senderAddress = () => { const c = creds()[0] || {}; return c.from || c.user || ""; };

// A mailbox can only send as itself: keep the display name, send from the mailbox address and point
// replies at the original From address.
function fromMailbox(msg, user) {
  const from = msg.from || {};
  const name = typeof from === "object" ? from.name : String(from).replace(/<.*>/, "").replace(/"/g, "").trim();
  const orig = typeof from === "object" ? from.address : (String(from).match(/<([^>]+)>/) || [])[1] || (String(from).includes("@") ? String(from).trim() : "");
  const replyTo = msg.replyTo || (orig && orig.toLowerCase() !== user.toLowerCase() ? orig : undefined);
  return { ...msg, from: { name: name || "IPM Careers", address: user }, replyTo };
}


// 7 Dec 2026: student emails end with the newest IPM Careers YouTube video + Subscribe.
// Skipped for internal addresses (lead/radar alerts) and for CAT/MBA emails. Never blocks a send.
const INTERNAL = /ipmcareeronline@gmail\.com|@ipmcareer\.com|vivekgurumantra/i;
async function ytFooter(msg) {
  try {
    const to = [].concat(msg.to || []).join(',');
    const subj = String(msg.subject || '');
    if (!msg.html || msg.noYt || !to || INTERNAL.test(to) || /\b(CAT|MBA|XAT|SNAP|NMAT|GMAT)\b/.test(subj)) return msg;
    const topic = /IIM ?B|Bangalore|UGAT/i.test(subj) ? 'iimb' : /JIPMAT/i.test(subj) ? 'jipmat' : /Christ/i.test(subj) ? 'christ' : /NPAT|NMIMS/i.test(subj) ? 'npat' : 'ipmat';
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 3000);
    const v = await fetch(`https://ipmcareer.com/api/latest-video/?topic=${topic}`, { signal: ctl.signal }).then((r) => r.json()).catch(() => null);
    clearTimeout(t);
    const sub = 'https://www.youtube.com/@IPMCareers?sub_confirmation=1';
    const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const block = `<div style="margin:24px 0 0;padding:14px 16px;border:1px solid #e5e7eb;border-radius:10px;font-family:Arial,sans-serif;font-size:14px;line-height:1.5">` +
      (v && v.id ? `<b>📺 New on our YouTube:</b> <a href="https://www.youtube.com/watch?v=${v.id}">${esc(v.title)}</a><br>` : '') +
      `<a href="${sub}">Subscribe to @IPMCareers</a> for free IPMAT strategy videos.</div>`;
    const html = /<\/body>/i.test(msg.html) ? msg.html.replace(/<\/body>/i, block + '</body>') : msg.html + block;
    const text = msg.text ? msg.text + `\n\n📺 ${v && v.id ? v.title + ': https://www.youtube.com/watch?v=' + v.id + '\n' : ''}Subscribe: ${sub}` : msg.text;
    return { ...msg, html, text };
  } catch { return msg; }
}
export async function sendMail(msg) {
  msg = await ytFooter(msg);
  let last = null;
  const internal = [].concat(msg.to || [], msg.cc || [], msg.bcc || []).every((x) => INTERNAL.test(String(x && x.address || x)));
  for (const c of creds().filter((c) => c.id !== "gmail" || internal)) {
    if (!transports[c.id]) {
      transports[c.id] = nodemailer.createTransport({ host: c.host, port: c.port, secure: c.secure, auth: { user: c.user, pass: c.pass },
        connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000 });
    }
    try {
      return await transports[c.id].sendMail(c.ownFrom ? fromMailbox(msg, c.from || c.user) : msg);
    } catch (e) {
      last = e;
      // fall through to the next sender only on login problems; on the last sender, give up
      if (c.id !== "resend" && !/535|534|auth|invalid login|credential|username and password/i.test(String(e?.message || ""))) throw e;
    }
  }
  throw last || new Error("Email is not configured");
}

export const sharedMailer = () => ({ sendMail });

// Drop-in for nodemailer.createTransport(...) in older API routes: whatever settings they pass,
// the email goes out from info@ipmcareer.com. Supports both promise and callback styles.
export function infoTransport() {
  return {
    sendMail(msg, cb) {
      const p = sendMail(msg);
      if (typeof cb === "function") { p.then((r) => cb(null, r), (e) => cb(e)); return undefined; }
      return p;
    },
    verify(cb) { if (typeof cb === "function") cb(null, true); return Promise.resolve(true); },
    close() {},
  };
}
