// "MBA colleges by CAT percentile": the finder used by /mba-colleges-by-cat-percentile and the 50/60/70 pages.
// Official cut-offs only (lib/catCutoffs.js); colleges without a published cut-off are listed separately.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { NextSeo } from "next-seo";
import Head from "next/head";
import { useRouter } from "next/router";
import AppShell from "./AppShell";
import FbbsCard from "./FbbsCard";
import ScalerCard from "./ScalerCard";
import ScoreCheckLink from "./ScoreCheckLink";
import s from "../pages/MbaForms.module.css";
import f from "./PercentileFinder.module.css";
import { CAT_CUTOFFS, KIND_LABEL, CITY, BANDS, bandPath, FINDER_PATH, CUTOFFS_CHECKED_ON, cutoffsFor } from "../lib/catCutoffs";
import { MBA_FORMS, computeStatus, fmtDate } from "../lib/mbaForms";
import { goHref, isPartner, partnerCoupon } from "../lib/partnerLinks";
import { sendLeadToCrm } from "../lib/crm";

const SITE = "https://register.ipmcareer.com";
const CITIES = ["Any", "Delhi NCR", "Mumbai", "Pune", "Bengaluru", "Chennai", "Hyderabad", "East", "Dehradun"];
const cityMatch = (sel, txt) => {
  if (!sel || sel === "Any") return true;
  const t = String(txt || "").toLowerCase();
  if (sel === "Delhi NCR") return /delhi|noida|gurugram|gurgaon|ghaziabad/.test(t);
  if (sel === "Mumbai") return /mumbai|karjat/.test(t);
  if (sel === "East") return /kolkata|bhubaneswar|ranchi|dhanbad|guwahati/.test(t);
  if (sel === "Chennai") return /chennai|sri city|madurai/.test(t);
  return t.includes(sel.toLowerCase());
};
const FORM_BY_ID = Object.fromEntries(MBA_FORMS.map((x) => [x.id, x]));
const OFFICIAL_IDS = new Set(CAT_CUTOFFS.map((c) => c.id));
const BROAD = /\b(MAT|CMAT|ATMA|State CETs|MAH-CET|MH-CET|TANCET|TG-ICET|AMAT|KIITEE|UPESMET|CUET)\b/;
// Colleges without a published CAT number that also take MAT / CMAT / ATMA etc., plus our partner schools
const OPEN_ADMISSION = MBA_FORMS.filter((x) => x.type === "bschool" && !OFFICIAL_IDS.has(x.id) && x.id !== "imt" && (isPartner(x.ref) || BROAD.test((x.exams || []).join(" "))));
const EXAMS = MBA_FORMS.filter((x) => x.type === "exam" && !/^CAT|GMAT/.test(x.name));
const pfmt = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

function faqsFor(b) {
  const { ok, near } = cutoffsFor(b);
  const overall = ok.filter((c) => c.cat != null);
  return [
    { q: `Which MBA colleges accept ${b} percentile in CAT?`, a: overall.length ? `Among the colleges we track, ${overall.length} print a CAT number of ${b} percentile or less on their own official website: ${overall.map((c) => `${c.name.replace(/ \(.*?\)/, "")} (${KIND_LABEL[c.kind].toLowerCase()} ${c.cat})`).join(", ")}. Many more colleges do not publish a fixed cut-off and admit on your full profile; they are listed on this page.` : `None of the colleges we track print a CAT cut-off as low as ${b} percentile on their official website. Many colleges do not publish a fixed cut-off at all and admit on your full profile; they are listed on this page, along with exams that are still open.` },
    { q: `Can I get a good MBA with ${b} percentile in CAT?`, a: `Yes, if you choose colleges carefully. Look at colleges whose official minimum is at or below your percentile, add a few that admit on your overall profile (academics, work experience, interview), and take one more exam that is still open, such as CMAT. Check placements and fees on each college's official site before you pay an application fee.` },
    { q: "Are these cut-offs official?", a: `Yes. We only list a number when the college prints it on its own website or admission brochure (checked ${CUTOFFS_CHECKED_ON}), and we link to that page. Some are minimums to apply, some are last year's shortlisting cut-offs that can move, and some are preferred scores. Each card says which.` },
    { q: "What if my CAT percentile is below the cut-off?", a: `${near.length ? `Colleges just above you include ${near.map((c) => `${c.name.replace(/ \(.*?\)/, "")} (${c.cat})`).join(", ")}. ` : ""}You can still apply to colleges that do not use a fixed CAT cut-off, use their own test (for example UPESMET at UPES), or take CMAT or another exam that is still open.` },
    { q: "What is the difference between a minimum and a cut-off?", a: "A minimum is the lowest score a college will consider; below it your form is not shortlisted. A cut-off is the score at which last year's shortlist ended; it can be higher or lower this year depending on applications. Neither guarantees a call: colleges also look at academics, work experience, the written test and the interview." },
  ];
}

export default function PercentileFinder({ band = null }) {
  const router = useRouter();
  const [p, setP] = useState(band ?? 60);
  const [city, setCity] = useState("Any");
  const [now, setNow] = useState(null);
  const [lead, setLead] = useState({ name: "", phone: "", email: "", consent: false });
  const [state, setState] = useState({ busy: false, err: "", done: null });

  useEffect(() => {
    setNow(Date.now());
    if (!router.isReady || band) return;
    const q = Number(router.query.p);
    if (Number.isFinite(q) && q > 0 && q <= 100) setP(Math.round(q * 100) / 100);
  }, [router.isReady]); // eslint-disable-line react-hooks/exhaustive-deps

  const { ok, near } = useMemo(() => cutoffsFor(p), [p]);
  const okC = ok.filter((c) => cityMatch(city, c.city));
  const nearC = near.filter((c) => cityMatch(city, c.city));
  const openAdm = useMemo(() => {
    const rows = OPEN_ADMISSION.map((x) => ({ ...x, city: CITY[x.id] || "", st: now ? computeStatus(x, now) : null }))
      .filter((x) => cityMatch(city, x.city) && (!x.st || x.st.key !== "closed"));
    const rank = (x) => (x.id === "fbbs-ggn" ? 0 : x.id === "scaler-ssb" ? 0.5 : isPartner(x.ref) ? 1 : 2);
    return rows.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  }, [city, now]);
  const exams = useMemo(() => (now ? EXAMS.map((x) => ({ ...x, st: computeStatus(x, now) })).filter((x) => x.st.key === "open" || x.st.key === "closing") : []), [now]);

  const title = band ? `MBA Colleges for ${band} Percentile in CAT 2026: Official Cut-offs` : "MBA Colleges by CAT Percentile 2026: Official Cut-offs";
  const h1 = band ? <>MBA colleges for <span className={s.accent}>{band} percentile</span> in CAT</> : <>Which MBA colleges can you get with <span className={s.accent}>your CAT percentile?</span></>;
  const url = `${SITE}${band ? bandPath(band) : FINDER_PATH}`;
  const desc = band
    ? `CAT ${band} percentile: MBA colleges whose official minimum or cut-off is ${band} or less, colleges with no fixed cut-off, and exams still open. Official sources only, checked ${CUTOFFS_CHECKED_ON}.`
    : `Enter your CAT 2026 percentile and see MBA colleges whose official cut-off you clear, colleges with no fixed cut-off, and exams still open. Official sources only.`;
  const faqs = faqsFor(band ?? 60);

  async function submit(e) {
    e.preventDefault();
    if (state.busy) return;
    setState({ busy: true, err: "", done: null });
    try {
      const utm = Object.fromEntries(["utm_source", "utm_medium", "utm_campaign", "src"].filter((k) => router.query[k]).map((k) => [k, String(router.query[k]).slice(0, 80)]));
      const r = await fetch("/api/mba-planb-lead", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...lead, percentile: p, city: city === "Any" ? "" : city, src: band ? `band-${band}` : "finder", utm }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Could not save. Please try again.");
      try { sendLeadToCrm({ name: lead.name.trim(), phone: lead.phone, email: lead.email.trim() }, "register-mba-colleges-by-percentile"); } catch {}
      setState({ busy: false, err: "", done: j });
    } catch (ex) { setState({ busy: false, err: ex.message, done: null }); }
  }

  const applyFor = (c) => {
    const ref = c.ref || FORM_BY_ID[c.id]?.ref;
    if (isPartner(ref)) return { href: goHref(ref, band ? `pct-${band}` : "pct-finder"), label: "Apply", partner: ref };
    const link = FORM_BY_ID[c.id]?.link || c.source;
    return { href: link, label: "Official site", partner: null };
  };

  const Card = ({ c, tone }) => {
    const a = applyFor(c);
    const coupon = a.partner ? partnerCoupon(a.partner) : null;
    return (
      <article className={`${s.card} ${tone === "near" ? f.near : ""}`}>
        <div className={s.cardTop}>
          <span className={`${s.badge} ${tone === "near" ? s.bClosing : s.bOpen}`}>{c.cat == null ? `QA ${c.sectional?.QA}+` : `${c.cat} percentile`}</span>
          <span className={s.type}>{KIND_LABEL[c.kind]}</span>
        </div>
        <h3 className={s.name}>{c.name}</h3>
        <p className={s.prog}>{c.city} · {c.intake === "current admissions page" ? "Current admissions page" : `${c.intake} intake`}</p>
        <p className={s.meta}>{c.detail}</p>
        {c.other && <p className={s.meta}><b>Other tests:</b> {c.other}</p>}
        {coupon && <p className={s.meta}>Code <b>{coupon.code}</b>{coupon.text && !/use it while|source code/.test(coupon.text) ? ` (${coupon.text})` : ""}</p>}
        <div className={s.actions}>
          <a className={s.apply} href={a.href} target="_blank" rel={a.partner ? "noopener noreferrer nofollow" : "noopener noreferrer"}>{a.label} ↗</a>
        </div>
        <a className={f.srcLink} href={c.source} target="_blank" rel="noopener noreferrer">Source: official {c.source.toLowerCase().endsWith(".pdf") ? "brochure (PDF)" : "admissions page"} ↗</a>
      </article>
    );
  };

  return (
    <AppShell activePage="/mba-application-forms" pageTitle="MBA Colleges by CAT Percentile">
      <NextSeo title={title} description={desc} canonical={url} openGraph={{ url, title, description: desc, siteName: "IPM Careers" }} />
      <Head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) }) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: SITE }, { "@type": "ListItem", position: 2, name: "MBA Forms & Deadlines", item: `${SITE}/mba-application-forms` }, { "@type": "ListItem", position: 3, name: band ? `${band} percentile` : "By CAT percentile", item: url }] }) }} />
      </Head>
      <div className={s.page}>
        <section className={s.hero}>
          <span className={s.eyebrow}>CAT 2026 · Official cut-offs only · Checked {CUTOFFS_CHECKED_ON}</span>
          <h1 className={s.title}>{h1}</h1>
          <p className={s.sub}>Colleges that print a CAT cut-off at or below your score on their own website, colleges with no fixed cut-off, and exams you can still take. No guesses.</p>
        </section>

        <div className={s.wrap}>
          <div className={f.finder}>
            <label className={f.lab} htmlFor="pct">Your CAT percentile {band ? "" : "(expected or actual)"}</label>
            <div className={f.pctRow}>
              <input id="pct" type="range" min="30" max="99" step="1" value={Math.min(99, Math.max(30, Math.round(p)))} onChange={(e) => setP(Number(e.target.value))} className={f.range} aria-label="CAT percentile slider" />
              <input type="number" min="0" max="100" step="0.01" value={p} onChange={(e) => setP(Math.max(0, Math.min(100, Number(e.target.value) || 0)))} className={f.num} aria-label="CAT percentile" />
            </div>
            <div className={s.pills} role="radiogroup" aria-label="City">
              {CITIES.map((c) => <button key={c} type="button" role="radio" aria-checked={city === c} className={`${s.pill} ${city === c ? s.pillOn : ""}`} onClick={() => setCity(c)}>{c}</button>)}
            </div>
            <p className={f.bands}>Quick pages: {BANDS.map((b) => <Link key={b} href={bandPath(b)}>{b} percentile</Link>)}<Link href={FINDER_PATH}>Any percentile</Link></p>
          </div>

          <div className={f.layout}>
            <div>
              <h2 className={f.h2}>Published CAT cut-off at or below {pfmt(p)} <span className={f.count}>{okC.length}</span></h2>
              {okC.length ? <div className={s.grid}>{okC.map((c) => <Card key={c.id} c={c} />)}</div>
                : <p className={s.empty}>No college we track prints a CAT cut-off this low{city !== "Any" ? ` in ${city}` : ""}. The colleges below do not use a fixed cut-off.</p>}

              {nearC.length > 0 && (<>
                <h2 className={f.h2}>Just above you <span className={f.count}>{nearC.length}</span></h2>
                <div className={s.grid}>{nearC.map((c) => <Card key={c.id} c={c} tone="near" />)}</div>
              </>)}
            </div>

            <aside className={f.leadBox} id="shortlist">
              {state.done ? (
                <div>
                  <p className={f.leadTitle}>Done ✓</p>
                  <p className={f.leadSub}>{state.done.emailed ? "Your shortlist is on its way to your email." : "We have saved your details."} An IPM Careers counsellor may WhatsApp you to help you pick colleges.</p>
                  <a className={s.apply} href={goHref("fbbs", "planb-done")} target="_blank" rel="noopener noreferrer nofollow">Apply to First Bridge (₹500 off) ↗</a>
                </div>
              ) : (
                <form onSubmit={submit} noValidate>
                  <p className={f.leadTitle}>Get your shortlist for {pfmt(p)} percentile</p>
                  <p className={f.leadSub}>We email you this list with the official links, and a counsellor can help you choose. Free.</p>
                  <input className={f.inp} placeholder="Full name" value={lead.name} onChange={(e) => setLead({ ...lead, name: e.target.value })} autoComplete="name" />
                  <input className={f.inp} placeholder="WhatsApp number" inputMode="numeric" value={lead.phone} onChange={(e) => setLead({ ...lead, phone: e.target.value.replace(/\D/g, "").slice(-10) })} autoComplete="tel-national" />
                  <input className={f.inp} placeholder="Email (to receive the list)" type="email" value={lead.email} onChange={(e) => setLead({ ...lead, email: e.target.value })} autoComplete="email" />
                  <label className={f.consent}><input type="checkbox" checked={lead.consent} onChange={(e) => setLead({ ...lead, consent: e.target.checked })} /> Share my details with colleges that accept my percentile, so they can contact me about admission.</label>
                  {state.err && <p className={f.err} role="alert">{state.err}</p>}
                  <button type="submit" className={f.cta} disabled={state.busy}>{state.busy ? "Saving…" : "Send my shortlist"}</button>
                  <p className={f.fine}>By continuing you agree to be contacted by IPM Careers about MBA admissions. Colleges contact you only if you tick the box.</p>
                </form>
              )}
            </aside>
          </div>

          <FbbsCard featured src={band ? `pct-${band}` : "pct-finder"} style={{ marginTop: 24 }} />
          <ScalerCard featured src={band ? `pct-${band}` : "pct-finder"} style={{ marginTop: 14 }} />

          <h2 className={f.h2}>No fixed CAT cut-off: they admit on your full profile <span className={f.count}>{openAdm.length}</span></h2>
          <p className={f.note}>These colleges do not print a minimum CAT percentile on their official site, and they also accept other tests (MAT, CMAT, ATMA, state CETs or their own). Shortlisting depends on your score, academics, work experience and interview, so check each college before you pay a fee.</p>
          <div className={s.grid}>
            {openAdm.map((x) => {
              const coupon = isPartner(x.ref) ? partnerCoupon(x.ref) : null;
              return (
                <article key={x.id} className={`${s.card} ${isPartner(x.ref) ? f.partner : ""}`}>
                  <div className={s.cardTop}>
                    {x.st ? <span className={`${s.badge} ${x.st.key === "closing" ? s.bClosing : s.bOpen}`}>{x.st.label}</span> : <span className={s.badge}>MBA / PGDM</span>}
                    {isPartner(x.ref) && <span className={f.ptag}>Partner offer</span>}
                  </div>
                  <h3 className={s.name}>{x.name}</h3>
                  {x.city && <p className={s.prog}>{x.city}</p>}
                  {x.catNote ? <p className={s.meta}>{x.catNote}</p> : (x.exams || []).length > 0 && <p className={s.meta}><b>Accepts:</b> {x.exams.join(", ")}</p>}
                  {x.deadline && <p className={s.meta}>Last date <b>{fmtDate(x.deadline)}</b></p>}
                  {coupon && <p className={s.meta}>Code <b>{coupon.code}</b>{coupon.text && !/use it while|source code/.test(coupon.text) ? ` (${coupon.text})` : ""}</p>}
                  <div className={s.actions}>
                    <a className={s.apply} href={isPartner(x.ref) ? goHref(x.ref, band ? `pct-${band}` : "pct-finder") : x.link} target="_blank" rel={isPartner(x.ref) ? "noopener noreferrer nofollow" : "noopener noreferrer"}>{isPartner(x.ref) ? "Apply" : "Official site"} ↗</a>
                  </div>
                </article>
              );
            })}
          </div>

          {exams.length > 0 && (<>
            <h2 className={f.h2}>Exams you can still take <span className={f.count}>{exams.length}</span></h2>
            <p className={f.note}>A second score widens your options. Registration is still open for:</p>
            <div className={s.grid}>
              {exams.map((x) => (
                <article key={x.id} className={s.card}>
                  <div className={s.cardTop}><span className={`${s.badge} ${x.st.key === "closing" ? s.bClosing : s.bOpen}`}>{x.st.label}</span></div>
                  <h3 className={s.name}>{x.name}</h3>
                  <p className={s.prog}>{x.programme}</p>
                  {x.deadline && <p className={s.meta}>Register by <b>{fmtDate(x.deadline)}</b>{x.st.days != null ? ` · ${x.st.days} days left` : ""}</p>}
                  {x.note && <p className={s.meta}>{x.note}</p>}
                  <div className={s.actions}><a className={s.apply} href={x.link} target="_blank" rel="noopener noreferrer">Official site ↗</a></div>
                </article>
              ))}
            </div>
          </>)}

          <ScoreCheckLink />

          <section className={s.article}>
            <h2>How to read these cut-offs</h2>
            <p><b>Minimum to apply</b> means the college will not consider you below it. <b>Last year's cut-off</b> is where last year's shortlist ended; it can move. <b>Preferred score</b> means the college has its own test as well. <b>Skips own test</b> means you go straight to the interview above that score and can still take the college's test below it. We list a number only when the college prints it on its official website or brochure, and every card links to that page.</p>
            <p>Not sure of your percentile yet? Use the <Link href="/cat-percentile-predictor">CAT percentile predictor</Link> or the <Link href="/cat-score-calculator">CAT score calculator</Link>, then come back. For every deadline in one place, see <Link href="/mba-application-forms">MBA forms and deadlines</Link>.</p>
            <h2>Frequently asked questions</h2>
            {faqs.map((x) => <details key={x.q} className={s.faq}><summary>{x.q}</summary><p>{x.a}</p></details>)}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
