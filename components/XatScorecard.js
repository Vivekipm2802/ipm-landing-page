// XAT scorecard + detailed report. Used on /xat-score-calculator (right after scoring) and /xat-report/[uid].
import { useEffect, useState } from "react";
import Link from "next/link";
import s from "./IimbScorecard.module.css";
import k from "./CatScorecard.module.css";
import OpenMbaForms from "./OpenMbaForms";
import { SECTIONS, buildXatInsights } from "../lib/xatScoring";

const SITE = "https://register.ipmcareer.com";
const WHATSAPP_HELP = "https://wa.me/918299470392?text=" + encodeURIComponent("XAT - I just checked my XAT score. Please guide me on next steps (WAT-PI and MBA forms).");
const fmt = (x) => (x == null || isNaN(x) ? "–" : Number.isInteger(Number(x)) ? String(Number(x)) : Number(x).toFixed(2).replace(/0$/, ""));

function Ring({ value, max, size = 168, stroke = 14 }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value / max));
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className={s.ring} aria-hidden="true">
      <defs><linearGradient id="xatRing" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#ffe9c4" /><stop offset="45%" stopColor="#ffbe5c" /><stop offset="100%" stopColor="#f9a01b" /></linearGradient></defs>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(236,232,225,0.08)" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#xatRing)" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${c * pct} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} className={s.ringArc} />
    </svg>
  );
}

async function makeStoryCard({ name, result, rank, count, year }) {
  const W = 1080, H = 1350, cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const x = cv.getContext("2d");
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#0b0b0c"); g.addColorStop(0.55, "#17110a"); g.addColorStop(1, "#3a2408");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const sans = "Inter, 'Helvetica Neue', Arial, sans-serif", serif = "Fraunces, Georgia, serif";
  x.fillStyle = "#f9a01b"; x.font = `700 34px ${sans}`; x.fillText(`XAT ${year || ""} · SCORECARD`, 80, 130);
  x.fillStyle = "#f4f1ea"; x.font = `600 58px ${serif}`;
  const first = String(name || "").split(" ")[0];
  x.fillText(first ? `${first}'s score` : "My score", 80, 250);
  const cx = 540, cy = 520, R = 180, max = result.part1Max || 75;
  x.lineWidth = 32; x.strokeStyle = "rgba(236,232,225,0.10)"; x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.stroke();
  const rg = x.createLinearGradient(cx - R, cy - R, cx + R, cy + R); rg.addColorStop(0, "#ffe9c4"); rg.addColorStop(1, "#f9a01b");
  x.strokeStyle = rg; x.lineCap = "round"; x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.001, Math.min(1, result.total / max))); x.stroke();
  x.textAlign = "center"; x.fillStyle = "#f9a01b"; x.font = `700 130px ${serif}`; x.fillText(fmt(result.total), cx, cy + 38);
  x.fillStyle = "#9a958c"; x.font = `500 34px ${sans}`; x.fillText(`Part 1 · out of ${max}`, cx, cy + 96);
  x.textAlign = "left";
  SECTIONS.forEach((sec, i) => {
    const y = 870 + i * 100, d = result.sections[sec.key];
    x.fillStyle = "#cfc9bf"; x.font = `700 32px ${sans}`; x.fillText(sec.short, 80, y);
    x.textAlign = "right"; x.fillStyle = "#f4f1ea"; x.font = `700 34px ${sans}`; x.fillText(`${fmt(d.score)}/${d.max}`, 1000, y); x.textAlign = "left";
    x.fillStyle = "rgba(236,232,225,0.10)"; x.fillRect(80, y + 18, 920, 18);
    x.fillStyle = "#f9a01b"; x.fillRect(80, y + 18, Math.max(2, Math.max(0, d.score / d.max) * 920), 18);
  });
  x.fillStyle = "#ffbe5c"; x.font = `700 32px ${sans}`;
  x.fillText([`GK ${fmt(result.gk?.score)}/${result.gk?.max || 20}`, `${result.correct} correct`, count >= 50 && rank ? `#${rank} of ${count}` : `${result.wrong} wrong`].join("   ·   "), 80, 1210);
  x.fillStyle = "#9a958c"; x.font = `500 24px ${sans}`; x.fillText("register.ipmcareer.com/xat-score-calculator", 80, 1280);
  return new Promise((res) => cv.toBlob((b) => res(b), "image/png"));
}

export default function XatScorecard({ name: rawName, examYear, result, uid, rank, count, warnings, onReset, isReportPage = false }) {
  const name = rawName && rawName === String(rawName).toUpperCase() ? String(rawName).toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()) : rawName;
  const [msg, setMsg] = useState("");
  const [openQ, setOpenQ] = useState(null);
  const [cardFile, setCardFile] = useState(null);
  const answers = result.answers || [];
  const secs = SECTIONS.map((x) => ({ ...x, ...result.sections[x.key] }));
  const max = result.part1Max || 75;
  const gk = result.gk || { score: 0, max: 20, correct: 0, wrong: 0, unattempted: 0 };
  const insights = buildXatInsights(result);
  const reportUrl = uid ? `${SITE}/xat-report/${uid}` : `${SITE}/xat-score-calculator`;
  const flash = (m) => { setMsg(m); setTimeout(() => setMsg(""), 2600); };
  const shareText = `I scored ${fmt(result.total)}/${max} in XAT ${examYear || ""} Part 1 (VA&LR ${fmt(secs[0].score)}, DM ${fmt(secs[1].score)}, QA&DI ${fmt(secs[2].score)}). Check yours free: ${reportUrl}`;

  useEffect(() => {
    let off = false;
    makeStoryCard({ name, result, rank, count, year: examYear }).then((b) => { if (!off && b) setCardFile(new File([b], "xat-scorecard.png", { type: "image/png" })); }).catch(() => {});
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result.total, uid, rank, count]);

  const isPhone = () => typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const canShareFile = () => Boolean(cardFile && navigator.canShare && navigator.canShare({ files: [cardFile] }));
  const waUrl = () => `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const download = () => {
    if (!cardFile) return false;
    const a = document.createElement("a"); a.href = URL.createObjectURL(cardFile); a.download = "xat-scorecard.png"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return true;
  };
  const shareWhatsApp = () => {
    if (isPhone() && canShareFile()) { navigator.share({ files: [cardFile], text: shareText }).catch((e) => { if (e?.name !== "AbortError") window.location.href = waUrl(); }); return; }
    if (isPhone()) { window.location.href = waUrl(); return; }
    window.open(waUrl(), "_blank", "noopener");
    if (download()) flash("Image downloaded: attach it in the WhatsApp chat");
  };
  const copy = async () => { try { await navigator.clipboard.writeText(reportUrl); flash("Link copied"); } catch { flash("Long-press the link to copy"); } };
  const tileCls = (r) => (r === "C" || r === "B" ? s.qC : r === "W" ? s.qW : s.qU);
  const ALL = [...SECTIONS, { key: "GK", short: "GK" }];

  return (
    <div className={s.wrap}>
      <section className={s.hero}>
        <div className={s.heroTop}>
          <span className={s.kicker}><span className={s.dot} /> XAT {examYear || ""} Scorecard</span>
          {name && <span className={s.namePill}>{name}</span>}
        </div>
        <div className={s.heroBody}>
          <div className={s.ringWrap}>
            <Ring value={Math.max(0, result.total)} max={max} />
            <div className={s.ringText}><div className={s.total}>{fmt(result.total)}</div><div className={s.outOf}>/ {max}</div></div>
          </div>
          <div className={s.secBars}>
            {secs.map((x) => (
              <div key={x.key} className={s.secRow}>
                <div className={s.secHead}><span>{x.short}</span><b>{fmt(x.score)}<i>/{x.max}</i></b></div>
                <div className={s.track}><div className={`${s.fill} ${x.score > 0 ? "" : s.fillBad}`} style={{ width: `${Math.max(2, Math.max(0, x.score / x.max) * 100)}%` }} /></div>
              </div>
            ))}
            <div className={k.counts}>
              {result.correct} correct · {result.wrong} wrong · {result.skippedPart1} skipped{result.pendingKey > 0 ? ` · ${result.pendingKey} awaiting key` : ""}
            </div>
          </div>
        </div>
        <div className={k.pctLine}>
          <div>Part 1 score {fmt(result.raw)} − skip penalty {fmt(result.penalty)} = <b>{fmt(result.total)}</b> · GK (Part 2) <b>{fmt(gk.score)}/{gk.max}</b></div>
          {rank && count >= 50 ? <span className={k.rank}>#{rank} of {count.toLocaleString("en-IN")}</span> : null}
        </div>
      </section>

      {(warnings || []).length > 0 && <div className={s.warn}>{warnings.join(" ")}</div>}

      <div className={k.actions}>
        <button type="button" className={s.btnGold} onClick={shareWhatsApp}>Share on WhatsApp</button>
        {uid && <button type="button" className={s.btn} onClick={copy}>Copy report link</button>}
        {onReset ? <button type="button" className={s.btn} onClick={onReset}>Check another sheet</button> : <Link className={s.btn} href="/xat-score-calculator">Check your own score</Link>}
      </div>
      {msg && <div className={s.toast} role="status">{msg}</div>}

      {insights.length > 0 && (
        <div className={k.takeaways}>
          {insights.slice(0, 4).map((t, i) => (
            <div key={i} className={`${k.take} ${t.tone === "good" ? k.takeGood : k.takeWarn}`}><span>{t.text}</span></div>
          ))}
        </div>
      )}

      <div className={k.next}>
        <div>
          <div className={k.nextTitle}>Where does {fmt(result.total)} stand?</div>
          <span className={k.small}>Press estimates for XAT 2026 put 99 percentile at about 35 to 36 marks and 90 percentile at about 25 to 26. XAT 2027 allows 12 free skips instead of 8, so scores may run slightly higher.</span>
          <div><a className={k.nextLink} href={WHATSAPP_HELP} target="_blank" rel="noopener noreferrer">Talk to a mentor about XLRI and WAT-PI on WhatsApp</a></div>
        </div>
      </div>

      <OpenMbaForms src={isReportPage ? "xat-report" : "xat-scorecard"} />

      <details className={k.full}>
        <summary className={k.fullSum}>See full analysis <span className={k.chev}>▾</span></summary>
        <div className={k.fullBody}>
          <h3 className={k.h3}>Section by section</h3>
          <div className={k.secTable}>
            <div className={k.secTh}><span>Section</span><span>Score</span><span>Correct</span><span>Wrong</span><span>Skipped</span><span>Accuracy</span></div>
            {secs.map((x) => (
              <div key={x.key} className={k.secTr}><span>{x.short}</span><b>{fmt(x.score)}/{x.max}</b><span>{x.correct}</span><span>{x.wrong}</span><span>{x.unattempted}</span><span>{x.accuracy}%</span></div>
            ))}
            <div className={k.secTr}><span>GK (Part 2)</span><b>{fmt(gk.score)}/{gk.max}</b><span>{gk.correct}</span><span>{gk.wrong}</span><span>{gk.unattempted}</span><span>no negative</span></div>
          </div>
          <p className={k.small}>Skip penalty: {result.skippedPart1} Part 1 questions unanswered, {result.freeSkips} free, so {Math.max(0, result.skippedPart1 - result.freeSkips)} × 0.10 = {fmt(result.penalty)} marks.</p>

          {answers.length > 0 && (
            <>
              <h3 className={k.h3}>Question-wise map</h3>
              <div className={s.card}>
                {ALL.map((sec) => {
                  const list = answers.filter((a) => a.s === sec.key);
                  if (!list.length) return null;
                  return (
                    <div key={sec.key} className={s.qBlock}>
                      <div className={s.qLabel}>{sec.short}</div>
                      <div className={s.qGrid}>
                        {list.map((a) => (
                          <button type="button" key={a.n} onClick={() => setOpenQ(openQ === a.n ? null : a.n)} className={`${s.q} ${tileCls(a.r)} ${openQ === a.n ? s.qOpen : ""}`} aria-label={`Question ${a.n}`}>{a.n}</button>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {openQ != null && (() => { const a = answers.find((x) => x.n === openQ); if (!a) return null; return <div className={s.qDetail}>Q{a.n} · your answer <b>{a.c || "–"}</b> · key <b>{a.r === "N" ? "awaited" : a.k || "–"}</b> · {a.m > 0 ? `+${a.m}` : a.m}</div>; })()}
                <div className={s.legend}><span><i style={{ background: "#4ade80" }} />Correct +1</span><span><i style={{ background: "#f87171" }} />Wrong −0.25 (GK 0)</span><span><i style={{ background: "rgba(236,232,225,0.25)" }} />Skipped / key awaited</span></div>
              </div>
            </>
          )}
        </div>
      </details>

      <p className={s.note}>XAT 2027 marking: +1 correct, −0.25 wrong, −0.10 for each Part 1 question left unanswered after the first 12. GK has no negative marking and is not used for the XAT percentile.</p>
    </div>
  );
}
