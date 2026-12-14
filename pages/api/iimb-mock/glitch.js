// POST /api/iimb-mock/glitch  Body: { uid?, kind, msg }
// The interview page reports problems the student actually hit (mic blocked, network error, report failed...).
// Each kind is throttled in opsAlert, so this cannot flood the team's WhatsApp.
import { catDb } from "../../../lib/catServer";
import { opsAlert } from "../../../lib/opsAlert";

const KINDS = {
  "start-failed": "could not start the interview",
  "next-failed": "got an error after answering a question",
  "report-failed": "got an error when asking for the report",
  "mic-blocked": "has the microphone blocked (asked to allow it or type)",
  "no-speech-support": "is on a browser without speech typing (asked to type or use Chrome)",
  "live-dropped": "lost the live voice connection mid-interview",
  "test": "test alert",
};

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const b = req.body || {};
  const kind = KINDS[b.kind] ? b.kind : null;
  if (!kind) return res.status(400).json({ error: "unknown kind" });
  let who = "a student";
  if (/^[0-9a-f-]{36}$/i.test(String(b.uid || ""))) {
    try {
      const { data } = await catDb().from("iimb_mock_sessions").select("name, phone").eq("uid", b.uid).maybeSingle();
      if (data) who = `${data.name}${data.phone ? ` (${data.phone})` : ""}`;
    } catch {}
  }
  const ua = String(req.headers["user-agent"] || "");
  const dev = /iPhone|iPad/.test(ua) ? "iPhone/iPad" : /Android/.test(ua) ? "Android" : /Mac OS/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "other device";
  const br = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : /Firefox\//.test(ua) ? "Firefox" : "browser";
  const detail = String(b.msg || "").replace(/\s+/g, " ").slice(0, 160);
  const text = kind === "test"
    ? "IIMB mock: test alert. If you got this on WhatsApp, glitch alerts are working."
    : `IIMB mock: ${who} ${KINDS[kind]} on ${dev} ${br}${detail ? `. Message shown: "${detail}"` : ""}.`;
  const throttle = kind === "mic-blocked" || kind === "no-speech-support" ? 60 : kind === "test" ? 1 : 15;
  const result = await opsAlert(`iimb-client-${kind}`, text, { throttleMin: throttle });
  return res.status(200).json({ ok: true, result: kind === "test" ? result : undefined });
}
