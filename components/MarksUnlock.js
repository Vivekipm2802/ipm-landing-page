// Lead capture for the "X marks in CAT" pages. The page shows the General picture for free; this card
// unlocks the IIMs and colleges that score clears for the student's own category (reserved-category
// minimums are much lower), saves the lead (tool "marks") and, under 70 percentile, shows the Plan B panel.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import s from "../pages/CatPlanner.module.css";
import { IIMS, CATEGORIES } from "../lib/iimCallData";
import { CAT_CUTOFFS } from "../lib/catCutoffs";
import PlanBPanel from "./PlanBPanel";

const KEY = "ipm_marks_lead";
const pickUtm = (q) => Object.fromEntries(Object.entries(q || {}).filter(([k]) => /^utm_|^src$|^gclid$|^fbclid$/.test(k)).slice(0, 8));

export default function MarksUnlock({ m, pct }) {
  const router = useRouter();
  const [f, setF] = useState({ name: "", phone: "", email: "", category: "", consent: false });
  const [state, setState] = useState("idle"); // idle | busy | done
  const [err, setErr] = useState("");
  const [lead, setLead] = useState(null);

  // Came back to another marks page: show the result without asking again
  useEffect(() => {
    try { const saved = JSON.parse(localStorage.getItem(KEY) || "null"); if (saved?.phone && saved?.category) { setLead(saved); setState("done"); } } catch {}
  }, []);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  async function submit(e) {
    e.preventDefault();
    const phone = f.phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
    if (f.name.trim().length < 2) return setErr("Please enter your name.");
    if (!/^[6-9]\d{9}$/.test(phone)) return setErr("Please enter a valid 10-digit mobile number.");
    if (!f.category) return setErr("Please choose your category.");
    if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) return setErr("Please check your email address.");
    setErr(""); setState("busy");
    const l = { name: f.name.trim(), phone, email: f.email.trim(), category: f.category };
    try {
      await fetch("/api/cat-predictor-lead", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool: "marks", ...l, partner_consent: f.consent, inputs: { marks: m }, outputs: { percentile: pct }, utm: pickUtm(router.query) }),
      });
    } catch {}
    try { localStorage.setItem(KEY, JSON.stringify(l)); } catch {}
    setLead(l); setState("done");
  }

  if (state === "done" && lead) {
    const cat = lead.category;
    const catLabel = (CATEGORIES.find((c) => c.key === cat) || {}).label || cat;
    const iims = pct == null ? [] : IIMS.filter((i) => i.min?.[cat]?.o != null && i.min[cat].o <= pct).map((i) => i.name.replace("IIM ", ""));
    const withMin = IIMS.filter((i) => i.min?.[cat]?.o != null).length;
    const colleges = pct == null ? [] : CAT_CUTOFFS.filter((c) => typeof c.cat === "number" && c.kind !== "sectional" && c.cat <= pct).map((c) => c.name);
    return (
      <>
        <div className={`${s.card} ${s.cardGold}`}>
          <h2 className={s.cardTitle}>{m} marks, {catLabel}: what you clear</h2>
          {pct == null ? (
            <p className={s.cardSub}>{m} marks is below the range where the data is reliable, so we cannot list colleges for it.</p>
          ) : (
            <>
              <p className={s.cardSub}>At about {pct.toFixed(2)} percentile you clear the {catLabel} overall minimum of <b style={{ color: "#f4f1ea" }}>{iims.length} of {withMin}</b> IIMs{iims.length ? `: ${iims.join(", ")}` : ""}.</p>
              {colleges.length > 0 && <p className={s.cardSub}>Other B-schools whose published CAT minimum you clear: {colleges.slice(0, 8).join(", ")}{colleges.length > 8 ? ` and ${colleges.length - 8} more` : ""}.</p>}
              <p className={s.cardSub}>Minimums make you eligible to be considered; sectional cutoffs and your profile decide calls.</p>
            </>
          )}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link href="/iim-call-predictor" className={s.btn}>Check my IIM calls with my profile →</Link>
            <Link href={`/mba-colleges-by-cat-percentile${pct != null ? `?p=${Math.floor(pct)}&src=cat-marks` : ""}`} className={s.btnGhost}>All colleges for my percentile</Link>
          </div>
        </div>
        {pct != null && pct < 70 && <PlanBPanel percentile={pct} lead={lead} src="cat-marks" />}
      </>
    );
  }

  return (
    <form className={`${s.card} ${s.cardGold}`} onSubmit={submit} noValidate>
      <h2 className={s.cardTitle}>Not General category? Your list is much longer</h2>
      <p className={s.cardSub}>The list below is for General candidates. NC-OBC, EWS, SC, ST and PwD minimums are lower. Tell us your category to see every IIM and B-school {m} marks clears for you. Free, takes 10 seconds.</p>
      <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
        <input className={s.input} placeholder="Your name" value={f.name} onChange={set("name")} autoComplete="name" />
        <input className={s.input} placeholder="Mobile number" value={f.phone} onChange={set("phone")} inputMode="numeric" autoComplete="tel" />
        <select className={s.select} value={f.category} onChange={set("category")} aria-label="Category">
          <option value="">Your category</option>
          {CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
        </select>
        <input className={s.input} placeholder="Email (optional)" value={f.email} onChange={set("email")} inputMode="email" autoComplete="email" />
      </div>
      <label className={s.check} style={{ display: "flex", gap: 8, marginTop: 10, fontSize: ".8rem", color: "#9a958c" }}>
        <input type="checkbox" checked={f.consent} onChange={set("consent")} />
        <span>Colleges that accept my percentile may contact me about admissions.</span>
      </label>
      {err && <p className={s.cardSub} style={{ color: "#f87171", margin: "8px 0 0" }}>{err}</p>}
      <button type="submit" className={`${s.btn} ${s.btnFull}`} style={{ marginTop: 12 }} disabled={state === "busy"}>{state === "busy" ? "Checking…" : "Show my IIMs and colleges →"}</button>
    </form>
  );
}
