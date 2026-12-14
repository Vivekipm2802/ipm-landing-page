// IIM Bangalore UG mock interview: panel, interview plan and the 2026 question bank.
// Safe on server and client (no secrets). Used by pages/api/iimb-mock/* and pages/iimb-ug-mock-interview.js
//
// The "reported" questions come from IPM Careers' own IIM-B PI prep group: students posted what the
// real IIMB UG panel asked them (interviews 2 to 9 Feb 2026). Anonymised. See
// IIMB-UG-Interview-Question-Bank.md in the workspace for the full list and notes.

export const TOTAL_QUESTIONS = 8;
export const MIN_ANSWERS_FOR_REPORT = 3;
export const MAX_SESSIONS_PER_DAY = 3;
export const SOP_MAX = 6000;
export const ANSWER_MAX = 4000;

export const PANEL = {
  ds: { key: "ds", title: "Data Science Professor", short: "DS", tag: "Data Science" },
  eco: { key: "eco", title: "Economics Professor", short: "EC", tag: "Economics" },
};

export const MAJORS = [
  { key: "ds", label: "Data Science" },
  { key: "eco", label: "Economics" },
  { key: "both", label: "Not decided / both" },
];
export const majorLabel = (m) => (MAJORS.find((x) => x.key === m) || MAJORS[2]).label;

export const firstName = (n) => {
  const t = String(n || "").trim().split(/\s+/)[0] || "";
  if (!t) return "";
  return t === t.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t;
};

// One entry per panel question. index = number of panel questions already asked.
// lead: which professor speaks. pushback: allowed/encouraged to challenge the previous answer first.
export function planFor(major) {
  const sopLead = major === "eco" ? "eco" : "ds";
  const other = sopLead === "ds" ? "eco" : "ds";
  return [
    { phase: "intro", lead: "eco" },
    { phase: "sop_thread", lead: sopLead },
    { phase: "sop_drill", lead: sopLead, pushback: true },
    { phase: "sop_second", lead: other },
    { phase: "current_affairs", lead: "eco" },
    { phase: "maths_econ", lead: major === "ds" ? "ds" : "eco" },
    { phase: "data_science", lead: "ds", pushback: true },
    { phase: "original", lead: major === "eco" ? "eco" : "ds", pushback: true },
  ];
}

export const PHASE_LABEL = {
  intro: "Introduction",
  sop_thread: "From your form",
  sop_drill: "Follow-up",
  sop_second: "From your form",
  current_affairs: "Current affairs",
  maths_econ: "Maths / Economics",
  data_science: "Data science",
  original: "Thinking on your feet",
};

// First question is fixed: instant, no AI call, same as the real panel.
export function openingLine(name, major) {
  const f = firstName(name);
  const prog = major === "both" ? "the BSc programme" : `${majorLabel(major)} at IIM Bangalore`;
  return `Good morning${f ? `, ${f}` : ""}. Please have a seat. We have read your interview form. To begin, introduce yourself and tell us why you want to study ${prog}.`;
}

export function closingLine(name) {
  const f = firstName(name);
  return `Thank you${f ? `, ${f}` : ""}. That is all from our side. We will share your feedback report now. All the best.`;
}

// ── Clarification requests ("can you repeat the question?") ──
// A real panel simply repeats the question. These are never scored and never count as an answer.
const REPEAT_RE = /\b((can|could|would|will) you (please )?repeat|please repeat|repeat (the|your) question|repeat (that|it|please)|say (that|it) again|come again|once more|one more time|(didn'?t|did not|couldn'?t|could not) (get|catch|hear|understand) (the|your|that|it|you)|not audible|(question|that) (is|was) not clear|rephrase)\b/i;
const SORRY_ONLY = /^\s*(sorry|pardon|pardon me|sorry sir|sorry ma'?am)\s*[?.!]*\s*$/i;
export function isRepeatRequest(text) {
  const t = String(text || "").trim();
  if (!t) return false;
  if (SORRY_ONLY.test(t)) return true;
  return t.split(/\s+/).length <= 14 && REPEAT_RE.test(t);
}
export const MAX_REPEATS_PER_QUESTION = 2;

const wordSet = (x) => new Set(String(x || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2));
function similar(a, b) {
  const A = wordSet(a), B = wordSet(b);
  if (!A.size || !B.size) return false;
  let both = 0; for (const w of A) if (B.has(w)) both++;
  return both / Math.min(A.size, B.size) >= 0.5;
}

// Pairs each real question with the student's real answer. Skips "please repeat" requests and the
// panel's repeated question (flagged repeat:true in standard mode; detected from the text in live mode).
export function pairQA(turns = []) {
  const qa = [];
  let cur = null, skipNextPanel = false;
  for (const t of turns) {
    if (t.role === "panel") {
      if (t.phase === "closing") break;
      // the panel's repeat of the same question (flagged in standard mode, or clearly the same words in live mode)
      if (cur && (t.repeat || (skipNextPanel && similar(t.text, cur.q)))) { skipNextPanel = false; continue; }
      skipNextPanel = false;
      cur = { q: t.text, phase: t.phase, speaker: t.speaker, qAt: t.at, repeats: 0 };
    } else if (t.role === "student") {
      if (!cur) continue;
      if (t.repeat || isRepeatRequest(t.text)) { cur.repeats++; skipNextPanel = true; continue; }
      qa.push({ ...cur, a: t.text, aAt: t.at });
      cur = null; skipNextPanel = false;
    }
  }
  return qa;
}

// Delivery numbers computed from the transcript itself (not by AI), so they are exact.
const FILLERS = /\b(um+|uh+|umm+|hmm+|erm|basically|actually|you know|i mean|kind of|sort of|like i said)\b/gi;
export function deliveryStats(qa = []) {
  const per = qa.map((x) => {
    const words = String(x.a || "").trim().split(/\s+/).filter(Boolean);
    const fillers = (String(x.a || "").match(FILLERS) || []).length;
    // restarts: the same word or the same 2-3 word phrase said twice in a row ("I I", "in which in which")
    let restarts = 0;
    const w = words.map((s) => s.toLowerCase().replace(/[^a-z0-9']/g, ""));
    for (let i = 1; i < w.length; i++) {
      if (w[i] && w[i] === w[i - 1]) { restarts++; continue; }
      for (const n of [2, 3]) {
        if (i + n <= w.length && i - n >= 0 && w.slice(i - n, i).join(" ") === w.slice(i, i + n).join(" ") && w[i]) { restarts++; break; }
      }
    }
    const secs = x.qAt && x.aAt ? Math.max(0, Math.round((new Date(x.aAt) - new Date(x.qAt)) / 1000)) : null;
    const flag = words.length < 25 ? "short" : words.length > 180 ? "long" : "";
    return { words: words.length, secs: secs != null && secs < 1800 ? secs : null, fillers, restarts, repeats: x.repeats || 0, flag };
  });
  const n = per.length || 1;
  const timed = per.filter((p) => p.secs != null);
  return {
    per,
    avg_words: Math.round(per.reduce((s, p) => s + p.words, 0) / n),
    avg_secs: timed.length ? Math.round(timed.reduce((s, p) => s + p.secs, 0) / timed.length) : null,
    fillers: per.reduce((s, p) => s + p.fillers, 0),
    restarts: per.reduce((s, p) => s + p.restarts, 0),
    short: per.filter((p) => p.flag === "short").length,
    long: per.filter((p) => p.flag === "long").length,
    repeats: per.reduce((s, p) => s + p.repeats, 0),
  };
}

// Real questions reported by 2026 candidates (anonymised). Used as style references in the AI prompt
// and shown on the landing page. Keep "reported" strictly to what students said they were asked.
export const REPORTED = {
  intro: [
    "Introduce yourself.",
    "Why do you want to join this course?",
    "Why BSc in Data Science and Economics?",
    "Why should we select you?",
    "You mentioned an MBA as a long-term goal. Is it for the brand value or do you genuinely want to learn?",
    "Will you also write IPMAT? What if you get into IIM Indore too?",
    "What challenges have you faced? What are your weaknesses?",
  ],
  form: [
    "Your Physics marks were lower than your other subjects in both 10th and 12th. Why?",
    "You want to start a business: which industry, which customer segment, and how can past data help it?",
    "Why is Maruti losing ground in the current market? (asked after the student wrote about the automobile industry)",
    "Did you have breakfast? So are you a late-to-bed person? What factors would decide who is more efficient, early or late sleepers?",
    "What would you do if you were a data scientist?",
  ],
  current: [
    "What is in the recent Union Budget for students, and for data science and AI?",
    "How would you distribute India's education budget across primary, secondary and tertiary education?",
    "Questions on the IndiGo news and on Trump and Greenland.",
  ],
  maths_econ: [
    "Explain the graph of e^x.",
    "How do you find the maxima of a continuous function? Write the equation of a parabola.",
    "Integrate the square root of tan x.",
    "What is the relationship between velocity and acceleration?",
    "When did you last use probability in real life?",
    "What is price elasticity of demand?",
  ],
  data_science: [
    "What is the difference between a stochastic and a deterministic process? Give a standalone real-life stochastic process.",
    "It is named after a famous mathematician: name the mathematician and the process.",
    "What is human feedback in AI? Give an example where a human is in the training loop while the model is working.",
    "If there are X beds and Y patients, plot the graph.",
  ],
  original: [
    "Tell us a problem no one has solved using AI, something original, and how you would solve it.",
    "Should a company use dark patterns in its app?",
  ],
};

export const ROUND_FACTS = [
  ["Panel", "2 professors; candidates described one from Data Science and one from Economics"],
  ["Length", "About 20 to 40 minutes"],
  ["Style", "Starts with your introduction and interview form, then drills into one thread"],
  ["Also asked", "Current affairs, a maths or economics concept, a data science concept, a thinking-on-your-feet question"],
  ["2026 dates", "2 to 9 Feb 2026, in person at city centres"],
];
