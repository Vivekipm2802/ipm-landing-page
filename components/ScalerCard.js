// Scaler School of Business, Bengaluru (PGP in Management & Tech): shown right after the First Bridge card.
// Facts from scaler.com/school-of-business, /admission and /faq, checked 25 Dec 2026. Link goes through /go/ so clicks are counted.
import { useEffect, useState } from "react";
import s from "./MuUgCard.module.css";
import { goHref } from "../lib/partnerLinks";

const EARLY_BIRD_END = new Date("2026-12-27T23:59:59+05:30").getTime();

export default function ScalerCard({ src = "cat-site", style, featured = false }) {
  const [early, setEarly] = useState(false);
  useEffect(() => { setEarly(Date.now() <= EARLY_BIRD_END); }, []);
  return (
    <aside className={`${s.box} ${featured ? s.featured : ""}`} style={style} aria-label="Scaler School of Business admissions">
      {featured && <span className={s.featTag}>⭐ Featured · Admissions open</span>}
      <div className={s.head}>
        <p className={s.title}>{featured ? "Scaler School of Business, Bengaluru" : "Low CAT score, or no score at all?"}</p>
        <span className={early ? s.dateHot : s.date}>{early ? "Early bird: apply by 27 Dec 2026" : "2027 intake"}</span>
      </div>
      <p className={s.text}>
        {featured ? "18-month, full-time" : "Scaler School of Business, Bengaluru: 18-month, full-time"}{" "}
        PGP in Management &amp; Tech with a 3 to 6 month internship.
        Selection is on your profile, a video essay and interviews. CAT is not mandatory. Course fee ₹23 lakh; you get a PGP certificate, not an MBA degree.
      </p>
      <div className={s.chips}>
        <a className={`${s.chip} ${featured ? s.chipMain : ""}`} href={goHref("scaler", src)} target="_blank" rel="noopener sponsored">Apply to Scaler ↗</a>
      </div>
      <p className={s.fine}>Referral link · you apply on the official Scaler site{early ? " · application fee ₹500 in the early-bird round" : ""}</p>
    </aside>
  );
}
