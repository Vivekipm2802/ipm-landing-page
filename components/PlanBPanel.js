// "Plan B" card for the CAT tools: shown when the (predicted or actual) percentile is under 70.
// Lists colleges whose OFFICIAL cut-off the student clears, the partner offer, and a one-tap opt-in
// to be contacted by colleges (only if the student agrees).
import { useState } from "react";
import Link from "next/link";
import c from "./PlanBPanel.module.css";
import { cutoffsFor, KIND_LABEL, FINDER_PATH } from "../lib/catCutoffs";
import { goHref, PARTNER_LINKS } from "../lib/partnerLinks";

export default function PlanBPanel({ percentile = null, below = false, lead = null, src = "cat-tool" }) {
  const [state, setState] = useState("idle");
  const p = below ? 50 : typeof percentile === "number" && Number.isFinite(percentile) ? percentile : null;
  if (p == null || p >= 70) return null;
  const shown = below ? "under 55" : Number.isInteger(p) ? String(p) : p.toFixed(2);
  const { ok, near } = cutoffsFor(p);
  const overall = ok.filter((x) => x.cat != null);
  const finder = `${FINDER_PATH}?p=${Math.floor(p)}&src=${encodeURIComponent(src)}`;
  const canOptIn = lead && lead.name && /^[6-9]\d{9}$/.test(String(lead.phone || ""));

  async function optIn() {
    if (state !== "idle") return;
    setState("busy");
    try {
      const r = await fetch("/api/mba-planb-lead", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: lead.name, phone: lead.phone, email: lead.email || "", percentile: p, consent: true, src }) });
      setState(r.ok ? "done" : "idle");
    } catch { setState("idle"); }
  }

  return (
    <section className={c.box} aria-label="MBA options for your percentile">
      <p className={c.kicker}>Plan B for {shown} percentile</p>
      <h3 className={c.title}>Under 70? You still have real MBA options.</h3>
      {overall.length > 0 ? (
        <ul className={c.list}>
          {overall.slice(0, 4).map((x) => (
            <li key={x.id}><b>{x.name.replace(/ \(.*?\)/, "")}</b> <span>{KIND_LABEL[x.kind]} {x.cat}</span></li>
          ))}
        </ul>
      ) : (
        <p className={c.text}>No college we track prints a CAT cut-off this low, but many colleges have no fixed cut-off and admit on your full profile.</p>
      )}
      {near.length > 0 && <p className={c.small}>Just above you: {near.slice(0, 3).map((x) => `${x.name.replace(/ \(.*?\)/, "")} (${x.cat})`).join(", ")}.</p>}
      <p className={c.small}>Only cut-offs printed on each college's official website. First Bridge Business School, Gurugram welcomes CAT, XAT or GMAT scores but does not require them: application fee ₹1,000 instead of ₹1,500 with code <b>{PARTNER_LINKS.fbbs.coupon}</b>. Scaler School of Business, Bengaluru (18-month PGP certificate, ₹23 lakh) selects on profile and interviews, with no CAT score needed.</p>
      <div className={c.actions}>
        <Link className={c.main} href={finder}>See all colleges for {shown} percentile →</Link>
        <a className={c.alt} href={goHref("fbbs", src)} target="_blank" rel="noopener noreferrer nofollow">Apply to First Bridge ↗</a>
        <a className={c.alt} href={goHref("scaler", src)} target="_blank" rel="noopener noreferrer nofollow">Apply to Scaler ↗</a>
      </div>
      {canOptIn && (
        <div className={c.optin}>
          {state === "done" ? <span>Done ✓ Colleges that accept your percentile may contact you.</span> : (
            <button type="button" onClick={optIn} disabled={state === "busy"}>{state === "busy" ? "Saving…" : "Let colleges that accept my percentile contact me"}</button>
          )}
        </div>
      )}
    </section>
  );
}
