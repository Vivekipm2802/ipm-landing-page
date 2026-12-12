import { useEffect, useState } from "react";
import Link from "next/link";
import { NextSeo } from "next-seo";
import AppShell from "../../components/AppShell";
import s from "../IimbMock.module.css";
import { PANEL, PHASE_LABEL, MIN_ANSWERS_FOR_REPORT, firstName, majorLabel } from "../../lib/iimbMock";

const BATCH_URL = "https://ipmcareer.com/iimb-interview-prep/";
const PAGE_URL = "https://register.ipmcareer.com/iimb-ug-mock-interview";
const DIMS = [["clarity", "Clarity"], ["depth", "Depth of thinking"], ["specificity", "Specific examples"], ["composure", "Handling pushback"], ["form_alignment", "Link to your form"], ["concepts", "Concepts (maths, eco, data)"]];

export default function IimbMockReport({ row, notFound }) {
  const [state, setState] = useState(row && !row.report ? "making" : "ready");
  const [err, setErr] = useState("");
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!row || row.report) return;
    if ((row.answers || 0) < MIN_ANSWERS_FOR_REPORT) { setState("short"); return; }
    // Keep trying for a few minutes: when Google's servers are busy the report can take more than one attempt
    let cancelled = false, tries = 0;
    const attempt = async () => {
      if (cancelled) return;
      tries++;
      try {
        const r = await fetch("/api/iimb-mock/report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ uid: row.uid }) });
        const j = await r.json().catch(() => ({}));
        if (r.ok) { window.location.reload(); return; }
        if (r.status !== 502 && r.status !== 504) { setErr(j.error || "Could not build the report."); setState("error"); return; }
      } catch {}
      if (tries >= 6) { setErr("Our AI servers are very busy right now. Your answers are saved: open this page again in a few minutes and the report will be ready."); setState("error"); return; }
      setTries(tries);
      setTimeout(attempt, 15000);
    };
    attempt();
    return () => { cancelled = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (notFound || !row) {
    return (
      <AppShell activePage="/iimb-ug-mock-interview" pageTitle="IIMB UG Mock Report">
        <NextSeo title="Report not found | IIMB UG Mock Interview" noindex nofollow />
        <div className={s.page}><div className={s.wrap}><div className={s.card} style={{ marginTop: 30 }}>
          <p className={s.cardTitle}>This report was not found</p>
          <p className={s.cardSub}>The link may be incomplete. You can take a new mock interview.</p>
          <Link href="/iimb-ug-mock-interview" className={s.ctaMain} style={{ display: "inline-block", textDecoration: "none" }}>Take the IIMB UG mock interview →</Link>
        </div></div></div>
      </AppShell>
    );
  }

  const r = row.report;
  const f = firstName(row.name);
  const deg = r ? Math.round((r.overall / 100) * 360) : 0;
  const waMentor = `https://wa.me/918299470392?text=${encodeURIComponent(`Hi, I took the IIMB UG AI mock interview${r ? ` and scored ${r.overall}/100` : ""}. I want a 1-on-1 mock interview with a mentor. My report: https://register.ipmcareer.com/iimb-mock-report/${row.uid}`)}`;
  const waShare = `https://wa.me/?text=${encodeURIComponent(`I just faced a 2-professor AI panel for the IIM Bangalore UG interview${r ? ` and scored ${r.overall}/100` : ""}. Free, takes 15 minutes. Try it: ${PAGE_URL}?src=wa-report`)}`;

  return (
    <AppShell activePage="/iimb-ug-mock-interview" pageTitle="IIMB UG Mock Report">
      <NextSeo title={`${f ? `${f}'s ` : ""}IIMB UG Mock Interview Report | IPM Careers`} noindex nofollow />
      <div className={s.page}>
        <div className={s.wrap}>
          <section className={s.hero} style={{ paddingBottom: 6 }}>
            <span className={s.eyebrow}><span className={s.dot}></span>IIMB UG mock interview report</span>
            <h1 className={s.h1} style={{ fontSize: "clamp(1.6rem,3.6vw,2.3rem)" }}>{f ? `${f}, here` : "Here"} is how your interview went.</h1>
            <p className={s.lead}>Preferred major: {majorLabel(row.major)} · {row.answers} answers · {new Date(row.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}</p>
          </section>

          {state === "making" && <div className={`${s.card} ${s.finishing}`}><div className={s.spinner}></div><p className={s.cardTitle}>Writing your report</p><p className={s.cardSub}>{tries ? `Our AI is busy, trying again (attempt ${tries + 1} of 6). Your answers are saved.` : "About 20 to 60 seconds."}</p></div>}
          {state === "short" && <div className={s.card}><p className={s.cardTitle}>This interview ended early</p><p className={s.cardSub}>Answer at least {MIN_ANSWERS_FOR_REPORT} questions to get a report.</p><Link href="/iimb-ug-mock-interview" className={s.ctaMain} style={{ display: "inline-block", textDecoration: "none" }}>Start a new mock →</Link></div>}
          {state === "error" && <div className={s.card}><p className={s.cardTitle}>Report not ready yet</p><p className={s.err} style={{ marginBottom: 12 }}>{err}</p><button type="button" className={s.btn} style={{ maxWidth: 240 }} onClick={() => window.location.reload()}>Retry</button></div>}

          {r && (
            <>
              <div className={`${s.card} ${s.cardGold}`}>
                <div className={s.scoreWrap}>
                  <div className={s.ring} style={{ background: `conic-gradient(#f9a01b ${deg}deg, rgba(236,232,225,0.08) ${deg}deg)` }}>
                    <div className={s.ringIn}><div><div className={s.ringNum}>{r.overall}</div><div className={s.ringOf}>out of 100</div></div></div>
                  </div>
                  <div style={{ flex: 1, minWidth: 240 }}>
                    {r.verdict && <span className={s.verdict}>{r.verdict}</span>}
                    <p className={s.p} style={{ marginBottom: 0 }}>{r.summary}</p>
                  </div>
                </div>
                <div className={s.dims}>
                  {DIMS.map(([k, label]) => (
                    <div key={k}>
                      <div className={s.dimRow}><span>{label}</span><b>{r.dimensions?.[k] ?? 0}/10</b></div>
                      <div className={s.dimBar}><div className={s.dimFill} style={{ width: `${(r.dimensions?.[k] || 0) * 10}%` }} /></div>
                    </div>
                  ))}
                </div>
              </div>

              <div className={s.two}>
                <div className={s.card}><p className={s.cardTitle}>What worked</p><ul className={`${s.list} ${s.good}`}>{r.strengths.map((x) => <li key={x}>{x}</li>)}</ul></div>
                <div className={s.card}><p className={s.cardTitle}>Fix these first</p><ul className={`${s.list} ${s.fix}`}>{r.fixes.map((x) => <li key={x}>{x}</li>)}</ul></div>
              </div>

              <div className={`${s.card} ${s.cardGold}`} style={{ marginTop: 14 }}>
                <p className={s.cardTitle}>Practise with a real IIM panel</p>
                <p className={s.cardSub} style={{ marginBottom: 0 }}>AI gets you comfortable. A live mock with our mentors (IIM alumni) gets you ready: they push back the way the real panel does and fix your form answers line by line.</p>
                <div className={s.cta}>
                  <a className={s.ctaMain} href={BATCH_URL} target="_blank" rel="noopener">Join the ₹99 IIMB UG Interview Prep Batch ↗</a>
                  <a className={s.ctaAlt} href={waMentor} target="_blank" rel="noopener">Book a 1-on-1 mock on WhatsApp ↗</a>
                </div>
              </div>

              <section className={s.section}>
                <h2 className={s.h2}>Answer by answer</h2>
                {r.answers.map((a, i) => (
                  <div key={i} className={`${s.card} ${s.ans}`}>
                    <div className={s.ansHead}>
                      <span className={s.qWho} style={{ marginBottom: 0 }}>Q{i + 1} · {PANEL[a.speaker]?.title || "Panel"} <span className={s.qPhase}>· {PHASE_LABEL[a.phase] || ""}</span></span>
                      <span className={s.ansScore}>{a.score}/10</span>
                    </div>
                    <p className={s.ansQ}>{a.q}</p>
                    <p className={s.ansA}>{a.a}</p>
                    {a.went_well && <p className={s.ansLine}><b>Worked:</b> {a.went_well}</p>}
                    {a.improve && <p className={s.ansLine}><b>Improve:</b> {a.improve}</p>}
                    {a.better_answer && <div className={s.better}><b style={{ color: "#f9a01b" }}>A stronger answer could sound like:</b><br />{a.better_answer}</div>}
                  </div>
                ))}
              </section>

              <div className={s.cta} style={{ marginTop: 20 }}>
                <Link href="/iimb-ug-mock-interview" className={s.ctaMain}>Take another mock →</Link>
                <a className={s.ctaAlt} href={waShare} target="_blank" rel="noopener">Share the mock with friends ↗</a>
              </div>
              <p className={s.fine} style={{ marginTop: 12 }}>AI feedback is a practice aid, not a prediction of your IIMB result. Anyone with this report link can view it.</p>
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}

export async function getServerSideProps({ params, res }) {
  const uid = String(params.uid || "");
  if (!/^[0-9a-f-]{36}$/i.test(uid)) return { props: { notFound: true, row: null } };
  try {
    const { catDb } = await import("../../lib/catServer");
    const { data } = await catDb().from("iimb_mock_sessions").select("uid, name, major, report, turns, created_at").eq("uid", uid).single();
    if (!data) return { props: { notFound: true, row: null } };
    res.setHeader("Cache-Control", "private, no-store");
    const answers = (data.turns || []).filter((t) => t.role === "student").length;
    return { props: { row: { uid: data.uid, name: data.name || "", major: data.major || "both", report: data.report || null, answers, created_at: data.created_at } } };
  } catch {
    return { props: { notFound: true, row: null } };
  }
}
