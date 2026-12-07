// A quiet, one-card nudge on CAT / XAT / MBA pages: First Bridge Business School, Gurugram, with our
// exclusive application-fee code. Tapping Apply copies the code; links go through /go/ so clicks are counted.
import { useState } from "react";
import s from "./MuUgCard.module.css";
import { goHref, PARTNER_LINKS } from "../lib/partnerLinks";

export default function FbbsCard({ src = "cat-site", style, featured = false }) {
  const code = PARTNER_LINKS.fbbs.coupon;
  const [copied, setCopied] = useState(false);
  const copy = () => { try { navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {} };
  return (
    <aside className={`${s.box} ${featured ? s.featured : ""}`} style={style} aria-label="First Bridge Business School application offer">
      {featured && <span className={s.featTag}>⭐ Featured · Admissions open</span>}
      <div className={s.head}>
        <p className={s.title}>{featured ? "First Bridge Business School, Gurugram" : "Applying to a few PGDMs this season?"}</p>
        <span className={s.date}>Rolling admissions · PGDM 2027-29</span>
      </div>
      <p className={s.text}>
        {featured ? "AICTE-approved PGDM" : "First Bridge Business School, Gurugram: AICTE-approved PGDM"} taught by industry practitioners, with a 6-month paid internship.
        CAT, XAT or GMAT scores are welcome but not mandatory.
      </p>
      <div className={s.coupon}>
        <span>🎟️ Application fee ₹1,000 instead of ₹1,500 with code</span>
        <button type="button" className={s.code} onClick={copy} aria-label={`Copy code ${code}`}>{copied ? "Copied ✓" : code}</button>
      </div>
      <div className={s.chips}>
        <a className={`${s.chip} ${featured ? s.chipMain : ""}`} href={`${goHref("fbbs", src)}&c=1`} target="_blank" rel="noopener sponsored" onClick={copy}>Apply with the code ↗</a>
        <a className={s.chip} href={goHref("fbbs-enquiry", src)} target="_blank" rel="noopener sponsored">Get a call from admissions ↗</a>
      </div>
      <p className={s.fine}>Tapping Apply copies the code for you · referral link · you apply on the official First Bridge site</p>
    </aside>
  );
}
