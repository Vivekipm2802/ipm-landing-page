import { sendLeadToCrm } from "../lib/crm";
import { useEffect, useMemo, useRef, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { NextSeo } from "next-seo";
import axios from "axios";
import { toast } from "react-hot-toast";
import AppShell from "../components/AppShell";
import XatScorecard from "../components/XatScorecard";
import { CatAlertsInline } from "../components/CatAlerts";
import styles from "./Response.module.css";
import ui from "./IimbUg.module.css";
import c from "./CatCalc.module.css";
import { SECTIONS, estimateXat } from "../lib/xatScoring";

const BUILD_DATE = new Date().toISOString().slice(0, 10); // refreshed on every deploy
const PAGE_URL = "https://register.ipmcareer.com/xat-score-calculator";
const XAT_SITE = "https://xatonline.in";
const CATEGORIES = ["General", "EWS", "NC-OBC", "SC", "ST", "PwD"];
const RELEASE_EXPECTED = new Date("2027-01-05T00:00:00+05:30").getTime(); // XAT 2026 sheet came 2 days after the exam

const FAQS = [
  { q: "What is the XAT 2027 Score Calculator?", a: "It is a free tool by IPM Careers. Paste your XAT 2027 response sheet link (or upload the saved page) and it works out your Verbal Ability & Logical Reasoning, Decision Making, Quantitative Aptitude & Data Interpretation and General Knowledge marks with the official XAT 2027 marking scheme, including the penalty for skipped questions. Before the response sheet is out, you can enter your attempts to get an instant estimate." },
  { q: "What is the XAT 2027 marking scheme?", a: "In Part 1 (VA & LR, DM, QA & DI) every correct answer gets +1 and every wrong answer gets -0.25. You can leave up to 12 Part 1 questions unanswered with no penalty; every unanswered question after that costs 0.10 marks. In Part 2 (General Knowledge) a correct answer gets +1 and there is no negative marking." },
  { q: "What changed in the XAT 2027 marking scheme?", a: "XLRI raised the number of Part 1 questions you can leave unanswered without penalty from 8 to 12. The XAT 2027 overview says negative marks of 0.10 apply to each unattempted question after 12 unattempted questions. Up to XAT 2026 the limit was 8." },
  { q: "How do I calculate my XAT score?", a: "XAT Part 1 score = (correct × 1) − (wrong × 0.25) − 0.10 × (unattempted − 12, if more than 12). For example, 40 correct and 12 wrong out of 75 leaves 23 unattempted: 40 − 3 − 0.10 × 11 = 35.9. GK is scored separately: +1 per correct answer, nothing deducted." },
  { q: "Is GK counted in the XAT percentile?", a: "No. The XAT website says GK will not contribute to your overall percentile or cut-off score, but XLRI considers it in its own final selection. That is why this calculator shows GK separately from your Part 1 score." },
  { q: "How many questions are there in XAT 2027?", a: "About 95 questions: about 26 in Verbal Ability & Logical Reasoning, 21 in Decision Making and 28 in Quantitative Aptitude & Data Interpretation (Part 1, 170 minutes), plus about 20 in General Knowledge (Part 2, 10 minutes). XLRI labels these counts as approximate." },
  { q: "When is XAT 2027?", a: "XAT 2027 is on Sunday, 3 January 2027, from 2 pm to 5 pm, as a computer-based test conducted by XLRI on behalf of XAMI. Registration closes on 6 December 2026 and the admit card is expected on 20 December 2026 (tentative)." },
  { q: "When will the XAT 2027 response sheet be released?", a: "XLRI has not announced the date. Last year the XAT 2026 response sheet came out on 6 January 2026, two days after the exam on 4 January, and the provisional answer key followed on 9 January. So expect the XAT 2027 response sheet in the first week of January 2027." },
  { q: "Where do I find my XAT response sheet link?", a: "Log in at xatonline.in once the response sheet is released and open it. The page opens from the TCS iON server, so the link starts with https://cdn3.digialm.com/ (or cdn.digialm.com) and ends with .html. Copy that link and paste it here. If you cannot see the link, save the page (Ctrl+S) and upload the file." },
  { q: "Does the XAT response sheet show the correct answers?", a: "The XAT 2026 response sheet marked the correct option for every question with a tick, so the calculator can score your sheet straight away. If the 2027 sheet comes out before the key, your attempts are saved and your report link updates when XLRI releases the answer key." },
  { q: "What is a good score in XAT?", a: "Press estimates for XAT 2026 put about 35 to 36 marks at 99 percentile, 29 to 30 at 95 and 25 to 26 at 90 (Outlook, based on past years). These are estimates, not XLRI data. With 12 free skips in XAT 2027, scores may run slightly higher." },
  { q: "What were the XLRI cut-offs?", a: "XLRI's official XAT 2025 cut-offs were 96 percentile (male) and 91 (female) for BM, and 95, 93, 90 and 87 for HRM engineering male, non-engineering male, engineering female and non-engineering female. XLRI also applies sectional cut-offs." },
  { q: "How many questions should I skip in XAT 2027?", a: "Skipping up to 12 Part 1 questions is free. Beyond that each skip costs 0.10, while a wrong answer costs 0.25. So once you are past 12 skips, a guess you can narrow to two or three options is usually worth more than leaving the question blank." },
  { q: "Is the XAT score calculator free and safe?", a: "Yes. It is free and needs no login. Your phone number and email are never shown publicly; the leaderboard shows only first name, last initial and city. Your XAT ID is never stored." },
];

export default function XatScoreCalculator() {
  const [form, setForm] = useState({ name: "", mobile: "", email: "", category: "", city: "" });
  const [mode, setMode] = useState("link");
  const [sheetUrl, setSheetUrl] = useState("");
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [board, setBoard] = useState({ leaderboard: [], count: 0, avg: null });
  const [helpOpen, setHelpOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalError, setModalError] = useState("");
  const [linkFailed, setLinkFailed] = useState(false);
  const [beforeRelease, setBeforeRelease] = useState(true);
  const [est, setEst] = useState({ VALR: { c: "", w: "" }, DM: { c: "", w: "" }, QADI: { c: "", w: "" } });
  const fileInputRef = useRef(null);
  const nameRef = useRef(null);
  const resultRef = useRef(null);

  const fetchBoard = async () => {
    try {
      const res = await axios.get("/api/xat-leaderboard");
      setBoard({ leaderboard: res?.data?.leaderboard ?? [], count: res?.data?.count || 0, avg: res?.data?.avg ?? null });
    } catch {}
  };
  useEffect(() => { fetchBoard(); setBeforeRelease(Date.now() < RELEASE_EXPECTED); }, []);

  useEffect(() => {
    try {
      const u = new URLSearchParams(window.location.search).get("url");
      if (!u) return;
      const parsed = new URL(u);
      if (!/(^|\.)digialm\.com$/i.test(parsed.hostname)) return;
      setSheetUrl(u);
      setModalOpen(true);
    } catch {}
  }, []);

  useEffect(() => {
    if (!modalOpen) return undefined;
    const t = setTimeout(() => nameRef.current?.focus(), 60);
    const esc = (e) => { if (e.key === "Escape" && !submitting) setModalOpen(false); };
    window.addEventListener("keydown", esc);
    return () => { clearTimeout(t); window.removeEventListener("keydown", esc); };
  }, [modalOpen, submitting]);

  // Quick estimate (no sheet needed)
  const estimate = useMemo(() => {
    const per = SECTIONS.map((s) => {
      const cc = Math.min(s.questions, Math.max(0, parseInt(est[s.key].c, 10) || 0));
      const ww = Math.min(s.questions - cc, Math.max(0, parseInt(est[s.key].w, 10) || 0));
      return { ...s, cc, ww, score: cc - ww * 0.25 };
    });
    const correct = per.reduce((t, x) => t + x.cc, 0), wrong = per.reduce((t, x) => t + x.ww, 0);
    const any = SECTIONS.some((s) => est[s.key].c !== "" || est[s.key].w !== "");
    return { per, any, ...estimateXat({ correct, wrong }) };
  }, [est]);
  const setEstVal = (k, f) => (e) => setEst((p) => ({ ...p, [k]: { ...p[k], [f]: e.target.value.replace(/\D/g, "").slice(0, 2) } }));

  const update = (key) => (e) => {
    setModalError("");
    const value = key === "mobile" ? e.target.value.replace(/\D/g, "").slice(0, 10) : e.target.value;
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const acceptFile = (f) => {
    setError("");
    if (!f) return;
    const n = (f.name || "").toLowerCase();
    if (n.endsWith(".pdf") || f.type === "application/pdf") { setError("That is a PDF. Save the response sheet page as HTML (Ctrl+S) and upload the .html file."); return; }
    if (!n.endsWith(".html") && !n.endsWith(".htm") && f.type !== "text/html") { setError("Please upload the response sheet as an .html or .htm file."); return; }
    if (f.size > 4 * 1024 * 1024) { setError("File is larger than 4 MB. Save the page as 'Webpage, HTML only' and try again."); return; }
    setFile(f);
  };

  const linkError = () => {
    if (mode === "file") return file ? "" : "Please choose your saved response sheet (.html) file.";
    const raw = sheetUrl.trim();
    if (!raw) return "Paste your XAT response sheet link first.";
    let u;
    try { u = new URL(raw); } catch { return "Please paste the full link. It starts with https://cdn3.digialm.com/ and ends with .html"; }
    if (!/(^|\.)digialm\.com$/i.test(u.hostname)) return "That is not an XAT response sheet link. It should start with https://cdn3.digialm.com/ or https://cdn.digialm.com/";
    return "";
  };
  const detailsError = () => {
    if (form.name.trim().length < 2) return "Please enter your name.";
    if (!/^[6-9]\d{9}$/.test(form.mobile)) return "Please enter a valid 10-digit WhatsApp number (without +91 or 0).";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) return "Please enter a valid email address.";
    if (!form.category) return "Please pick your category.";
    return "";
  };

  const start = (e) => {
    e && e.preventDefault();
    const v = linkError();
    if (v) { setError(v); return; }
    setError(""); setModalError(""); setModalOpen(true);
  };

  const analyse = async (e) => {
    e && e.preventDefault();
    const v = detailsError();
    if (v) { setModalError(v); return; }
    setSubmitting(true);
    setModalError("");
    sendLeadToCrm({ name: form.name, phone: form.mobile, email: form.email, city: form.city, target: "XAT 2027" }, "register-xat-score-calculator");
    try {
      const payload = { name: form.name.trim(), phone: form.mobile, email: form.email.trim(), category: form.category, city: form.city.trim() };
      if (mode === "link") payload.url = sheetUrl.trim();
      else payload.html = await file.text();
      const res = await axios.post("/api/xat-score", payload);
      const d = res.data || {};
      setResult({ ...d, name: payload.name });
      setModalOpen(false);
      try { window.gtag && window.gtag("event", "generate_lead", { form: "xat_score_calculator" }); } catch {}
      if (d.uid) toast.success("Scorecard ready!");
      fetchBoard();
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    } catch (err) {
      setModalOpen(false);
      setLinkFailed(true);
      setError(err?.response?.data?.error || "We could not read that link. Check it and try again, or upload the saved page instead.");
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setResult(null); setFile(null); setMode("link"); setError(""); setSheetUrl("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const fmt = (x) => (Number.isInteger(x) ? String(x) : x.toFixed(2).replace(/0$/, ""));
  const estInput = { width: 64, padding: "8px 10px", borderRadius: 10, border: "1px solid rgba(236,232,225,0.18)", background: "rgba(255,255,255,0.04)", color: "#f4f1ea", fontSize: 15, textAlign: "center" };

  return (
    <AppShell activePage="/xat-score-calculator" pageTitle="XAT 2027 Score Calculator">
      <Head>
        <link rel="icon" href="/favicon_ipm.svg" />
      </Head>
      <NextSeo
        title="XAT Score Calculator 2027 from Response Sheet (12-Skip Rule)"
        description="Free XAT 2027 score calculator. Paste your response sheet link or enter attempts to get VA & LR, DM, QA & DI and GK marks with the new rule: 12 free skips, then -0.10 each."
        canonical={PAGE_URL}
        openGraph={{
          url: PAGE_URL,
          title: "XAT 2027 Score Calculator | Free XAT Response Sheet Marks Calculator",
          description: "Section-wise XAT 2027 marks from your response sheet, with the revised 12-question skip rule. Free tool by IPM Careers.",
          siteName: "IPM Careers",
        }}
        twitter={{ cardType: "summary_large_image" }}
        additionalMetaTags={[
          { name: "keywords", content: "XAT score calculator, XAT score calculator 2027, XAT 2027 score calculator, XAT marks calculator, XAT response sheet 2027, XAT response sheet calculator, XAT answer key 2027, XAT marking scheme 2027, XAT negative marking, XAT unattempted questions penalty, XAT 2027 exam pattern, XAT score vs percentile, how to calculate XAT score, XLRI cutoff" },
        ]}
        robotsProps={{ maxImagePreview: "large" }}
      />

      <div className={`${styles.page} ${c.page}`}>
        {result ? (
          <div className={c.resultWrap} ref={resultRef} style={{ scrollMarginTop: 90 }}>
            <XatScorecard name={result.candidate?.name || result.name} examYear={result.examYear} result={result.result} uid={result.uid} rank={result.rank} count={result.count} warnings={result.warnings} onReset={reset} />
          </div>
        ) : (
          <section className={c.hero}>
            <div className={c.left}>
              <div className={c.eyebrow}>XAT 2027 · Free · No login · New 12-skip rule</div>
              <h1 className={c.title}>XAT 2027 Score Calculator</h1>
              <p className={c.sub}>Paste your XAT response sheet link and get your Part 1 score (VA &amp; LR, DM, QA &amp; DI), your GK score and the skip penalty in under a minute.</p>
              <ol className={c.steps}>
                <li className={c.step}><span className={c.stepNum}>1</span><div className={c.stepText}><b>Open your response sheet</b><span>Log in at <a href={XAT_SITE} target="_blank" rel="noopener noreferrer">xatonline.in</a>{beforeRelease ? " once it is released (expected in the first week of January 2027)" : ""}</span></div></li>
                <li className={c.step}><span className={c.stepNum}>2</span><div className={c.stepText}><b>Copy the link</b><span>It starts with cdn3.digialm.com and ends with .html</span></div></li>
                <li className={c.step}><span className={c.stepNum}>3</span><div className={c.stepText}><b>Paste it here</b><span>Section-wise marks, skip penalty and a shareable report</span></div></li>
              </ol>
            </div>

            <form className={c.card} onSubmit={start} noValidate>
              {board.count >= 25 && (
                <div className={c.counter}><span className={c.counterLabel}>Sheets checked</span><span className={c.counterNum}>{board.count.toLocaleString("en-IN")}</span></div>
              )}
              {mode === "link" ? (
                <>
                  <label className={c.label} htmlFor="xat-url">Paste your XAT response sheet URL</label>
                  <input id="xat-url" className={c.input} type="url" inputMode="url" autoComplete="off" placeholder="https://cdn3.digialm.com/..." value={sheetUrl}
                    onChange={(e) => { setError(""); setLinkFailed(false); setSheetUrl(e.target.value); }} />
                </>
              ) : (
                <>
                  <span className={c.label}>Saved response sheet</span>
                  <button type="button" className={c.fileBtn} onClick={() => fileInputRef.current?.click()}>{file ? `✅ ${file.name}` : "Choose the saved .html file"}</button>
                  <input ref={fileInputRef} type="file" accept=".html,.htm,text/html" style={{ display: "none" }} onChange={(e) => acceptFile(e.target.files?.[0])} />
                  <button type="button" className={c.textBtn} onClick={() => { setMode("link"); setFile(null); setError(""); }}>Use the link instead</button>
                </>
              )}
              {error && (
                <div className={c.error} role="alert">
                  {error}
                  {mode === "link" && linkFailed && <button type="button" className={c.textBtn} onClick={() => { setMode("file"); setError(""); }}>Upload the saved page instead</button>}
                </div>
              )}
              <button type="submit" className={c.cta}>Calculate my XAT score</button>
              <button type="button" className={c.help} onClick={() => setHelpOpen(!helpOpen)} aria-expanded={helpOpen}>
                Where do I find the link? <span className={helpOpen ? c.chevOpen : c.chev}>▾</span>
              </button>
              {helpOpen && (
                <div className={c.helpBody}>
                  <p>Open the response sheet after logging in at xatonline.in and copy the address from the browser bar.</p>
                  <p>If it opens inside the portal, press <kbd>Ctrl</kbd> + <kbd>U</kbd>, search for <kbd>digialm</kbd> and copy the link ending in .html.</p>
                  <p>PDFs and screenshots do not work.</p>
                </div>
              )}
              <p className={c.fine}>Free. Your phone, email and XAT ID are never shown publicly.</p>
              <a href="#quick-estimate" className={c.notifyLink} style={{ marginTop: 4 }}>No response sheet yet? Estimate your score from attempts →</a>
            </form>
          </section>
        )}

        {/* Quick estimate */}
        {!result && (
          <section id="quick-estimate" className={c.card} style={{ maxWidth: 760, margin: "8px auto 0", scrollMarginTop: 90 }}>
            <h2 style={{ fontSize: "1.2rem", margin: "0 0 4px" }}>Quick XAT 2027 score estimate</h2>
            <p className={c.fine} style={{ margin: "0 0 12px", textAlign: "left" }}>Enter how many you got right and wrong in each Part 1 section (from a mock, or your best guess after the exam). Uses the XAT 2027 rule: +1, −0.25, and −0.10 for every skip after 12.</p>
            <div style={{ display: "grid", gap: 10 }}>
              {SECTIONS.map((s) => (
                <div key={s.key} style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <span style={{ flex: "1 1 180px", color: "#e8e2d6" }}>{s.name} <span style={{ color: "#9a958c" }}>({s.questions} Q)</span></span>
                  <label style={{ color: "#9a958c", fontSize: 13 }}>Right <input style={estInput} inputMode="numeric" value={est[s.key].c} onChange={setEstVal(s.key, "c")} aria-label={`${s.short} correct`} /></label>
                  <label style={{ color: "#9a958c", fontSize: 13 }}>Wrong <input style={estInput} inputMode="numeric" value={est[s.key].w} onChange={setEstVal(s.key, "w")} aria-label={`${s.short} wrong`} /></label>
                </div>
              ))}
            </div>
            {estimate.any && (
              <div style={{ marginTop: 14, padding: "12px 14px", borderRadius: 12, background: "rgba(249,160,27,0.08)", border: "1px solid rgba(249,160,27,0.3)" }}>
                <div style={{ fontSize: "1.6rem", fontWeight: 700, color: "#f9a01b" }}>{fmt(estimate.total)} <span style={{ fontSize: "0.95rem", color: "#cfc9bf", fontWeight: 500 }}>estimated Part 1 score</span></div>
                <div style={{ color: "#cfc9bf", fontSize: 14, marginTop: 4 }}>
                  {estimate.per.map((x) => `${x.short} ${fmt(x.score)}`).join(" · ")} · {estimate.skipped} skipped ({Math.min(estimate.skipped, 12)} free{estimate.penalty > 0 ? `, penalty −${fmt(estimate.penalty)}` : ""})
                </div>
              </div>
            )}
            <div style={{ marginTop: 16 }}>
              <CatAlertsInline exam="XAT 2027" title="Get an email when the XAT 2027 response sheet is out" text="We'll email you the moment XLRI releases the XAT 2027 response sheet (expected in the first week of January), with a 1-minute exact score check, then the answer key and result." />
            </div>
          </section>
        )}

        {/* Details popup */}
        {modalOpen && (
          <div className={c.back} role="dialog" aria-modal="true" aria-labelledby="xat-modal-title" onClick={(e) => { if (e.target === e.currentTarget && !submitting) setModalOpen(false); }}>
            <form className={c.modal} onSubmit={analyse} noValidate>
              <button type="button" className={c.x} onClick={() => setModalOpen(false)} disabled={submitting} aria-label="Close">×</button>
              <h2 id="xat-modal-title" className={c.modalTitle}>Almost there</h2>
              <p className={c.modalSub}>Tell us who you are so we can save your scorecard and send you the report link.</p>
              <label className={c.label} htmlFor="xat-name">Full name</label>
              <input id="xat-name" ref={nameRef} className={c.input} type="text" placeholder="Your full name" value={form.name} onChange={update("name")} autoComplete="name" />
              <div className={c.row}>
                <div>
                  <label className={c.label} htmlFor="xat-mobile">WhatsApp number</label>
                  <input id="xat-mobile" className={c.input} type="tel" inputMode="numeric" placeholder="10-digit number" value={form.mobile} onChange={update("mobile")} autoComplete="tel-national" />
                </div>
                <div>
                  <label className={c.label} htmlFor="xat-email">Email</label>
                  <input id="xat-email" className={c.input} type="email" placeholder="you@email.com" value={form.email} onChange={update("email")} autoComplete="email" />
                </div>
              </div>
              <span className={c.label}>Category</span>
              <div className={c.chips} role="radiogroup" aria-label="Category">
                {CATEGORIES.map((cat) => (
                  <button key={cat} type="button" role="radio" aria-checked={form.category === cat} className={`${c.chip} ${form.category === cat ? c.chipOn : ""}`} onClick={() => { setModalError(""); setForm((p) => ({ ...p, category: cat })); }}>{cat}</button>
                ))}
              </div>
              <label className={c.label} htmlFor="xat-city">City <span className={c.optional}>(optional)</span></label>
              <input id="xat-city" className={c.input} type="text" placeholder="e.g. Jamshedpur" value={form.city} onChange={update("city")} autoComplete="address-level2" />
              {modalError && <div className={c.error} role="alert">{modalError}</div>}
              <button type="submit" className={c.cta} disabled={submitting}>{submitting ? "Reading your response sheet..." : "Show my XAT score"}</button>
              <p className={c.fine}>Your phone and email are never shown publicly.</p>
            </form>
          </div>
        )}

        {board.leaderboard.length >= 5 && (
          <section className={c.board}>
            <h2 className={c.boardTitle}>Top XAT 2027 scores so far</h2>
            <div className={c.boardList}>
              {board.leaderboard.slice(0, 10).map((s, i) => (
                <div key={i} className={c.boardRow}>
                  <span className={c.boardRank}>{i + 1}</span>
                  <span className={c.boardName}>{s.name}{s.city && <span className={c.boardCity}> · {s.city}</span>}</span>
                  <span className={c.boardScore}>{s.total}{s.provisional ? "*" : ""}</span>
                </div>
              ))}
            </div>
            <p className={c.boardNote}>Part 1 score after the skip penalty, from response sheets checked here{board.avg != null ? ` (average ${board.avg})` : ""}. * Provisional until the answer key is out.</p>
          </section>
        )}

        {/* ════════ SEO ARTICLE ════════ */}
        <article className={ui.article}>
          <h2>XAT Score Calculator 2027: calculate your XAT marks from the response sheet</h2>
          <p className={ui.lede}>Section-wise XAT 2027 marks, the new 12-question skip rule, GK shown separately, and a report you can share</p>
          <p>
            The <strong>XAT Score Calculator 2027</strong> by IPM Careers reads your official XAT response sheet and works out your exact
            score in seconds. It checks every question, applies the <strong>XAT 2027 marking scheme</strong> (+1 for a correct answer, −0.25 for a
            wrong one and −0.10 for every Part 1 question left unanswered after the first 12) and shows your marks in Verbal Ability &amp; Logical
            Reasoning, Decision Making and Quantitative Aptitude &amp; Data Interpretation, plus your General Knowledge score on its own. No sheet
            yet? Use the <a href="#quick-estimate">quick estimate</a> above with your attempts from a mock or from memory.
          </p>

          <h2 id="marking-scheme">XAT 2027 marking scheme (revised): 12 free skips</h2>
          <p>
            XLRI has changed one rule for XAT 2027: the number of Part 1 questions you can leave unanswered without a penalty has gone up
            <strong> from 8 to 12</strong>. The official XAT 2027 overview says 0.10 marks are deducted for each unattempted question after 12
            unattempted questions. Everything else stays the same.
          </p>
          <div className={ui.tableWrap}>
            <table className={ui.table}>
              <thead><tr><th>Part</th><th>Correct</th><th>Wrong</th><th>Unattempted</th></tr></thead>
              <tbody>
                <tr><td>Part 1: VA &amp; LR, DM, QA &amp; DI</td><td>+1</td><td>−0.25</td><td>First 12 free, then −0.10 each</td></tr>
                <tr><td>Part 2: General Knowledge</td><td>+1</td><td>0</td><td>0</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            GK marks are <strong>not used for the XAT percentile</strong> or cut-offs. XLRI uses them only in its own final selection, so the
            calculator reports GK separately.
          </p>

          <h3>How to calculate your XAT score</h3>
          <p><strong>XAT Part 1 score = correct × 1 − wrong × 0.25 − 0.10 × (unattempted − 12)</strong>, where the last part applies only if you left more than 12 questions unanswered.</p>
          <ul>
            <li><strong>Example 1:</strong> 40 correct, 12 wrong, 23 unattempted out of 75. Score = 40 − 3 − 0.10 × 11 = <strong>35.9</strong>. Under the old 8-skip rule it would have been 35.5.</li>
            <li><strong>Example 2:</strong> 35 correct, 30 wrong, 10 unattempted. Score = 35 − 7.5 − 0 = <strong>27.5</strong>. No skip penalty, but the wrong answers cost 7.5 marks.</li>
          </ul>
          <h3>How many questions should you skip in XAT 2027?</h3>
          <p>
            The first 12 skips are free. After that, a skip costs 0.10 and a wrong answer costs 0.25. A blind guess on a five-option question has
            an expected value of zero (0.2 × 1 − 0.8 × 0.25), which is already better than the −0.10 for skipping, and a guess you have narrowed
            to two or three options is clearly worth taking. Plan to use your 12 free skips on the longest or least familiar questions.
          </p>

          <h2>XAT 2027 exam pattern</h2>
          <p>XAT 2027 is a 180-minute computer-based test in two parts. XLRI gives the question counts as approximate.</p>
          <div className={ui.tableWrap}>
            <table className={ui.table}>
              <thead><tr><th>Section</th><th>Part</th><th>Questions (about)</th></tr></thead>
              <tbody>
                <tr><td>Verbal Ability &amp; Logical Reasoning (VA &amp; LR)</td><td>Part 1</td><td>26</td></tr>
                <tr><td>Decision Making (DM)</td><td>Part 1</td><td>21</td></tr>
                <tr><td>Quantitative Aptitude &amp; Data Interpretation (QA &amp; DI)</td><td>Part 1</td><td>28</td></tr>
                <tr><td>General Knowledge (8 static, 12 current affairs)</td><td>Part 2</td><td>20</td></tr>
                <tr><td><strong>Total</strong></td><td><strong>170 + 10 minutes</strong></td><td><strong>95</strong></td></tr>
              </tbody>
            </table>
          </div>

          <h2 id="dates">XAT 2027 important dates</h2>
          <div className={ui.tableWrap}>
            <table className={ui.table}>
              <thead><tr><th>Event</th><th>XAT 2027</th><th>XAT 2026 (actual)</th></tr></thead>
              <tbody>
                <tr><td>Registration closes</td><td>6 December 2026</td><td>11 December 2025 (extended)</td></tr>
                <tr><td>Admit card</td><td>20 December 2026 (tentative)</td><td>25 December 2025</td></tr>
                <tr><td>Exam</td><td>Sunday, 3 January 2027, 2 pm to 5 pm</td><td>4 January 2026</td></tr>
                <tr><td>Response sheet</td><td>Expected first week of January 2027</td><td>6 January 2026</td></tr>
                <tr><td>Provisional answer key</td><td>Expected in January 2027</td><td>9 January 2026</td></tr>
                <tr><td>Result</td><td>Last week of January 2027 (XLRI)</td><td>16 January 2026</td></tr>
              </tbody>
            </table>
          </div>
          <p>XAT 2027 dates are from the official XAT bulletin. XAT 2026 dates are from news reports at the time.</p>

          <h2 id="response-sheet">XAT response sheet 2027: how to check your score</h2>
          <ol>
            <li><strong>Laptop:</strong> log in at xatonline.in, open the response sheet and copy the link from the address bar. If you only see the portal address, press Ctrl + U, search for <em>digialm</em> and copy the link ending in .html.</li>
            <li><strong>Mobile:</strong> open the response sheet, tap the address bar and copy the link, or use the browser menu (⋮) → Download / Save page and upload the file with <em>Upload the saved page</em>. Screenshots and PDFs will not work.</li>
            <li>Paste the link above, add your details and tap <em>Calculate my XAT score</em>.</li>
          </ol>
          <p>
            The XAT 2026 response sheet marked the correct option for every question, so the calculator could score it straight away. If the XAT
            2027 sheet comes out before the answer key, your attempts are saved and your report updates automatically once the key is out. More
            on the <Link href="/xat-response-sheet-2027">XAT response sheet 2027</Link> and the <Link href="/xat-answer-key-2027">XAT answer key 2027</Link>.
          </p>

          <h2 id="percentile">XAT score vs percentile and XLRI cut-offs</h2>
          <p>
            XLRI does not publish a score-to-percentile table. Before the XAT 2026 result, Outlook estimated (from six years of data) that about
            <strong> 35 to 36 marks</strong> would be 99 percentile, <strong>29 to 30</strong> would be 95 percentile and <strong>25 to 26</strong>
            would be 90 percentile. Treat these as rough guides: XAT 2027 allows 12 free skips instead of 8, which pushes scores up slightly.
          </p>
          <div className={ui.tableWrap}>
            <table className={ui.table}>
              <thead><tr><th>XLRI programme (XAT 2025, official)</th><th>Overall percentile cut-off</th></tr></thead>
              <tbody>
                <tr><td>BM, male</td><td>96</td></tr>
                <tr><td>BM, female</td><td>91</td></tr>
                <tr><td>HRM, engineering male / non-engineering male</td><td>95 / 93</td></tr>
                <tr><td>HRM, engineering female / non-engineering female</td><td>90 / 87</td></tr>
              </tbody>
            </table>
          </div>
          <p>XLRI also sets sectional cut-offs in QA &amp; DI, VA &amp; LR and DM, so a strong total with one weak section can still miss a call. XAT scores are accepted by 250+ B-schools.</p>

          <p>Also writing CAT? Use the <Link href="/cat-score-calculator">CAT score calculator</Link> and the <Link href="/iim-call-predictor">IIM call predictor</Link>, and track every deadline on <Link href="/mba-application-forms">MBA application forms 2027</Link>.</p>

          <h2 style={{ fontSize: "1.35rem" }}>Frequently asked questions: XAT 2027 Score Calculator</h2>
          {FAQS.map((f, i) => (
            <details key={i} className={ui.faqItem}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
          <p className={c.fine} style={{ textAlign: "left", marginTop: 18 }}>
            Sources: XAT 2027 overview and bulletin on xatonline.in (pattern, marking scheme, dates); XLRI press release on XAT 2025 cut-offs;
            news reports for XAT 2026 dates and the Outlook percentile estimate. Last updated {BUILD_DATE}.
          </p>
        </article>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebApplication",
                name: "XAT 2027 Score Calculator",
                url: PAGE_URL,
                applicationCategory: "EducationalApplication",
                operatingSystem: "All",
                offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
                description: "Free XAT 2027 score calculator. Paste your XAT response sheet link to get VA & LR, DM, QA & DI and GK marks with the revised marking scheme (12 free skips, then -0.10 each).",
                creator: { "@type": "Organization", name: "IPM Careers", url: "https://ipmcareer.com" },
                datePublished: "2026-12-05",
                dateModified: BUILD_DATE,
              },
              {
                "@type": "HowTo",
                name: "How to calculate your XAT 2027 score from the response sheet",
                totalTime: "PT2M",
                step: [
                  { "@type": "HowToStep", name: "Open your response sheet", text: "Log in at xatonline.in and open your XAT 2027 response sheet." },
                  { "@type": "HowToStep", name: "Copy the link", text: "Copy the response sheet link that starts with https://cdn3.digialm.com/ and ends with .html." },
                  { "@type": "HowToStep", name: "Paste and calculate", text: "Paste the link in the XAT 2027 Score Calculator, enter your details and tap Calculate my XAT score." },
                ],
              },
              { "@type": "FAQPage", mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
              {
                "@type": "BreadcrumbList",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "IPM Careers", item: "https://register.ipmcareer.com/" },
                  { "@type": "ListItem", position: 2, name: "XAT 2027 Score Calculator", item: PAGE_URL },
                ],
              },
            ],
          }),
        }}
      />
    </AppShell>
  );
}
