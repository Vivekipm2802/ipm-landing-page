import { useEffect, useState } from "react";
import Link from "next/link";
import { NextSeo } from "next-seo";
import AppShell from "../../components/AppShell";
import s from "../IimbMock.module.css";
import { PANEL, PHASE_LABEL, MIN_ANSWERS_FOR_REPORT, firstName, majorLabel, pairQA } from "../../lib/iimbMock";

const BATCH_URL = "https://ipmcareer.com/iimb-interview-prep/";
const PAGE_URL = "https://register.ipmcareer.com/iimb-ug-mock-interview";
const DIMS = [["clarity", "Clarity"], ["depth", "Depth of thinking"], ["specificity", "Specific examples"], ["composure", "Handling pushback"], ["form_alignment", "Link to your form"], ["concepts", "Concepts (maths, eco, data)"]];

const mmss = (n) => (n == null ? "" : n >= 60 ? `${Math.floor(n / 60)}m ${String(n % 60).padStart(2, "0")}s` : `${n}s`);
// Next step matched to the weakest area (copy only uses what the batch and 1-on-1 mocks actually offer)
const NEXT_STEP = {
  form_alignment: { title: "Your form is where the panel will dig", body: "The real panel builds most questions from your interview form. In a 1-on-1 mock, our mentors (IIM alumni) go through your form answers line by line and cross-question you on them.", primary: "wa" },
  specificity: { title: "Your answers need your own specific examples", body: "Generic lines cost you the most marks. In a 1-on-1 mock, our mentors (IIM alumni) go through your form answers line by line until every claim has a real example behind it.", primary: "wa" },
  composure: { title: "Pushback is where you lost marks", body: "The real panel pushes back on purpose. Practise live with our mentors (IIM alumni), who push back the way the real panel does, until it stops rattling you.", primary: "batch" },
  concepts: { title: "Concept questions cost you the most marks", body: "Practise explaining Class 11-12 maths, economics and data ideas out loud in live mocks with our mentors (IIM alumni), with follow-ups the way the real panel asks them.", primary: "batch" },
  depth: { title: "Your ideas need one more level of depth", body: "The panel keeps asking why. Live mocks with our mentors (IIM alumni) train you to go one level deeper without rambling.", primary: "batch" },
  clarity: { title: "Your answers need a clearer structure", body: "Live mocks with our mentors (IIM alumni) help you answer in a clear point, reason, example order, the way the panel likes.", primary: "batch" },
};
const DIM_LABEL = Object.fromEntries(DIMS);

export default function IimbMockReport({ row, notFound }) {
  const [state, setState] = useState(row && !row.report ? "making" : "ready");
  const [err, setErr] = useState("");
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!row || row.report) return;
    if ((row.answers || 0) < MIN_ANSWERS_FOR_REPORT) { setState("short"); return; }
    // Keep trying for a few minutes: when Google's servers are busy the report can take more than one attempt
    let cancelled = false, tries = 0, waits = 0;
    const attempt = async () => {
      if (cancelled) return;
      try {
        const r = await fetch("/api/iimb-mock/report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ uid: row.uid }) });
        const j = await r.json().catch(() => ({}));
        if (r.status === 202 || j.pending) { // the report is already being written: check again shortly
          if (++waits > 40) { setErr("Your report is taking longer than usual. Your answers are saved: open this page again in a few minutes."); setState("error"); return; }
          setTimeout(attempt, 8000); return;
        }
        if (r.ok) { window.location.reload(); return; }
        if (r.status !== 502 && r.status !== 504) { setErr(j.error || "Could not build the report."); setState("error"); return; }
      } catch {}
      tries++;
      if (tries >= 4) { setErr("Our AI servers are very busy right now. Your answers are saved: open this page again in a few minutes and the report will be ready."); setState("error"); return; }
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

          {state === "making" && <div className={`${s.card} ${s.finishing}`}><div className={s.spinner}></div><p className={s.cardTitle}>Writing your report</p><p className={s.cardSub}>{tries ? `Our AI is busy, trying again (attempt ${tries + 1} of 4). Your answers are saved.` : "A senior-coach AI is reading every answer. This takes about 1 to 2 minutes, please keep this page open."}</p></div>}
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
                      <div className={s.dimRow}><span>{label}</span><b>{r.dimensions?.[k] ?? 0}/10{row.prev && row.prev.dimensions?.[k] != null && (r.dimensions?.[k] ?? 0) !== row.prev.dimensions[k] ? <span className={(r.dimensions?.[k] ?? 0) > row.prev.dimensions[k] ? s.up : s.down}> {(r.dimensions?.[k] ?? 0) > row.prev.dimensions[k] ? "▲" : "▼"}{Math.abs((r.dimensions?.[k] ?? 0) - row.prev.dimensions[k])}</span> : null}</b></div>
                      <div className={s.dimBar}><div className={s.dimFill} style={{ width: `${(r.dimensions?.[k] || 0) * 10}%` }} /></div>
                    </div>
                  ))}
                </div>
                <p className={s.disclaimer}>This score is an AI practice estimate based only on your answers in this mock. It is not IIM Bangalore's evaluation and does not predict your result.{r.model && String(r.model).startsWith("claude") ? " Reviewed by Claude Opus." : ""}</p>
              </div>

              {row.prev && (
                <div className={s.card} style={{ marginTop: 14 }}>
                  <p className={s.cardTitle}>Your progress</p>
                  <p className={s.cardSub} style={{ marginBottom: 0 }}>
                    Mock {row.attempt} of {row.attempt}. Last time ({row.prev.date}) you scored <b>{row.prev.overall}</b>, now <b>{r.overall}</b>
                    {r.overall !== row.prev.overall && <span className={r.overall > row.prev.overall ? s.up : s.down}> ({r.overall > row.prev.overall ? "+" : ""}{r.overall - row.prev.overall})</span>}.
                    {(() => {
                      const ch = DIMS.map(([k, l]) => [l, (r.dimensions?.[k] ?? 0) - (row.prev.dimensions?.[k] ?? 0)]).filter(([, d]) => d !== 0).sort((a, b) => b[1] - a[1]);
                      if (!ch.length) return " Your area scores did not change.";
                      const best = ch[0], worst = ch[ch.length - 1];
                      return ` Biggest gain: ${best[1] > 0 ? `${best[0]} (+${best[1]})` : "none"}.${worst[1] < 0 ? ` Watch: ${worst[0]} (${worst[1]}).` : ""}`;
                    })()}
                  </p>
                </div>
              )}

              <div className={s.two}>
                <div className={s.card}><p className={s.cardTitle}>What worked</p><ul className={`${s.list} ${s.good}`}>{r.strengths.map((x) => <li key={x}>{x}</li>)}</ul></div>
                <div className={s.card}><p className={s.cardTitle}>Fix these first</p><ul className={`${s.list} ${s.fix}`}>{r.fixes.map((x) => <li key={x}>{x}</li>)}</ul></div>
              </div>

              {r.delivery && (
                <div className={s.card} style={{ marginTop: 14 }}>
                  <p className={s.cardTitle}>How you spoke</p>
                  <div className={s.stats}>
                    <div><b>{r.delivery.avg_words}</b><span>words per answer</span></div>
                    {r.delivery.avg_secs != null && <div><b>{mmss(r.delivery.avg_secs)}</b><span>per question</span></div>}
                    <div><b>{r.delivery.fillers}</b><span>filler words</span></div>
                    <div><b>{r.delivery.restarts}</b><span>restarts</span></div>
                    <div><b>{r.delivery.short}</b><span>very short answers</span></div>
                  </div>
                  {r.delivery_feedback && <p className={s.cardSub} style={{ margin: "12px 0 0" }}>{r.delivery_feedback}</p>}
                  <p className={s.fine} style={{ marginTop: 8 }}>Counted from your transcript. Aim for 60 to 150 words per answer. "Per question" runs from when the question was asked to when you finished answering. Speech-to-text can mishear words, so small errors in your transcript are not counted against you.</p>
                </div>
              )}

              {(() => {
                const weakest = DIMS.map(([k]) => k).reduce((a, k) => ((r.dimensions?.[k] ?? 10) < (r.dimensions?.[a] ?? 10) ? k : a), "form_alignment");
                const plan = NEXT_STEP[weakest] || NEXT_STEP.clarity;
                const batch = <a key="b" className={plan.primary === "batch" ? s.ctaMain : s.ctaAlt} href={BATCH_URL} target="_blank" rel="noopener">Join the ₹99 IIMB UG Interview Prep Batch ↗</a>;
                const wa = <a key="w" className={plan.primary === "wa" ? s.ctaMain : s.ctaAlt} href={waMentor} target="_blank" rel="noopener">Book a 1-on-1 mock on WhatsApp ↗</a>;
                return (
                  <div className={`${s.card} ${s.cardGold}`} style={{ marginTop: 14 }}>
                    <span className={s.qPhase}>Your weakest area: {DIM_LABEL[weakest]} ({r.dimensions?.[weakest] ?? 0}/10)</span>
                    <p className={s.cardTitle} style={{ marginTop: 6 }}>{plan.title}</p>
                    <p className={s.cardSub} style={{ marginBottom: 0 }}>{plan.body}</p>
                    <div className={s.cta}>{plan.primary === "wa" ? [wa, batch] : [batch, wa]}</div>
                  </div>
                );
              })()}

              {r.form_review && (
                <div className={s.card} style={{ marginTop: 14 }}>
                  <p className={s.cardTitle}>Your interview form: what the panel will ask about</p>
                  {r.form_review.summary && <p className={s.cardSub}>{r.form_review.summary}</p>}
                  {(r.form_review.risky_lines || []).map((x, i) => (
                    <div key={i} className={s.formLine}>
                      <p className={s.formQuote}>“{x.quote}”</p>
                      <p className={s.ansLine}><b>They may probe:</b> {x.why}</p>
                      <p className={s.ansLine}><b>Prepare:</b> {x.prepare}</p>
                    </div>
                  ))}
                  {(r.form_review.strengthen || []).length > 0 && (<><p className={s.ansLine} style={{ marginTop: 10 }}><b>Make your form answers sharper:</b></p><ul className={`${s.list} ${s.fix}`}>{r.form_review.strengthen.map((x) => <li key={x}>{x}</li>)}</ul></>)}
                </div>
              )}

              {(r.practice_questions || []).length > 0 && (
                <div className={s.card} style={{ marginTop: 14 }}>
                  <p className={s.cardTitle}>Practise these 5 questions next</p>
                  <p className={s.cardSub}>Picked for you from your form and your weakest answers. Say each answer out loud in under 2 minutes, then take another mock.</p>
                  <ol className={s.practice}>{r.practice_questions.map((x, i) => <li key={i}><b>{x.q}</b>{x.why && <span>{x.why}</span>}</li>)}</ol>
                </div>
              )}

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
                    {a.delivery && <p className={s.ansMeta}>{a.delivery.words} words{a.delivery.secs != null ? ` · ${mmss(a.delivery.secs)}` : ""}{a.delivery.fillers ? ` · ${a.delivery.fillers} filler words` : ""}{a.delivery.restarts ? ` · ${a.delivery.restarts} restarts` : ""}{a.delivery.flag === "short" ? " · too short" : a.delivery.flag === "long" ? " · too long" : ""}{a.delivery.repeats ? ` · asked to repeat the question (that's fine)` : ""}</p>}
                    {a.went_well && <p className={s.ansLine}><b>Worked:</b> {a.went_well}</p>}
                    {a.improve && <p className={s.ansLine}><b>Improve:</b> {a.improve}</p>}
                    {a.better_answer && <div className={s.better}><b style={{ color: "#f9a01b" }}>A stronger answer could sound like:</b><br />{a.better_answer}{/\[[^\]]+\]/.test(a.better_answer) && <span className={s.fine} style={{ display: "block", marginTop: 6 }}>Fill the [brackets] with your own real details. Never claim something you did not do.</span>}</div>}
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
    const db = catDb();
    const { data } = await db.from("iimb_mock_sessions").select("uid, name, phone, major, report, turns, created_at").eq("uid", uid).single();
    if (!data) return { props: { notFound: true, row: null } };
    res.setHeader("Cache-Control", "private, no-store");
    const answers = pairQA(data.turns || []).length;
    // Progress: this student's earlier finished mocks (matched by WhatsApp number, never sent to the browser)
    let prev = null, attempt = 1;
    if (data.phone && data.report) {
      const { data: older } = await db.from("iimb_mock_sessions").select("overall_score, report, created_at")
        .eq("phone", data.phone).not("report", "is", null).lt("created_at", data.created_at).order("created_at", { ascending: false }).limit(20);
      if (older && older.length) {
        attempt = older.length + 1;
        const p = older[0];
        prev = { overall: p.report?.overall ?? Number(p.overall_score) ?? 0, dimensions: p.report?.dimensions || {}, date: new Date(p.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }) };
      }
    }
    return { props: { row: { uid: data.uid, name: data.name || "", major: data.major || "both", report: data.report || null, answers, created_at: data.created_at, prev, attempt } } };
  } catch {
    return { props: { notFound: true, row: null } };
  }
}
