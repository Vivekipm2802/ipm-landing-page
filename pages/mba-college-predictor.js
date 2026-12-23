// MBA College Predictor: CAT percentile + category → IIMs, B-schools and open forms.
// Counts and a short preview are free; name + mobile unlocks the full list (lead tool "college").
import { useEffect, useMemo, useRef, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { NextSeo } from "next-seo";
import AppShell from "../components/AppShell";
import s from "./CatPlanner.module.css";
import t from "./CatTools.module.css";
import m from "./MbaForms.module.css";
import { sendLeadToCrm } from "../lib/crm";
import { IIMS, CATEGORIES } from "../lib/iimCallData";
import { CAT_CUTOFFS, KIND_LABEL, CUTOFFS_CHECKED_ON } from "../lib/catCutoffs";
import { fmtDate } from "../lib/mbaForms";
import { goHref, isPartner, partnerCoupon } from "../lib/partnerLinks";
import { predictColleges, cutoffFor, CITIES } from "../lib/collegePredictor";

const SITE = "https://register.ipmcareer.com";
const URL_ = `${SITE}/mba-college-predictor`;
const TITLE = "MBA College Predictor 2027: Colleges by CAT 2026 Percentile";
const DESC = "Free MBA college predictor. Enter your CAT 2026 percentile and category to see the IIMs and B-schools whose published cutoff you clear, and MBA forms still open.";
const KEY = "ipm_college_lead";
const SECS = [["v", "VARC"], ["d", "DILR"], ["q", "QA"]];
const num = (v) => (v === "" || v == null || !Number.isFinite(Number(v)) ? null : Number(v));
const short = (n) => n.replace("IIM ", "");
const pickUtm = (q) => Object.fromEntries(Object.entries(q || {}).filter(([k]) => /^utm_|^src$|^gclid$|^fbclid$/.test(k)).slice(0, 8));

const FAQS = [
  { q: "How does this MBA college predictor work?", a: "You enter your CAT 2026 percentile and category. The tool compares them with the minimum percentiles in each IIM's admission policy and with cutoffs that other B-schools print on their own websites. It then lists MBA forms that are open today. It does not guess cutoffs that a college has not published." },
  { q: "Does the predictor guarantee admission or a call?", a: "No. Clearing a minimum makes you eligible to be considered. Colleges then look at your academics, work experience, sectional scores and interview, and the actual shortlist can end at a higher percentile." },
  { q: "Which MBA colleges can I get with 60 percentile in CAT?", a: "Among colleges that publish a CAT number, Christ University asks for a minimum of 60 percentile, UPES skips its own test at 50 percentile, and XISS Ranchi's cutoff starts at 25 for one programme. Many other colleges do not publish a cutoff and decide on your full profile." },
  { q: "Are cutoffs lower for reserved categories?", a: "At the IIMs, usually yes. For NC-OBC, SC, ST and PwD candidates the minimums are lower at almost every IIM, and for EWS at most of them. Choose your category in the predictor to see the right numbers." },
  { q: "Why are some well-known colleges shown without a cutoff?", a: "Because they do not print a minimum CAT percentile on their official website. We show them separately, with the last date to apply, instead of making up a number." },
  { q: "Is the MBA college predictor free?", a: "Yes. It is free and needs no login. Colleges contact you only if you tick the box agreeing to it." },
];

function CollegeCard({ name, badge, tone, lines, st, deadline, ref_, link }) {
  const partner = isPartner(ref_);
  const coupon = partner ? partnerCoupon(ref_) : null;
  const closed = st?.key === "closed";
  return (
    <article className={m.card}>
      <div className={m.cardTop}>
        <span className={`${m.badge} ${tone === "near" ? m.bClosing : m.bOpen}`}>{badge}</span>
        {partner && <span className={m.type}>Partner offer</span>}
      </div>
      <h3 className={m.name}>{name}</h3>
      {lines.filter(Boolean).map((x) => <p key={x} className={m.meta}>{x}</p>)}
      {st && <p className={m.meta}><b>{closed ? "Form closed for this round" : st.key === "soon" ? "Form opens soon" : deadline ? `Last date ${fmtDate(deadline)}` : "Form open"}</b></p>}
      {coupon && !closed && <p className={m.meta}>Code <b>{coupon.code}</b>{coupon.text && !/use it while|source code/.test(coupon.text) ? ` (${coupon.text})` : ""}</p>}
      <div className={m.actions}>
        <a className={m.apply} href={partner && !closed ? goHref(ref_, "college-predictor") : link} target="_blank" rel={partner ? "noopener noreferrer nofollow" : "noopener noreferrer"}>{partner && !closed ? "Apply" : "Official site"} ↗</a>
      </div>
    </article>
  );
}

const Group = ({ title, count, note, children }) => (
  <section style={{ marginTop: 28 }}>
    <h2 className={s.cardTitle} style={{ fontSize: "1.25rem" }}>{title} <span style={{ color: "#f9a01b" }}>{count}</span></h2>
    {note && <p className={s.note} style={{ margin: "4px 0 12px" }}>{note}</p>}
    <div className={m.grid}>{children}</div>
  </section>
);

export default function MbaCollegePredictor() {
  const router = useRouter();
  const resRef = useRef(null);
  const [f, setF] = useState({ o: "", v: "", d: "", q: "", category: "", gender: "male", city: "Any" });
  const [lead, setLead] = useState({ name: "", phone: "", email: "", consent: false });
  const [shown, setShown] = useState(null);
  const [unlocked, setUnlocked] = useState(false);
  const [err, setErr] = useState("");
  const [leadErr, setLeadErr] = useState("");
  const [more, setMore] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const setPct = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value.replace(/[^\d.]/g, "").slice(0, 6) }));

  useEffect(() => {
    try { const l = JSON.parse(localStorage.getItem(KEY) || "null"); if (l?.phone) setLead((x) => ({ ...x, name: l.name || "", phone: l.phone, email: l.email || "" })); } catch {}
  }, []);
  useEffect(() => {
    if (!router.isReady) return;
    const p = num(router.query.p);
    setF((x) => ({ ...x, o: p != null && p >= 0 && p <= 100 ? String(p) : x.o, category: CATEGORIES.some((c) => c.key === router.query.cat) ? router.query.cat : x.category }));
  }, [router.isReady, router.query.p, router.query.cat]);

  const r = useMemo(() => (shown ? predictColleges(shown, shown.at) : null), [shown]);
  const total = r ? r.iimCount + r.clear.length + r.flexible.length : 0;
  const catLabel = shown && (CATEGORIES.find((c) => c.key === shown.category)?.label || "");
  const scroll = () => setTimeout(() => resRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);

  function predict(e) {
    e.preventDefault();
    const p = { o: num(f.o), v: num(f.v), d: num(f.d), q: num(f.q) };
    if (p.o == null) return setErr("Enter your overall CAT percentile.");
    if (Object.entries(p).some(([k, x]) => (f[k] !== "" && x == null) || (x != null && (x < 0 || x > 100)))) return setErr("Percentiles must be between 0 and 100.");
    if (!f.category) return setErr("Please choose your category.");
    setErr(""); setLeadErr(""); setUnlocked(false);
    setShown({ ...p, category: f.category, gender: f.gender, city: f.city, at: Date.now() });
    scroll();
  }

  function unlock(e) {
    e.preventDefault();
    const phone = lead.phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
    if (lead.name.trim().length < 2) return setLeadErr("Please enter your name.");
    if (!/^[6-9]\d{9}$/.test(phone)) return setLeadErr("Please enter a valid 10-digit mobile number.");
    if (lead.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(lead.email.trim())) return setLeadErr("Please check your email address.");
    setLeadErr("");
    const l = { name: lead.name.trim(), phone, email: lead.email.trim() };
    const { at, category, ...inputs } = shown;
    try { localStorage.setItem(KEY, JSON.stringify(l)); } catch {}
    try { sendLeadToCrm(l, "register-mba-college-predictor"); } catch {}
    fetch("/api/cat-predictor-lead", {
      method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tool: "college", ...l, category, partner_consent: lead.consent, inputs, outputs: { iims: [...r.aboveCall, ...r.eligible].map((x) => short(x.iim.name)), colleges: r.clear.map((c) => c.id) }, utm: pickUtm(router.query) }),
    }).catch(() => {});
    try { window.gtag && window.gtag("event", "generate_lead", { form: "college_predictor" }); } catch {}
    setUnlocked(true);
    scroll();
  }

  const iimCard = (x, badge, tone) => {
    const sec = SECS.filter(([k]) => x.min[k] != null).map(([k, l]) => `${l} ${x.min[k]}`).join(", ");
    return <CollegeCard key={x.iim.id} name={x.iim.name} badge={badge} tone={tone} link={x.iim.urls?.[0] || "https://iimcat.ac.in"}
      lines={[x.min.o != null ? `Overall minimum ${x.min.o} percentile` : "No overall minimum", sec && `Section minimums: ${sec}`, x.call?.o != null && `Last year's call cutoff ${x.call.o}`, `${x.iim.policy} policy${x.iim.status === "reported" ? ", as reported" : ""}`]} />;
  };
  const cutCard = (c, tone) => <CollegeCard key={c.id} name={c.name} badge={c.need == null ? `QA ${c.sectional?.QA}+` : `${c.need} percentile`} tone={tone} st={c.st} deadline={c.form?.deadline} ref_={c.ref || c.form?.ref} link={c.form?.link || c.source} lines={[`${KIND_LABEL[c.kind]} · ${c.city}`, c.detail]} />;
  const openCard = (x) => <CollegeCard key={x.id} name={x.name} badge={x.st.label} tone={x.st.key === "closing" ? "near" : "open"} st={x.st} deadline={x.deadline} ref_={x.ref} link={x.link} lines={[x.catNote || ((x.exams || []).length ? `Accepts ${x.exams.join(", ")}` : "")]} />;

  const preview = r ? [...[...r.aboveCall, ...r.eligible].map((x) => x.iim.name), ...r.clear.map((c) => c.name), ...r.flexible.map((x) => x.name)].slice(0, 3) : [];
  const wa = shown ? `I checked my MBA colleges by CAT percentile here. Try yours, it's free: ${URL_}?utm_source=whatsapp&utm_medium=share&utm_campaign=college-predictor` : "";
  const ld = [
    { "@context": "https://schema.org", "@type": "WebApplication", name: "MBA College Predictor", url: URL_, applicationCategory: "EducationalApplication", operatingSystem: "Any", offers: { "@type": "Offer", price: "0", priceCurrency: "INR" }, provider: { "@type": "Organization", name: "IPM Careers", url: "https://ipmcareer.com" } },
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQS.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "CAT 2026 Result", item: `${SITE}/cat-2026-result` }, { "@type": "ListItem", position: 2, name: "MBA College Predictor", item: URL_ }] },
  ];

  return (
    <AppShell activePage="/mba-college-predictor" pageTitle="MBA College Predictor">
      <Head>
        <link rel="icon" href="/favicon_ipm.svg" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      </Head>
      <NextSeo title={TITLE} description={DESC} canonical={URL_} openGraph={{ url: URL_, title: TITLE, description: DESC, siteName: "IPM Careers" }}
        additionalMetaTags={[{ name: "keywords", content: "MBA college predictor, MBA college predictor 2027, CAT college predictor 2026, colleges by CAT percentile, IIM predictor, CAT 2026 cutoff, MBA colleges accepting CAT score" }]} robotsProps={{ maxImagePreview: "large" }} />
      <div className={s.page}>
        <header className={t.head}>
          <h1 className={t.h1}>MBA College Predictor</h1>
          <p className={t.sub}>Enter your CAT percentile. See the IIMs and B-schools you are eligible for, and the forms still open.</p>
        </header>

        <div className={s.narrow}>
          <form id="predict" className={`${s.card} ${s.cardGold}`} onSubmit={predict} noValidate>
            <div className={s.form}>
              <div className={s.row2}>
                <label className={s.field}><span className={s.label}>CAT percentile (overall)</span><input className={s.input} inputMode="decimal" placeholder="e.g. 78.45" value={f.o} onChange={setPct("o")} /></label>
                <label className={s.field}><span className={s.label}>Category</span><select className={s.select} value={f.category} onChange={set("category")}><option value="">Choose</option>{CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select></label>
              </div>
              <div className={s.row2}>
                <label className={s.field}><span className={s.label}>Gender</span><select className={s.select} value={f.gender} onChange={set("gender")}><option value="male">Male</option><option value="female">Female</option><option value="transgender">Transgender</option></select></label>
                <label className={s.field}><span className={s.label}>Preferred city (not for IIMs)</span><select className={s.select} value={f.city} onChange={set("city")}>{CITIES.map((c) => <option key={c}>{c}</option>)}</select></label>
              </div>
              <button type="button" className={s.textLink} style={{ background: "none", border: 0, padding: 0, textAlign: "left", cursor: "pointer", color: "#f9a01b", fontSize: ".88rem" }} aria-expanded={more} onClick={() => setMore(!more)}>{more ? "− Hide" : "+ Add"} sectional percentiles for a sharper result</button>
              {more && <div className={s.inputs3}>{SECS.map(([k, l]) => <label key={k} className={s.field}><span className={s.label}>{l}</span><input className={s.input} inputMode="decimal" placeholder="%ile" value={f[k]} onChange={setPct(k)} /></label>)}</div>}
              {err && <p role="alert" style={{ color: "#f87171", margin: 0, fontSize: ".9rem" }}>{err}</p>}
              <button type="submit" className={`${s.btn} ${s.btnFull}`}>Predict my colleges →</button>
              <p className={s.note} style={{ margin: 0 }}>Only have marks? <Link href="/cat-percentile-predictor" className={s.link}>Convert marks to percentile</Link>.</p>
            </div>
          </form>
        </div>

        {r && (
          <div ref={resRef} style={{ scrollMarginTop: 80, maxWidth: 1040, margin: "0 auto", padding: "0 16px" }}>
            <div className={s.card} style={{ marginTop: 16 }}>
              <h2 className={s.cardTitle}>{shown.o} percentile, {catLabel}{shown.city !== "Any" ? `, ${shown.city}` : ""}: {total} options</h2>
              <p className={s.cardSub} style={{ marginBottom: 0 }}><b style={{ color: "#f4f1ea" }}>{r.iimCount}</b> IIMs whose minimum you clear · <b style={{ color: "#f4f1ea" }}>{r.clear.length}</b> other colleges whose published cutoff you clear · <b style={{ color: "#f4f1ea" }}>{r.flexible.length}</b> with no fixed cutoff and forms open</p>
              {!unlocked && preview.length > 0 && <p className={s.cardSub} style={{ margin: "10px 0 0" }}>Including {preview.join("; ")}{total > preview.length ? ` and ${total - preview.length} more` : ""}.</p>}
            </div>

            {!unlocked ? (
              <form className={`${s.card} ${s.cardGold}`} onSubmit={unlock} noValidate style={{ maxWidth: 560, margin: "16px auto 0" }}>
                <h2 className={s.cardTitle}>See the full list with cutoffs and apply links</h2>
                <div className={s.form} style={{ marginTop: 8 }}>
                  <div className={s.row2}>
                    <label className={s.field}><span className={s.label}>Your name</span><input className={s.input} autoComplete="name" value={lead.name} onChange={(e) => setLead({ ...lead, name: e.target.value })} /></label>
                    <label className={s.field}><span className={s.label}>Mobile number</span><input className={s.input} inputMode="numeric" autoComplete="tel" value={lead.phone} onChange={(e) => setLead({ ...lead, phone: e.target.value })} /></label>
                  </div>
                  <label className={s.field}><span className={s.label}>Email (optional)</span><input className={s.input} inputMode="email" autoComplete="email" value={lead.email} onChange={(e) => setLead({ ...lead, email: e.target.value })} /></label>
                  <label className={s.check}><input type="checkbox" checked={lead.consent} onChange={(e) => setLead({ ...lead, consent: e.target.checked })} /><span>Colleges that accept my percentile may contact me about admissions.</span></label>
                  {leadErr && <p role="alert" style={{ color: "#f87171", margin: 0, fontSize: ".9rem" }}>{leadErr}</p>}
                  <button type="submit" className={`${s.btn} ${s.btnFull}`}>Show my full list →</button>
                  <p className={s.note} style={{ margin: 0 }}>Free. An IPM Careers counsellor may contact you to help you choose.</p>
                </div>
              </form>
            ) : (
              <div id="full-list">
                {r.aboveCall.length > 0 && <Group title="IIMs: above last year's call cutoff" count={r.aboveCall.length} note="Your best IIM chances on percentile. This year's call cutoff can still move.">{r.aboveCall.map((x) => iimCard(x, "Strong"))}</Group>}
                {r.eligible.length > 0 && <Group title="IIMs: you clear the minimum" count={r.eligible.length} note="Eligible to be considered. The final shortlist also uses academics, work experience and more, and often ends higher than the minimum.">{r.eligible.map((x) => iimCard(x, x.status === "belowCall" ? "Below last year's call" : "Eligible"))}</Group>}
                {r.sectionShort.length > 0 && <Group title="IIMs: a section is short" count={r.sectionShort.length}>{r.sectionShort.map((x) => iimCard(x, `Needs ${x.gaps.join(", ")}`, "near"))}</Group>}
                {r.clear.length > 0 && <Group title="Other colleges whose published cutoff you clear" count={r.clear.length} note={`Numbers printed on each college's own website, checked ${CUTOFFS_CHECKED_ON}. Where a college gives only one number, it is shown for every category.`}>{r.clear.map((c) => cutCard(c))}</Group>}
                {r.flexible.length > 0 && <Group title="No fixed cutoff, form open now" count={r.flexible.length} note="These colleges do not print a minimum CAT percentile. They look at your full profile, so check fees and placements on the official site before you pay.">{r.flexible.map(openCard)}</Group>}
                {shown.o >= 75
                  ? r.reach.length > 0 && <Group title="More selective, cutoff not published" count={r.reach.length} note="Forms are open and they take CAT, but they do not say what score they shortlist at. Treat these as a reach.">{r.reach.map(openCard)}</Group>
                  : r.reach.length > 0 && <p className={s.note} style={{ marginTop: 18 }}>{r.reach.length} more selective colleges take CAT and have forms open, but do not publish a cutoff. See them in <Link href="/mba-application-forms" className={s.link}>all MBA forms</Link>.</p>}
                {(r.nearIims.length > 0 || r.near.length > 0) && <Group title="Just above you" count={r.nearIims.length + r.near.length} note="Not eligible on percentile this time. Useful to know if you plan to retake CAT.">{r.nearIims.map((x) => iimCard(x, `Needs ${x.min.o}`, "near"))}{r.near.map((c) => cutCard(c, "near"))}</Group>}
                {r.unknown.length > 0 && <p className={s.note} style={{ marginTop: 18 }}>{r.unknown.map((x) => x.iim.name).join(", ")} sets only section minimums. Add your sectional percentiles above to check it.</p>}
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 22 }}>
                  <Link className={s.btn} href={`/iim-call-predictor?${new URLSearchParams(Object.entries({ o: shown.o, v: shown.v, d: shown.d, q: shown.q, cat: shown.category }).filter(([, x]) => x != null)).toString()}`}>Add academics, check IIM calls →</Link>
                  <a className={s.btnGhost} href={`https://wa.me/?text=${encodeURIComponent(wa)}`} target="_blank" rel="noopener noreferrer">Share on WhatsApp</a>
                </div>
              </div>
            )}
          </div>
        )}

        <article className={s.article}>
          <h2>MBA colleges and minimum CAT percentile by category</h2>
          <p>Overall minimums from each IIM&apos;s latest published policy. A minimum is not the final call cutoff.</p>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead><tr><th>IIM</th>{CATEGORIES.map((c) => <th key={c.key}>{c.label}</th>)}</tr></thead>
              <tbody>{IIMS.map((i) => <tr key={i.id}><td>{short(i.name)}</td>{CATEGORIES.map((c) => <td key={c.key}>{i.min?.[c.key]?.o ?? "–"}</td>)}</tr>)}</tbody>
            </table>
          </div>
          <h2>Other B-schools that publish a CAT cutoff</h2>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead><tr><th>College</th><th>CAT percentile (General)</th><th>What it means</th></tr></thead>
              <tbody>{CAT_CUTOFFS.map((c) => <tr key={c.id}><td>{c.name}</td><td>{cutoffFor(c, "GEN") ?? `QA ${c.sectional?.QA}`}</td><td>{KIND_LABEL[c.kind]}</td></tr>)}</tbody>
            </table>
          </div>
          <p>Checked {CUTOFFS_CHECKED_ON} on each college&apos;s own website. See also: <Link href="/mba-colleges-for-50-percentile-in-cat">50 percentile</Link>, <Link href="/mba-colleges-for-60-percentile-in-cat">60 percentile</Link>, <Link href="/mba-colleges-for-70-percentile-in-cat">70 percentile</Link> and <Link href="/mba-application-forms">all MBA form dates</Link>.</p>
          <h2>Frequently asked questions</h2>
          {FAQS.map((x) => <details key={x.q} className={s.faq}><summary>{x.q}</summary><p>{x.a}</p></details>)}
          <p className={s.note} style={{ marginTop: 20 }}>IPM Careers is not linked to the IIMs. We have referral arrangements with colleges marked &quot;Partner offer&quot;. Always confirm cutoffs and dates on the official website.</p>
        </article>
      </div>
    </AppShell>
  );
}
