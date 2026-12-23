// CAT 2026 result page: how to download the scorecard, and what your official percentile clears.
// The checker saves the lead (tool "result") with the student's OFFICIAL percentile.
import { useEffect, useRef, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { NextSeo } from "next-seo";
import AppShell from "../components/AppShell";
import OpenMbaForms from "../components/OpenMbaForms";
import PlanBPanel from "../components/PlanBPanel";
import s from "./CatPlanner.module.css";
import t from "./CatTools.module.css";
import { sendLeadToCrm } from "../lib/crm";
import { IIMS, CATEGORIES } from "../lib/iimCallData";
import { cutoffsFor, KIND_LABEL } from "../lib/catCutoffs";

const SITE = "https://register.ipmcareer.com";
const URL_ = `${SITE}/cat-2026-result`;
const TITLE = "CAT 2026 Result OUT: Check Your IIM Calls & Colleges by Percentile";
const DESC = "CAT 2026 result is out on iimcat.ac.in. Download your scorecard, then enter your percentile to see which IIM minimum cutoffs you clear and which MBA forms are still open. Free.";
const num = (v) => (v === "" || v == null || !Number.isFinite(Number(v)) ? null : Number(v));
const pickUtm = (q) => Object.fromEntries(Object.entries(q || {}).filter(([k]) => /^utm_|^src$|^gclid$|^fbclid$/.test(k)).slice(0, 8));
const SECS = [["v", "VARC"], ["d", "DILR"], ["q", "QA"]];

// Overall minimum, plus any sectional minimum the student gave us a percentile for
function checkIims(cat, p) {
  const clears = [], sectionMiss = [], near = [];
  for (const i of IIMS) {
    const m = i.min?.[cat];
    if (m?.o == null) continue;
    const name = i.name.replace("IIM ", "");
    if (p.o < m.o) { if (m.o - p.o <= 5) near.push(`${name} (${m.o})`); continue; }
    const miss = SECS.filter(([k]) => p[k] != null && m[k] != null && p[k] < m[k]).map(([k, l]) => `${l} ${m[k]}`);
    if (miss.length) sectionMiss.push(`${name} (needs ${miss.join(", ")})`); else clears.push(name);
  }
  return { clears, sectionMiss, near, total: IIMS.filter((i) => i.min?.[cat]?.o != null).length };
}

const FAQS = [
  { q: "Is the CAT 2026 result out?", a: "Yes. The CAT 2026 result came out on 23 December 2026. Scorecards are on the official website, iimcat.ac.in, where you log in with your CAT 2026 user ID and password." },
  { q: "How do I download my CAT 2026 scorecard?", a: "Go to iimcat.ac.in, open the CAT 2026 scorecard login, sign in with your CAT user ID and password, and download the PDF. Save a second copy in your email, because colleges ask for it during admission." },
  { q: "Does clearing an IIM's minimum percentile mean I get a call?", a: "No. The minimum only makes you eligible to be considered. Each IIM then shortlists on its own criteria, such as CAT, academics, work experience and diversity, so the actual call percentile is often higher." },
  { q: "What can I do with less than 70 percentile in CAT 2026?", a: "Several private B-schools accept lower CAT percentiles, use other exams, or look at your full profile. Enter your percentile on this page to see colleges whose officially published cutoff you clear, and the MBA forms that are still open." },
  { q: "Can I still apply for an MBA after the CAT 2026 result?", a: "Yes. Many B-schools keep their forms open after the result. The list on this page shows forms open today, with last dates where the college has published one." },
  { q: "How long is the CAT 2026 score valid?", a: "The CAT 2026 score is valid till 31 December 2027." },
];

export default function Cat2026Result() {
  const router = useRouter();
  const resRef = useRef(null);
  const [f, setF] = useState({ o: "", v: "", d: "", q: "", category: "", name: "", phone: "", email: "", consent: false });
  const [err, setErr] = useState("");
  const [shown, setShown] = useState(null);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const setPct = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value.replace(/[^\d.]/g, "").slice(0, 6) }));

  useEffect(() => {
    if (!router.isReady) return;
    const p = num(router.query.p);
    if (p != null && p >= 0 && p <= 100) setF((x) => ({ ...x, o: x.o || String(p) }));
  }, [router.isReady, router.query.p]);

  function submit(e) {
    e.preventDefault();
    const p = { o: num(f.o), v: num(f.v), d: num(f.d), q: num(f.q) };
    const phone = f.phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
    if (p.o == null) return setErr("Enter your overall CAT percentile.");
    if (Object.entries(p).some(([k, x]) => (f[k] !== "" && x == null) || (x != null && (x < 0 || x > 100)))) return setErr("Percentiles must be between 0 and 100.");
    if (!f.category) return setErr("Please choose your category.");
    if (f.name.trim().length < 2) return setErr("Please enter your name.");
    if (!/^[6-9]\d{9}$/.test(phone)) return setErr("Please enter a valid 10-digit mobile number.");
    if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) return setErr("Please check your email address.");
    setErr("");
    const lead = { name: f.name.trim(), phone, email: f.email.trim() };
    const r = checkIims(f.category, p);
    setShown({ p, category: f.category, lead, r });
    try { sendLeadToCrm(lead, "register-cat-2026-result"); } catch {}
    fetch("/api/cat-predictor-lead", {
      method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tool: "result", ...lead, category: f.category, partner_consent: f.consent, inputs: p, outputs: { clears: r.clears }, utm: pickUtm(router.query) }),
    }).catch(() => {});
    try { window.gtag && window.gtag("event", "generate_lead", { form: "cat_result" }); } catch {}
    setTimeout(() => resRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  }

  const ld = [
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQS.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "CAT 2026 Score Calculator", item: `${SITE}/cat-score-calculator` },
      { "@type": "ListItem", position: 2, name: "CAT 2026 Result", item: URL_ },
    ] },
  ];
  const catLabel = shown && (CATEGORIES.find((c) => c.key === shown.category)?.label || shown.category);
  const colleges = shown ? cutoffsFor(shown.p.o).ok.filter((c) => c.cat != null) : [];
  const callHref = shown ? `/iim-call-predictor?${new URLSearchParams(Object.entries({ o: shown.p.o, v: shown.p.v, d: shown.p.d, q: shown.p.q, cat: shown.category }).filter(([, x]) => x != null)).toString()}` : "";

  return (
    <AppShell activePage="/cat-2026-result" pageTitle="CAT 2026 Result">
      <Head>
        <link rel="icon" href="/favicon_ipm.svg" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      </Head>
      <NextSeo
        title={TITLE} description={DESC} canonical={URL_}
        openGraph={{ url: URL_, title: TITLE, description: DESC, siteName: "IPM Careers" }}
        additionalMetaTags={[{ name: "keywords", content: "CAT 2026 result, CAT result 2026, CAT 2026 scorecard download, IIM calls by percentile, colleges accepting CAT 2026 score, MBA forms open after CAT result, what after CAT result" }]}
        robotsProps={{ maxImagePreview: "large" }}
      />
      <div className={s.page}>
        <header className={t.head}>
          <h1 className={t.h1}>CAT 2026 result is out. What does your percentile get you?</h1>
          <p className={t.sub}>Enter the percentile on your scorecard. See the IIM minimums you clear and the MBA forms still open.</p>
        </header>

        <div className={s.narrow}>
          <form className={`${s.card} ${s.cardGold}`} onSubmit={submit} noValidate>
            <h2 className={s.cardTitle}>Your CAT 2026 percentile</h2>
            <div className={s.form} style={{ marginTop: 8 }}>
              <div className={s.row2}>
                <label className={s.field}><span className={s.label}>Overall percentile</span><input className={s.input} inputMode="decimal" placeholder="e.g. 78.45" value={f.o} onChange={setPct("o")} /></label>
                <label className={s.field}><span className={s.label}>Category</span><select className={s.select} value={f.category} onChange={set("category")}><option value="">Choose</option>{CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select></label>
              </div>
              <div className={s.inputs3}>
                {SECS.map(([k, l]) => <label key={k} className={s.field}><span className={s.label}>{l} (optional)</span><input className={s.input} inputMode="decimal" placeholder="%ile" value={f[k]} onChange={setPct(k)} /></label>)}
              </div>
              <div className={s.row2}>
                <label className={s.field}><span className={s.label}>Your name</span><input className={s.input} autoComplete="name" value={f.name} onChange={set("name")} /></label>
                <label className={s.field}><span className={s.label}>Mobile number</span><input className={s.input} inputMode="numeric" autoComplete="tel" value={f.phone} onChange={set("phone")} /></label>
              </div>
              <label className={s.field}><span className={s.label}>Email (optional)</span><input className={s.input} inputMode="email" autoComplete="email" value={f.email} onChange={set("email")} /></label>
              <label className={s.check}><input type="checkbox" checked={f.consent} onChange={set("consent")} /><span>Colleges that accept my percentile may contact me about admissions.</span></label>
              {err && <p role="alert" style={{ color: "#f87171", margin: 0, fontSize: ".9rem" }}>{err}</p>}
              <button type="submit" className={`${s.btn} ${s.btnFull}`}>Show my IIMs and colleges →</button>
            </div>
          </form>

          {shown && (
            <div ref={resRef} style={{ scrollMarginTop: 80 }}>
              <div className={s.card}>
                <h2 className={s.cardTitle}>{shown.p.o} percentile, {catLabel}</h2>
                <p className={s.cardSub}>You clear the {SECS.some(([k]) => shown.p[k] != null) ? "minimums we could check" : "overall minimum"} at <b style={{ color: "#f4f1ea" }}>{shown.r.clears.length} of {shown.r.total}</b> IIMs{shown.r.clears.length ? `: ${shown.r.clears.join(", ")}` : ""}.</p>
                {shown.r.sectionMiss.length > 0 && <p className={s.cardSub}>Overall is enough, but a section is short: {shown.r.sectionMiss.join("; ")}.</p>}
                {shown.r.near.length > 0 && <p className={s.cardSub}>Just above you: {shown.r.near.join(", ")}.</p>}
                <p className={s.note}>A minimum makes you eligible to be considered; it is not a call. Some IIMs have not published their 2027-29 policy, so their latest published one is used.</p>
                <div style={{ marginTop: 12 }}><Link href={callHref} className={s.btn}>Add my academics and check calls →</Link> <Link href={`/mba-college-predictor?p=${shown.p.o}&cat=${shown.category}&src=cat-result`} className={s.btnGhost}>Full college list</Link></div>
              </div>

              {shown.p.o < 70
                ? <PlanBPanel percentile={shown.p.o} lead={shown.lead} src="cat-result" />
                : colleges.length > 0 && (
                  <div className={s.card}>
                    <h2 className={s.cardTitle}>Other B-schools whose published CAT cutoff you clear</h2>
                    <ul style={{ margin: "8px 0 14px", paddingLeft: 18, color: "#cfc9bf", lineHeight: 1.7, fontSize: ".92rem" }}>
                      {colleges.slice(0, 10).map((c) => <li key={c.id}><b style={{ color: "#f4f1ea" }}>{c.name}</b>: {KIND_LABEL[c.kind]} {c.cat}</li>)}
                    </ul>
                    <Link href={`/mba-colleges-by-cat-percentile?p=${Math.floor(shown.p.o)}&src=cat-result`} className={s.btnGhost}>See all colleges for my percentile</Link>
                  </div>
                )}
            </div>
          )}
          <OpenMbaForms percentile={shown ? shown.p.o : null} src="cat-result" title="MBA forms still open after the CAT result" />
        </div>

        <article className={s.article}>
          <h2>How to download your CAT 2026 scorecard</h2>
          <ol>
            <li>Go to <a href="https://iimcat.ac.in" target="_blank" rel="noopener noreferrer">iimcat.ac.in</a>. Never enter your CAT password on any other website.</li>
            <li>Open the CAT 2026 scorecard login and sign in with your CAT user ID and password.</li>
            <li>Check your name, registration number, section scores and percentiles.</li>
            <li>Download the PDF and keep a second copy in your email.</li>
          </ol>

          <h2>What to do after the CAT 2026 result</h2>
          <ol>
            <li><b>Check your IIM chances.</b> Use the <Link href="/iim-call-predictor">IIM call predictor</Link> with your academics and work experience, since most IIMs do not shortlist on CAT alone.</li>
            <li><b>Apply where forms are still open.</b> See <Link href="/mba-application-forms">MBA forms and last dates</Link> and apply before each deadline.</li>
            <li><b>Start interview preparation.</b> Know your academics, your work and why you want an MBA before the shortlists come.</li>
            <li><b>Writing XAT on 3 January 2027?</b> Keep preparing. Use the <Link href="/xat-score-calculator">XAT 2027 score calculator</Link> to learn the marking rules.</li>
          </ol>

          <h2>Colleges by CAT percentile</h2>
          <p><Link href="/mba-colleges-for-50-percentile-in-cat">50 percentile</Link> · <Link href="/mba-colleges-for-60-percentile-in-cat">60 percentile</Link> · <Link href="/mba-colleges-for-70-percentile-in-cat">70 percentile</Link> · <Link href="/mba-colleges-by-cat-percentile">any percentile</Link> · <Link href="/mba-college-predictor">MBA college predictor</Link></p>

          <h2>Frequently asked questions</h2>
          {FAQS.map((x) => <details key={x.q} className={s.faq}><summary>{x.q}</summary><p>{x.a}</p></details>)}
          <p className={s.note} style={{ marginTop: 20 }}>IPM Careers is not linked to the IIMs. Your official result is only on iimcat.ac.in.</p>
        </article>
      </div>
    </AppShell>
  );
}
