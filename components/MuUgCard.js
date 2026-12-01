// A quiet, one-card nudge for UG aspirants: Masters' Union UG programmes as a backup option.
// Countdown is worked out in the browser so cached pages never show a stale number.
import { useEffect, useState } from "react";
import s from "./MuUgCard.module.css";
import { MU_PROGRAMMES, MU_COUPON, muHref, muDeadline } from "../lib/muUg";

export default function MuUgCard({ src = "site", title, text, style }) {
  const [dl, setDl] = useState(null);
  const [copied, setCopied] = useState(false);
  const copy = () => { try { navigator.clipboard.writeText(MU_COUPON.code); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {} };
  useEffect(() => { setDl(muDeadline()); }, []);
  return (
    <aside className={s.box} style={style}>
      <div className={s.head}>
        <p className={s.title}>{title || "Keeping a backup to the IIMs?"}</p>
        {dl && <span className={dl.open && dl.days <= 7 ? s.dateHot : s.date}>{dl.line}</span>}
      </div>
      <p className={s.text}>{text || "Masters' Union, Gurugram has 4-year UG programmes with its own online test. Apply now so you have an option in hand when IPMAT results come."}</p>
      <div className={s.coupon}>
        <span>🎟️ {MU_COUPON.off} off for IPM Careers students: use code</span>
        <button type="button" className={s.code} onClick={copy} aria-label={`Copy code ${MU_COUPON.code}`}>{copied ? "Copied ✓" : MU_COUPON.code}</button>
        <span className={s.when}>while applying</span>
      </div>
      <div className={s.chips}>
        {MU_PROGRAMMES.map((p) => (
          <a key={p.slug} className={s.chip} href={`${muHref(p.slug, src)}&c=1`} target="_blank" rel="noopener sponsored" onClick={copy}>{p.label} ↗</a>
        ))}
      </div>
      <p className={s.fine}>Tapping a programme copies the code for you · referral links · you apply on the official Masters&apos; Union site</p>
    </aside>
  );
}
