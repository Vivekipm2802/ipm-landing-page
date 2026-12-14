import { useEffect, useRef, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { NextSeo } from "next-seo";
import AppShell from "../components/AppShell";
import s from "./IimbMock.module.css";
import { sendLeadToCrm } from "../lib/crm";
import { LiveInterview, liveSupported } from "../lib/liveInterview";
import { PANEL, MAJORS, TOTAL_QUESTIONS, MIN_ANSWERS_FOR_REPORT, SOP_MAX, PHASE_LABEL, REPORTED, ROUND_FACTS } from "../lib/iimbMock";

const PAGE_URL = "https://register.ipmcareer.com/iimb-ug-mock-interview";
const BATCH_URL = "https://ipmcareer.com/iimb-interview-prep/";
const WA = "918299470392";
// Gemini Live (real-time voice). Off by default until tested on real phones/laptops; open the page with ?live=1 to try it.
const LIVE_DEFAULT = false;

const FAQS = [
  { q: "What is asked in the IIM Bangalore UG interview?", a: "Candidates who sat the 2026 IIMB UG interviews told us the panel started with their introduction and their interview form, then picked one thread and cross-questioned on it. Most also got a current-affairs question, a Class 11-12 maths or economics concept, a data science concept and a thinking-on-your-feet question such as a problem nobody has solved with AI." },
  { q: "How many panelists are there in the IIMB UG interview?", a: "In 2026, candidates reported a panel of two. Several described one professor from Data Science and one from Economics. Interviews lasted about 20 to 40 minutes." },
  { q: "How does this AI mock interview work?", a: "You paste what you wrote in your IIMB interview form (optional but recommended), then a two-member AI panel asks you 8 questions out loud. You answer by speaking (or typing). The panel follows up on your answers and pushes back when an answer is vague, like the real panel did. At the end you get a report with a score for every answer and a stronger sample answer." },
  { q: "Is the IIMB UG mock interview free?", a: "Yes. You can take up to 3 full mock interviews a day for free. For a live mock with an IPM Careers mentor, join the IIMB UG Interview Prep Batch or book a 1-on-1 session on WhatsApp." },
  { q: "Does my video get recorded?", a: "No. The camera is optional and only shows you to yourself, like a mirror, so you can practise eye contact and posture. Your video never leaves your device. Only the text of your answers is saved, to build your report." },
  { q: "Which browser should I use?", a: "Chrome or Edge on a laptop or Android phone work best for speaking your answers. On other browsers you can type your answers; the panel still reads every question aloud." },
];

const PHOTO = { ds: "/iimb-mock/panel-ds.jpg", eco: "/iimb-mock/panel-eco.jpg", student: "/iimb-mock/student.jpg" };
function Bars() { return <span className={s.bars}><i></i><i></i><i></i><i></i></span>; }

// Animated "live call" preview for the landing hero (illustrative people, not real faculty)
const DEMO = [
  { k: "eco", who: "Economics Professor", text: "Good morning. Please introduce yourself and tell us why you want to study at IIM Bangalore." },
  { k: "ds", who: "Data Science Professor", text: "You wrote that canteen sales drop on test days. How did you check it was the tests and not the weather?" },
  { k: "eco", who: "Economics Professor", text: "Suppose you had to split India's education budget. How much for schools, and why?" },
  { k: "ds", who: "Data Science Professor", text: "That sounds rehearsed. Give me one example where correlation is not causation." },
];
function CallPreview() {
  const [i, setI] = useState(0);
  const [n, setN] = useState(0);
  const [sec, setSec] = useState(252);
  useEffect(() => {
    const line = DEMO[i].text;
    if (n < line.length) { const t = setTimeout(() => setN(n + 2), 28); return () => clearTimeout(t); }
    const t = setTimeout(() => { setI((i + 1) % DEMO.length); setN(0); }, 2600);
    return () => clearTimeout(t);
  }, [i, n]);
  useEffect(() => { const t = setInterval(() => setSec((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  const cur = DEMO[i];
  return (
    <div className={s.call} aria-hidden="true">
      <div className={s.callTop}>
        <span className={s.liveTag}><i></i>LIVE</span>
        <span>IIMB UG interview · panel room</span>
        <span>{mmss(sec)}</span>
      </div>
      <div className={s.callGrid}>
        {["ds", "eco"].map((k) => (
          <div key={k} className={`${s.callTile} ${cur.k === k ? s.callTileOn : ""}`}>
            <img src={PHOTO[k]} alt="" loading="eager" />
            <span className={s.nameTag}>{cur.k === k && <Bars />}{PANEL[k].title}</span>
          </div>
        ))}
      </div>
      <div className={s.caption}><b>{cur.who}:</b> {cur.text.slice(0, n)}<span className={s.cursor}></span></div>
      <div className={s.pip}><img src={PHOTO.student} alt="" /></div>
      <div className={s.controls}><span className={s.ctl}>🎙️</span><span className={s.ctl}>📷</span><span className={`${s.ctl} ${s.ctlEnd}`}>✕</span></div>
    </div>
  );
}
const mmss = (t) => `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;

// Tells the team (WhatsApp + email, throttled) when a student hits a problem
function reportGlitch(uid, kind, msg) {
  try {
    const body = JSON.stringify({ uid: uid || null, kind, msg: String(msg || "").slice(0, 200) });
    if (!(navigator.sendBeacon && navigator.sendBeacon("/api/iimb-mock/glitch", new Blob([body], { type: "application/json" })))) fetch("/api/iimb-mock/glitch", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
  } catch {}
}

export default function IimbMockInterview() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", phone: "", email: "", city: "", major: "ds", sop: "" });
  const [stage, setStage] = useState("setup"); // setup | room | finishing
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [uid, setUid] = useState(null);
  const [q, setQ] = useState(null); // { text, speaker, phase, index }
  const [answered, setAnswered] = useState(0);
  const [answer, setAnswer] = useState("");
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(null);
  const [muted, setMuted] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const [secs, setSecs] = useState(0);
  const [srOk, setSrOk] = useState(true);
  // Gemini Live (real-time voice) mode
  const [live, setLive] = useState(false);
  const [liveState, setLiveState] = useState("");
  const [liveCap, setLiveCap] = useState({ panel: "", heard: "" });
  const [liveCounts, setLiveCounts] = useState({ panel: 0, student: 0 });
  const [micOff, setMicOff] = useState(false);

  const recRef = useRef(null);
  const wantRef = useRef(false);
  const finalRef = useRef("");
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const mutedRef = useRef(false);
  const voicesRef = useRef([]);
  const audioRef = useRef(null);
  const cacheRef = useRef({});
  const uidRef = useRef(null);
  const liveRef = useRef(null);
  const ctxRef = useRef(null);
  const logTimer = useRef(null);

  useEffect(() => { mutedRef.current = muted; if (muted && typeof window !== "undefined") { window.speechSynthesis?.cancel(); try { audioRef.current?.pause(); } catch {} setSpeaking(null); } }, [muted]);
  useEffect(() => {
    if (typeof window === "undefined") return;
    setSrOk(Boolean(window.SpeechRecognition || window.webkitSpeechRecognition));
    const load = () => { voicesRef.current = window.speechSynthesis?.getVoices?.() || []; };
    load();
    if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = load;
    return () => { stopListening(); window.speechSynthesis?.cancel(); try { audioRef.current?.pause(); } catch {} stopCam(); try { liveRef.current?.stop(); } catch {} try { ctxRef.current?.close(); } catch {} };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Answer timer
  useEffect(() => {
    if (stage !== "room" || !q || busy) return;
    const t = setInterval(() => setSecs((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [stage, q, busy]);

  // Warn before leaving mid-interview
  useEffect(() => {
    if (stage !== "room") return;
    const h = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [stage]);

  function pickVoice(speaker) {
    const all = voicesRef.current.filter((v) => /^en/i.test(v.lang));
    const indian = all.filter((v) => /en[-_]IN/i.test(v.lang) || /india/i.test(v.name));
    const pool = indian.length ? indian : all;
    if (!pool.length) return null;
    return speaker === "ds" ? pool[0] : pool[Math.min(1, pool.length - 1)];
  }
  function stopAudio() { try { audioRef.current?.pause(); } catch {} window.speechSynthesis?.cancel(); setSpeaking(null); }

  // Natural voice from the server (Gemini TTS); browser voice if it fails or takes too long
  async function speak(text, speaker) {
    if (typeof window === "undefined" || mutedRef.current) return;
    stopAudio();
    const key = `${speaker}|${text}`;
    let url = cacheRef.current[key];
    if (!url && uidRef.current) {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 9000);
        const r = await fetch("/api/iimb-mock/tts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ uid: uidRef.current, text, speaker }), signal: ctrl.signal });
        clearTimeout(timer);
        if (r.ok) { url = URL.createObjectURL(await r.blob()); cacheRef.current[key] = url; }
      } catch {}
    }
    if (mutedRef.current || wantRef.current) return; // muted, or the student already started answering
    if (url && audioRef.current) {
      const a = audioRef.current;
      try {
        await new Promise((resolve, reject) => {
          a.onended = resolve; a.onerror = reject;
          a.src = url; setSpeaking(speaker);
          const p = a.play(); if (p && p.catch) p.catch(reject);
        });
        setSpeaking(null);
        return;
      } catch { setSpeaking(null); }
    }
    return speakBrowser(text, speaker);
  }

  function speakBrowser(text, speaker) {
    return new Promise((resolve) => {
      if (typeof window === "undefined" || !window.speechSynthesis || mutedRef.current) { resolve(); return; }
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        const v = pickVoice(speaker);
        if (v) u.voice = v;
        u.lang = v?.lang || "en-IN";
        u.rate = 0.98;
        u.pitch = speaker === "ds" ? 0.92 : 1.08;
        setSpeaking(speaker);
        const done = () => { setSpeaking(null); resolve(); };
        u.onend = done; u.onerror = done;
        window.speechSynthesis.speak(u);
        setTimeout(done, Math.min(45000, 4000 + text.length * 90)); // safety net
      } catch { setSpeaking(null); resolve(); }
    });
  }

  function startListening() {
    const SR = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SR) { setSrOk(false); return; }
    stopAudio();
    finalRef.current = answer ? answer.trim() + " " : "";
    const rec = new SR();
    rec.lang = "en-IN"; rec.continuous = true; rec.interimResults = true;
    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalRef.current += t.trim() + " ";
        else interim += t;
      }
      setAnswer((finalRef.current + interim).replace(/\s+/g, " ").trimStart());
    };
    rec.onerror = (e) => { if (e.error === "not-allowed" || e.error === "service-not-allowed") { reportGlitch(uidRef.current, "mic-blocked", e.error); setErr("Microphone access was blocked. Allow the mic in your browser, or type your answer below."); wantRef.current = false; setListening(false); } };
    rec.onend = () => { if (wantRef.current) { try { rec.start(); } catch { setListening(false); } } else setListening(false); };
    recRef.current = rec; wantRef.current = true; setListening(true); setErr("");
    try { rec.start(); } catch { setListening(false); }
  }
  function stopListening() {
    wantRef.current = false;
    try { recRef.current?.stop(); } catch {}
    setListening(false);
  }

  async function startCam() {
    try {
      const st = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = st; setCamOn(true);
      setTimeout(() => { if (videoRef.current) videoRef.current.srcObject = st; }, 50);
    } catch { setErr("Camera not available. You can continue without it."); }
  }
  function stopCam() { streamRef.current?.getTracks().forEach((t) => t.stop()); streamRef.current = null; setCamOn(false); }

  function utm() {
    try {
      const p = new URLSearchParams(window.location.search); const o = {};
      ["utm_source", "utm_medium", "utm_campaign", "src"].forEach((k) => { if (p.get(k)) o[k] = p.get(k); });
      return Object.keys(o).length ? o : null;
    } catch { return null; }
  }

  async function begin(e) {
    e.preventDefault();
    setErr("");
    const phone = form.phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
    if (form.name.trim().length < 2) return setErr("Please enter your name.");
    if (!/^[6-9]\d{9}$/.test(phone)) return setErr("Please enter a valid 10-digit mobile number.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) return setErr("Please enter a valid email address.");
    setBusy(true);
    // Unlock speech on this tap (mobile browsers need a user gesture)
    try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; window.speechSynthesis?.speak(u); } catch {}
    try { if (!audioRef.current) audioRef.current = new Audio(); const a = audioRef.current; a.muted = true; a.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA="; const pp = a.play(); if (pp && pp.catch) pp.catch(() => {}); setTimeout(() => { a.muted = false; }, 300); } catch {}
    // Live voice needs an AudioContext created inside this tap (mobile browsers)
    const wantLive = liveSupported() && (LIVE_DEFAULT ? !/[?&]classic=1/.test(window.location.search) : /[?&]live=1/.test(window.location.search));
    if (wantLive && !ctxRef.current) { try { ctxRef.current = new (window.AudioContext || window.webkitAudioContext)(); ctxRef.current.resume(); } catch { ctxRef.current = null; } }
    sendLeadToCrm({ name: form.name.trim(), phone, email: form.email.trim(), city: form.city.trim(), target: "IIMB UG" }, "register-iimb-ug-mock-interview");
    try {
      const r = await fetch("/api/iimb-mock/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, phone, utm: utm() }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Could not start.");
      setUid(j.uid); uidRef.current = j.uid; setQ({ text: j.question, speaker: j.speaker, phase: j.phase, index: 0 }); setStage("room"); setSecs(0); setAnswer("");
      setBusy(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
      if (wantLive && ctxRef.current) {
        try { await startLive(j.uid); return; } catch (lx) { console.warn("Live voice unavailable, using standard mode:", lx?.message); }
      }
      speak(j.question, j.speaker);
    } catch (ex) { if (!/valid|enter your|Please enter|limit|already|today/i.test(ex.message || "")) reportGlitch(null, "start-failed", ex.message); setErr(ex.message); setBusy(false); }
  }

  // ── Gemini Live mode ───────────────────────────────────────────────
  function saveLog(turns, final = false) {
    if (!uidRef.current || !turns || !turns.length) return Promise.resolve();
    return fetch("/api/iimb-mock/live-log", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ uid: uidRef.current, turns, final }) }).catch(() => {});
  }

  async function startLive(id) {
    setLive(true); setLiveState("connecting"); setLiveCap({ panel: "", heard: "" }); setLiveCounts({ panel: 0, student: 0 });
    const lv = new LiveInterview({
      uid: id,
      audioCtx: ctxRef.current,
      onState: (st) => setLiveState(st),
      onCaption: (c) => setLiveCap((prev) => ({ ...prev, ...c })),
      onTurns: (turns) => {
        setLiveCounts({ panel: turns.filter((x) => x.role === "panel").length, student: turns.filter((x) => x.role === "student").length });
        clearTimeout(logTimer.current);
        logTimer.current = setTimeout(() => saveLog(turns), 1200);
      },
      onEnded: () => finish(),
      onFail: async (msg, turns) => {
        // Live dropped mid-interview: save what we have and continue in standard (turn-based) mode
        liveRef.current = null; setLive(false);
        await saveLog(turns);
        const panels = turns.filter((x) => x.role === "panel");
        const last = panels[panels.length - 1];
        const lastIsPanel = turns.length && turns[turns.length - 1].role === "panel";
        if (last && lastIsPanel) {
          setQ({ text: last.text, speaker: "eco", phase: "live", index: Math.min(panels.length - 1, TOTAL_QUESTIONS - 1) });
          setAnswered(turns.filter((x) => x.role === "student").length);
          reportGlitch(uidRef.current, "live-dropped", msg); setErr("The live voice connection dropped. You can keep going here: speak or type your answer and tap Done.");
        } else {
          setErr("The live voice connection dropped. Tap End and get report, or refresh to start a new mock.");
        }
      },
    });
    liveRef.current = lv;
    try {
      await Promise.race([lv.start(), new Promise((_, rej) => setTimeout(() => rej(new Error("Live start timed out")), 15000))]);
    } catch (e) {
      try { await lv.stop(); } catch {}
      liveRef.current = null; setLive(false);
      throw e;
    }
  }

  function toggleMic() { const v = !micOff; setMicOff(v); liveRef.current?.setMicMuted(v); }

  async function finish() {
    stopListening(); stopAudio(); stopCam();
    setStage("finishing"); setErr("");
    if (liveRef.current) {
      const turns = await liveRef.current.stop();
      liveRef.current = null;
      clearTimeout(logTimer.current);
      await saveLog(turns, true);
    }
    try {
      const call = () => fetch("/api/iimb-mock/report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ uid: uidRef.current || uid }) });
      let r = await call();
      // If the AI is busy, go to the report page anyway: it keeps retrying and the answers are already saved
      if (r.status === 502 || r.status === 504) { router.push(`/iimb-mock-report/${uidRef.current || uid}`); return; }
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Report failed.");
      router.push(`/iimb-mock-report/${uidRef.current || uid}`);
    } catch (ex) { reportGlitch(uidRef.current || uid, "report-failed", ex.message); setErr(ex.message); }
  }

  async function submit() {
    const text = answer.trim();
    if (!text) { setErr("Say or type your answer first. Even 'I am not sure, but I think...' is better than silence."); return; }
    stopListening(); setErr(""); setBusy(true);
    try {
      const r = await fetch("/api/iimb-mock/next", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ uid, answer: text }) });
      const j = await r.json();
      if (!r.ok && !j.done) throw new Error(j.error || "Something went wrong. Tap Done again.");
      if (!j.repeat) setAnswered((n) => n + 1); setAnswer(""); finalRef.current = ""; setSecs(0);
      if (j.done) {
        setQ({ text: j.closing || "Thank you. That is all from our side.", speaker: j.speaker || "ds", phase: "closing", index: TOTAL_QUESTIONS });
        setBusy(false);
        await speak(j.closing || "Thank you.", j.speaker || "ds");
        finish();
        return;
      }
      setQ({ text: j.question, speaker: j.speaker, phase: j.phase, index: j.index });
      setBusy(false);
      speak(j.question, j.speaker);
    } catch (ex) { reportGlitch(uidRef.current || uid, "next-failed", ex.message); setErr(ex.message); setBusy(false); }
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const qNum = q ? Math.min(q.index + 1, TOTAL_QUESTIONS) : 0;

  return (
    <AppShell activePage="/iimb-ug-mock-interview" pageTitle="IIMB UG Mock Interview">
      <NextSeo
        title="IIM Bangalore UG Mock Interview: Free AI Panel | IIMB UG Interview Questions"
        description="Free IIMB UG mock interview with a 2-professor AI panel (Data Science + Economics), built from what real 2026 candidates were asked. Speak your answers, face follow-ups, get a scored report."
        canonical={PAGE_URL}
        openGraph={{ url: PAGE_URL, title: "IIM Bangalore UG Mock Interview (Free AI Panel)", description: "Practise the IIMB UG interview out loud with a 2-professor AI panel and get a detailed report on every answer.", site_name: "IPM Careers" }}
      />
      <Head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "WebApplication", name: "IIMB UG Mock Interview", url: PAGE_URL, applicationCategory: "EducationalApplication", operatingSystem: "Web", offers: { "@type": "Offer", price: "0", priceCurrency: "INR" }, provider: { "@type": "Organization", name: "IPM Careers", url: "https://www.ipmcareer.com" } }) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "IPM Careers", item: "https://register.ipmcareer.com/" }, { "@type": "ListItem", position: 2, name: "IIMB UG Mock Interview", item: PAGE_URL }] }) }} />
      </Head>

      <div className={s.page}>
        <div className={s.wrap}>
          {stage === "setup" && (
            <>
              <section className={`${s.hero} ${s.heroGrid}`}>
                <div>
                <span className={s.eyebrow}><span className={s.dot}></span>IIMB UG 2027 interviews · practise now</span>
                <h1 className={s.h1}>IIM Bangalore UG Mock Interview. <span className={s.accent}>Face the panel before the panel.</span></h1>
                <p className={s.lead}>A two-professor AI panel (Data Science and Economics) reads your interview form, asks you 8 questions out loud, follows up on what you say and pushes back on vague answers. Built from what real 2026 IIMB UG candidates told us they were asked.</p>
                <div className={s.chips}>
                  <span className={s.chip}>🎙️ Speak your answers</span>
                  <span className={s.chip}>👥 2-member panel</span>
                  <span className={s.chip}>📝 Scored report on every answer</span>
                  <span className={s.chip}>Free · about 15 minutes</span>
                </div>
                </div>
                <CallPreview />
              </section>

              <div className={s.grid}>
                <form className={`${s.card} ${s.cardGold}`} onSubmit={begin}>
                  <p className={s.cardTitle}>Start your mock interview</p>
                  <p className={s.cardSub}>Use a quiet room. Chrome or Edge works best for speaking; you can also type.</p>
                  <div className={s.form}>
                    <div className={s.row2}>
                      <div><label className={s.label} htmlFor="mn">Your name</label><input id="mn" className={s.input} value={form.name} onChange={set("name")} autoComplete="name" placeholder="First and last name" /></div>
                      <div><label className={s.label} htmlFor="mc">City <span className={s.opt}>(optional)</span></label><input id="mc" className={s.input} value={form.city} onChange={set("city")} placeholder="e.g. Delhi" /></div>
                    </div>
                    <div className={s.row2}>
                      <div><label className={s.label} htmlFor="mp">WhatsApp number</label><input id="mp" className={s.input} value={form.phone} onChange={set("phone")} inputMode="tel" autoComplete="tel" placeholder="10-digit mobile" /></div>
                      <div><label className={s.label} htmlFor="me">Email</label><input id="me" className={s.input} value={form.email} onChange={set("email")} type="email" autoComplete="email" placeholder="you@example.com" /></div>
                    </div>
                    <div>
                      <span className={s.label}>Preferred major</span>
                      <div className={s.pills}>
                        {MAJORS.map((m) => <button type="button" key={m.key} className={`${s.pill} ${form.major === m.key ? s.pillOn : ""}`} onClick={() => setForm((f) => ({ ...f, major: m.key }))}>{m.label}</button>)}
                      </div>
                    </div>
                    <div>
                      <label className={s.label} htmlFor="ms">Paste your IIMB interview form / SOP <span className={s.opt}>(recommended)</span></label>
                      <textarea id="ms" className={s.textarea} value={form.sop} onChange={set("sop")} maxLength={SOP_MAX} placeholder="Why this programme, your goals, projects, achievements, hobbies... The panel builds most questions from this, just like the real one." />
                      <div className={s.hint}>{form.sop.length}/{SOP_MAX} characters. Without it, the panel works from your introduction.</div>
                    </div>
                    {err && <p className={s.err}>{err}</p>}
                    <button className={s.btn} disabled={busy}>{busy ? "Setting up the panel..." : "Enter the interview room →"}</button>
                    <p className={s.fine}>Free, up to 3 mocks a day. Your camera (optional) stays on your device; only the text of your answers is saved to build your report. We may WhatsApp you about IIMB interview prep.</p>
                  </div>
                </form>

                <div className={s.card}>
                  <p className={s.cardTitle}>The real round, as 2026 candidates described it</p>
                  <table className={s.facts}><tbody>{ROUND_FACTS.map(([k, v]) => <tr key={k}><td>{k}</td><td>{v}</td></tr>)}</tbody></table>
                  <p className={s.cardTitle} style={{ marginTop: 16 }}>How this mock works</p>
                  <ul className={s.list}>
                    <li>Introduction, then 3 questions drilled from your form</li>
                    <li>1 current-affairs question from recent news</li>
                    <li>1 maths or economics concept, 1 data science concept</li>
                    <li>1 thinking-on-your-feet question, with pushback</li>
                    <li>Report: score per answer, what to fix, a stronger sample answer</li>
                  </ul>
                </div>
              </div>

              <section className={s.section}>
                <h2 className={s.h2}>IIMB UG interview questions asked in 2026</h2>
                <p className={s.p}>These are questions IIM Bangalore UG candidates in our 2026 prep group said the panel asked them (anonymised). Notice how many come straight from what the student wrote or said.</p>
                <div className={s.two}>
                  <div className={s.card}><div className={s.qGroup}><h3>Introduction and motivation</h3><ul className={s.list}>{REPORTED.intro.map((x) => <li key={x}>{x}</li>)}</ul></div></div>
                  <div className={s.card}><div className={s.qGroup}><h3>From the interview form</h3><ul className={s.list}>{REPORTED.form.map((x) => <li key={x}>{x}</li>)}</ul></div></div>
                  <div className={s.card}><div className={s.qGroup}><h3>Maths and economics</h3><ul className={s.list}>{REPORTED.maths_econ.map((x) => <li key={x}>{x}</li>)}</ul></div></div>
                  <div className={s.card}><div className={s.qGroup}><h3>Data science, current affairs, thinking on your feet</h3><ul className={s.list}>{[...REPORTED.data_science, ...REPORTED.current, ...REPORTED.original].map((x) => <li key={x}>{x}</li>)}</ul></div></div>
                </div>
              </section>

              <section className={s.section}>
                <h2 className={s.h2}>How to prepare for the IIMB UG interview</h2>
                <p className={s.p}><strong>Know your form cold.</strong> Every line you wrote can become ten minutes of questions. If you wrote "AI and machine learning" as an interest, expect a data science concept. If you wrote a business idea, expect "which customers, and how would data help?"</p>
                <p className={s.p}><strong>Show your thinking, not just answers.</strong> On open questions like "a problem nobody has solved with AI", the panel tests whether your idea is really technical and really new, and how you handle pushback. Say your reasoning out loud, concede what is fair, defend what is right.</p>
                <p className={s.p}><strong>Revise Class 11-12 basics with a real-life angle.</strong> Graphs of functions, maxima and minima, probability in daily life, elasticity of demand, opportunity cost. Read the news of the last two months with one question in mind: what does this mean for students, the economy and AI?</p>
                <p className={s.p}>Want a real panel? Our mentors run live IIMB UG mock interviews in the <a href={BATCH_URL} style={{ color: "#f9a01b" }}>IIMB UG Interview Prep Batch</a>.</p>
              </section>

              <section className={`${s.section} ${s.faq}`}>
                <h2 className={s.h2}>FAQs</h2>
                {FAQS.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}
              </section>
            </>
          )}

          {stage === "room" && q && (
            <section className={s.room}>
              <div className={s.roomTop}>
                <div>
                  <div className={s.progress}>{live ? `Question ${Math.max(1, Math.min(liveCounts.panel, TOTAL_QUESTIONS))} of ${TOTAL_QUESTIONS} · live` : `Question ${qNum} of ${TOTAL_QUESTIONS}`}</div>
                  <div className={s.bar}><div className={s.barFill} style={{ width: `${((live ? liveCounts.student : answered) / TOTAL_QUESTIONS) * 100}%` }} /></div>
                </div>
                {live ? (
                <div className={s.tools}>
                  <button type="button" className={s.btnGhost} onClick={toggleMic}>{micOff ? "🎙️ Mic off · tap to unmute" : "🎙️ Mic on"}</button>
                  <button type="button" className={s.btnGhost} onClick={finish} disabled={liveCounts.student < MIN_ANSWERS_FOR_REPORT} title={liveCounts.student < MIN_ANSWERS_FOR_REPORT ? `Answer ${MIN_ANSWERS_FOR_REPORT} questions to unlock` : ""}>End and get report</button>
                </div>
                ) : (
                <div className={s.tools}>
                  <button type="button" className={s.btnGhost} onClick={() => setMuted((m) => !m)}>{muted ? "🔇 Voice off" : "🔊 Voice on"}</button>
                  <button type="button" className={s.btnGhost} onClick={() => speak(q.text, q.speaker)} disabled={muted}>↻ Repeat question</button>
                  <button type="button" className={s.btnGhost} onClick={finish} disabled={answered < MIN_ANSWERS_FOR_REPORT || busy} title={answered < MIN_ANSWERS_FOR_REPORT ? `Answer ${MIN_ANSWERS_FOR_REPORT} questions to unlock` : ""}>End and get report</button>
                </div>
                )}
              </div>

              <div className={s.stage}>
                {["ds", "eco"].map((k) => (
                  <div key={k} className={`${s.tile} ${(live ? liveState === "panel" && k === "ds" : speaking === k || (!speaking && q.speaker === k && !listening)) ? s.tileOn : ""}`}>
                    <div className={s.photoTile}><img src={PHOTO[k]} alt={PANEL[k].title} /></div>
                    {(live ? liveState === "panel" && k === "ds" : speaking === k) && <span className={`${s.liveTag} ${s.tileLive}`}><i></i>SPEAKING</span>}
                    <span className={s.tileLabel}>{(live ? liveState === "panel" && k === "ds" : speaking === k) && <Bars />}{PANEL[k].title}</span>
                  </div>
                ))}
                <div className={`${s.tile} ${s.selfTile} ${(live ? liveState === "listening" && !micOff : listening) ? s.tileOn : ""}`}>
                  {camOn ? <video ref={videoRef} autoPlay playsInline muted /> : (
                    <div className={s.selfOff}>
                      <div style={{ marginBottom: 8 }}>You</div>
                      <button type="button" className={s.btnGhost} onClick={startCam}>Turn on camera</button>
                      <div className={s.hint}>Mirror only. Never recorded or uploaded.</div>
                    </div>
                  )}
                  {camOn && <div className={s.tileTag}>You · <button type="button" onClick={stopCam} style={{ background: "none", border: 0, color: "#a9a39a", cursor: "pointer", padding: 0, font: "inherit", textDecoration: "underline" }}>camera off</button></div>}
                </div>
              </div>

              {live ? (
                <div className={s.answer}>
                  <div className={s.qBox}>
                    <div className={s.qWho}>IIMB UG panel <span className={s.qPhase}>· {liveState === "connecting" ? "connecting..." : liveState === "reconnecting" ? "reconnecting..." : liveState === "panel" ? "speaking" : "listening to you"}</span></div>
                    {liveCap.panel ? <p className={s.qText}>{liveCap.panel}</p> : <p className={`${s.qText} ${s.thinking}`}>{liveState === "connecting" ? "Connecting you to the panel. Allow microphone access when your browser asks." : "The panel is about to begin..."}</p>}
                  </div>
                  <div className={s.answerHead} style={{ marginTop: 12 }}>
                    <span className={`${s.mic} ${liveState === "listening" && !micOff ? s.micOn : ""}`} style={{ cursor: "default" }}>
                      {micOff ? "🎙️ Mic is off" : liveState === "listening" ? <><span className={s.wave}><i></i><i></i><i></i><i></i></span> Speak naturally, the panel is listening</> : liveState === "panel" ? "🔊 Panel is speaking (you can interrupt)" : "⏳ Connecting..."}
                    </span>
                    <span className={s.timer}>{mmss(secs)}</span>
                  </div>
                  <div className={s.textarea} style={{ minHeight: 80, color: liveCap.heard ? "#f4f1ea" : "#6f6a63" }} aria-live="polite">{liveCap.heard || "Your words appear here as you speak."}</div>
                  {err && <p className={s.err} style={{ marginTop: 8 }}>{err}</p>}
                  <p className={s.fine} style={{ marginTop: 8 }}>Live mode: just talk, there is no button to press. Pause for a second when you finish and the panel will reply. Headphones give the best experience.</p>
                </div>
              ) : (<>
              <div className={s.qBox}>
                <div className={s.qWho}>{PANEL[q.speaker]?.title || "Panel"} <span className={s.qPhase}>· {PHASE_LABEL[q.phase] || "Closing"}</span></div>
                {busy ? <p className={`${s.qText} ${s.thinking}`}>The panel is noting your answer...</p> : <p className={s.qText}>{q.text}</p>}
              </div>

              {q.phase !== "closing" && (
                <div className={s.answer}>
                  <div className={s.answerHead}>
                    {srOk ? (
                      <button type="button" className={`${s.mic} ${listening ? s.micOn : ""}`} onClick={listening ? stopListening : startListening} disabled={busy}>
                        {listening ? <><span className={s.wave}><i></i><i></i><i></i><i></i></span> Listening... tap to pause</> : <>🎙️ {answer ? "Continue speaking" : "Tap and answer"}</>}
                      </button>
                    ) : <span className={s.hint}>Speaking is not supported in this browser. Type your answer, or open this page in Chrome.</span>}
                    <span className={`${s.timer} ${secs >= 150 ? s.timerHot : ""}`}>{mmss(secs)}{secs >= 150 ? " · wrap up in one line" : ""}</span>
                  </div>
                  <textarea className={s.textarea} value={answer} onChange={(e) => { setAnswer(e.target.value); finalRef.current = e.target.value + " "; }} placeholder={srOk ? "Your words appear here as you speak. You can fix mistakes before sending." : "Type your answer here, the way you would say it."} disabled={busy} />
                  {err && <p className={s.err} style={{ marginTop: 8 }}>{err}</p>}
                  <div className={s.answerActions}>
                    <button type="button" className={s.btn} onClick={submit} disabled={busy || !answer.trim()}>{busy ? "Panel is thinking..." : qNum >= TOTAL_QUESTIONS ? "Done, finish interview" : "Done answering →"}</button>
                  </div>
                  <p className={s.fine} style={{ marginTop: 8 }}>Tip: aim for 45 to 90 seconds. Real panels interrupt long answers.</p>
                </div>
              )}
              </>)}
            </section>
          )}

          {stage === "finishing" && (
            <section className={`${s.card} ${s.finishing}`} style={{ marginTop: 30 }}>
              {!err ? (
                <>
                  <div className={s.spinner}></div>
                  <p className={s.cardTitle}>The panel is writing your report</p>
                  <p className={s.cardSub}>Scoring every answer and drafting stronger versions. This takes about 20 to 40 seconds.</p>
                </>
              ) : (
                <>
                  <p className={s.cardTitle}>Report not ready yet</p>
                  <p className={s.err} style={{ marginBottom: 14 }}>{err}</p>
                  <button type="button" className={s.btn} style={{ maxWidth: 260 }} onClick={finish}>Retry</button>
                </>
              )}
            </section>
          )}
        </div>
      </div>
    </AppShell>
  );
}
