// ═══════════════════════════════════════════════════════════════════
// XAT 2027: exam pattern + scoring (pure functions, safe on server and client)
// Used by: pages/api/xat-score.js, pages/xat-score-calculator.js, pages/xat-report/[uid].js
//
// Official XAT 2027 overview (xatonline.in/assets/pdf/xat-2027-overview.pdf):
//   Part 1 (170 min): Verbal Ability & Logical Reasoning (~26), Decision Making (~21),
//                     Quantitative Aptitude & Data Interpretation (~28)
//   Part 2 (10 min):  General Knowledge (~20)
//   Part 1 marking: +1 correct, -0.25 wrong, and -0.10 for every unattempted question
//                   after the first 12 (it was 8 up to XAT 2026)
//   Part 2 (GK):    +1 correct, no negative marking. GK is not used for the XAT percentile.
// ═══════════════════════════════════════════════════════════════════

export const EXAM_YEAR = 2027;
export const MARK_CORRECT = 1;
export const MARK_WRONG = -0.25;
export const MARK_SKIP_PENALTY = 0.1;

// Questions you may leave unanswered in Part 1 before the 0.10 penalty starts
export function freeSkips(year = EXAM_YEAR) {
  return Number(year) >= 2027 ? 12 : 8;
}

export const SECTIONS = [
  { key: "VALR", name: "Verbal Ability & Logical Reasoning", short: "VA & LR", questions: 26, icon: "📖" },
  { key: "DM", name: "Decision Making", short: "DM", questions: 21, icon: "🧭" },
  { key: "QADI", name: "Quantitative Aptitude & Data Interpretation", short: "QA & DI", questions: 28, icon: "🔢" },
];
export const GK = { key: "GK", name: "General Knowledge", short: "GK", questions: 20, icon: "🌐" };
export const PART1_QUESTIONS = 75;
export const TOTAL_QUESTIONS = 95;

export function sectionFromLabel(label) {
  const t = String(label || "").toLowerCase();
  if (!t) return null;
  if (t.includes("general knowledge") || /\bgk\b/.test(t)) return "GK";
  if (t.includes("decision")) return "DM";
  if (t.includes("quant") || t.includes("data interpretation")) return "QADI";
  if (t.includes("verbal") || t.includes("logical")) return "VALR";
  return null;
}

// Order on the XAT 2026 sheet: QA & DI 1-28, DM 29-49, VA & LR 50-75, GK 76-95
export function sectionByIndex(i) {
  if (i < 28) return "QADI";
  if (i < 49) return "DM";
  if (i < 75) return "VALR";
  return "GK";
}

const norm = (v) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().toUpperCase();
const LETTERS = ["A", "B", "C", "D", "E"];
const round2 = (x) => Math.round(x * 100) / 100;

// Chosen letter vs key. The key can be a letter ("C") or the official Option ID.
export function xatMatches(chosen, optionIds, key) {
  const c = norm(chosen);
  const k = norm(key);
  if (!c || !k) return false;
  if (c === k) return true;
  const idx = LETTERS.indexOf(c);
  return Array.isArray(optionIds) && idx >= 0 && optionIds[idx] != null && norm(optionIds[idx]) === k;
}

/**
 * answers: [{ n, s: "VALR"|"DM"|"QADI"|"GK", q: questionId, c: chosen letter, o: [optionIds], k: key from sheet }]
 * dbKeys:  { [questionId]: { answer, is_dropped } }
 * Returns {
 *   total (Part 1 score after skip penalty), raw (before penalty), penalty, freeSkips, skippedPart1,
 *   gk: { score, correct, wrong, unattempted, total, pending },
 *   sections, correct, wrong, unattempted, pendingKey, keySource, part1Max, answers (with r + m)
 * }
 *   r: "C" correct | "W" wrong | "U" unattempted | "N" attempted, key not out yet | "B" question dropped
 */
export function scoreXat(answers, dbKeys = {}, year = EXAM_YEAR) {
  const mk = () => ({ score: 0, correct: 0, wrong: 0, unattempted: 0, pending: 0, bonus: 0, total: 0 });
  const sections = {};
  SECTIONS.forEach((s) => { sections[s.key] = mk(); });
  const gk = mk();

  let usedSheet = 0, usedDb = 0;
  const scored = (answers || []).map((a) => {
    const isGk = a.s === "GK";
    const sec = isGk ? gk : sections[a.s];
    const dk = a.q ? dbKeys[a.q] : null;
    const response = norm(a.c);
    const sheetKey = norm(a.ks != null ? a.ks : a.k);
    let key = sheetKey;
    if (key) usedSheet += 1;
    else if (dk && (dk.answer || dk.is_dropped)) { key = norm(dk.answer); usedDb += 1; }

    let r = "U", m = 0;
    if (dk && dk.is_dropped) { r = "B"; m = MARK_CORRECT; }
    else if (!response) { r = "U"; }
    else if (!key) { r = "N"; }
    else if (xatMatches(response, a.o, key)) { r = "C"; m = MARK_CORRECT; }
    else { r = "W"; m = isGk ? 0 : MARK_WRONG; }

    if (sec) {
      sec.total += 1;
      sec.score += m;
      if (r === "C") sec.correct += 1;
      else if (r === "W") sec.wrong += 1;
      else if (r === "N") sec.pending += 1;
      else if (r === "B") sec.bonus += 1;
      else sec.unattempted += 1;
    }
    return { ...a, ks: sheetKey, k: key || "", r, m };
  });

  let raw = 0, correct = 0, wrong = 0, unattempted = 0, pendingKey = 0, part1Max = 0;
  SECTIONS.forEach((s) => {
    const sec = sections[s.key];
    sec.score = round2(sec.score);
    sec.max = sec.total || s.questions;
    sec.attempted = sec.correct + sec.wrong + sec.pending;
    const judged = sec.correct + sec.wrong;
    sec.accuracy = judged > 0 ? Math.round((sec.correct / judged) * 100) : 0;
    raw += sec.score; correct += sec.correct; wrong += sec.wrong;
    unattempted += sec.unattempted; pendingKey += sec.pending; part1Max += sec.max;
  });
  gk.score = round2(gk.score);
  gk.max = gk.total || GK.questions;
  gk.attempted = gk.correct + gk.wrong + gk.pending;

  const free = freeSkips(year);
  const penalty = round2(Math.max(0, unattempted - free) * MARK_SKIP_PENALTY);
  const total = round2(raw - penalty);
  const keySource = usedSheet && usedDb ? "mixed" : usedSheet ? "sheet" : usedDb ? "db" : "pending";
  return {
    total, raw: round2(raw), penalty, freeSkips: free, skippedPart1: unattempted,
    gk, sections, correct, wrong, unattempted, pendingKey, keySource, part1Max, answers: scored,
  };
}

// Quick estimate from counts (manual mode on the calculator page)
export function estimateXat({ correct = 0, wrong = 0, total = PART1_QUESTIONS, year = EXAM_YEAR }) {
  const c = Math.max(0, Number(correct) || 0), w = Math.max(0, Number(wrong) || 0);
  const skipped = Math.max(0, total - c - w);
  const free = freeSkips(year);
  const penalty = round2(Math.max(0, skipped - free) * MARK_SKIP_PENALTY);
  const raw = round2(c * MARK_CORRECT + w * MARK_WRONG);
  return { raw, penalty, skipped, free, total: round2(raw - penalty) };
}

// Plain-language takeaways
export function buildXatInsights(result) {
  const out = [];
  if (!result || !result.sections) return out;
  const secs = SECTIONS.map((s) => ({ ...s, ...result.sections[s.key] }));
  if (result.pendingKey > 0) {
    out.push({ tone: "warn", text: `${result.pendingKey} of your attempted questions are waiting for the official answer key. Your report link updates automatically when XLRI releases it.` });
  }
  const judged = secs.filter((s) => s.correct + s.wrong > 0);
  if (judged.length) {
    const best = [...judged].sort((a, b) => b.score / b.max - a.score / a.max)[0];
    const weak = [...judged].sort((a, b) => a.score / a.max - b.score / b.max)[0];
    out.push({ tone: "good", text: `${best.short} is your strongest section: ${best.score}/${best.max} with ${best.accuracy}% accuracy.` });
    if (weak.key !== best.key) out.push({ tone: "warn", text: `${weak.short} needs the most work: ${weak.score}/${weak.max}. XLRI uses sectional percentile cut-offs, so every section counts.` });
  }
  if (result.penalty > 0) {
    out.push({ tone: "warn", text: `You left ${result.skippedPart1} Part 1 questions unanswered. The first ${result.freeSkips} are free; the other ${result.skippedPart1 - result.freeSkips} cost you ${result.penalty} marks.` });
  } else if (result.skippedPart1 > 0) {
    out.push({ tone: "good", text: `You left ${result.skippedPart1} Part 1 question${result.skippedPart1 === 1 ? "" : "s"} unanswered, within the ${result.freeSkips} free skips, so no skip penalty.` });
  }
  if (result.wrong > 0) out.push({ tone: "info", text: `Wrong answers cost you ${(result.wrong * 0.25).toFixed(2)} marks (${result.wrong} × 0.25).` });
  return out;
}
