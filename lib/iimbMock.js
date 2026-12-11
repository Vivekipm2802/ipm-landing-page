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
    { phase: "current_affairs", lead: "eco", search: true },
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
