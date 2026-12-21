// Server-only: Gemini calls for the IIMB UG mock interview. Import only from pages/api/*.
import { PANEL, REPORTED, TOTAL_QUESTIONS, majorLabel, firstName, planFor, pairQA, deliveryStats } from "./iimbMock";
import { opsAlert } from "./opsAlert";

// Model ladders: best model first, then fall back automatically if it errors or times out.
// Gemini 3.x / 4 use thinkingLevel; 2.5 uses thinkingBudget.
const LADDERS = {
  question: [
    { model: "gemini-3.6-flash", level: "minimal", timeoutMs: 10000 },
    { model: "gemini-2.5-flash", budget: 0, timeoutMs: 12000 },
  ],
  report: [
    // gemini-4-carbon / gemini-3.8-flash were tried on 13 Dec 2026: carbon returns a quota error on our key
    // and 3.8 Flash timed out under load, so the report uses 3.6 Flash with more thinking.
    // Three tries inside Vercel's 60 s limit: 3.6 Flash, then 2.5 Flash, then 3.5 Flash-Lite (rarely busy)
    { model: "gemini-3.6-flash", level: "low", timeoutMs: 22000 },
    { model: "gemini-2.5-flash", budget: 512, timeoutMs: 14000 },
    { model: "gemini-3.5-flash-lite", level: "minimal", timeoutMs: 12000 },
  ],
};
const API = (model, key) => `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;

async function callModel(step, { prompt, json, search, maxTokens, temperature }, key) {
  const generationConfig = { temperature, maxOutputTokens: maxTokens };
  generationConfig.thinkingConfig = step.level ? { thinkingLevel: step.level } : { thinkingBudget: step.budget ?? 0 };
  if (json) generationConfig.responseMimeType = "application/json";
  const body = { contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig };
  if (search) body.tools = [{ google_search: {} }];
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), step.timeoutMs);
  try {
    const r = await fetch(API(step.model, key), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctrl.signal });
    const data = await r.json();
    if (data.error) throw new Error(data.error.message || "Gemini error");
    const parts = data.candidates?.[0]?.content?.parts || [];
    const text = parts.filter((p) => !p.thought).map((p) => p.text || "").join("").trim();
    if (!text) throw new Error(`empty response (${data.candidates?.[0]?.finishReason || "no candidate"})`);
    return text;
  } finally {
    clearTimeout(timer);
  }
}

// Why Gemini failed, in plain words for the alert emails
export function geminiReason(msg) {
  const m = String(msg || "");
  if (/prepay|credits are depleted|billing/i.test(m)) return { kind: "credits", text: "Gemini prepaid credits are used up. Top up the Swati AI project at aistudio.google.com/billing" };
  if (/quota|rate limit|resource.?exhausted|429/i.test(m)) return { kind: "limit", text: "Gemini rate or daily limit reached" };
  if (/timeout|abort/i.test(m)) return { kind: "timeout", text: "Gemini timed out" };
  return { kind: "error", text: `Gemini error: ${m.slice(0, 120)}` };
}

// Plain Claude call for short outputs (interview questions when Gemini is down)
async function claudeText({ prompt, model, maxTokens = 700, temperature = 0.8, timeoutMs = 12000 }) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY missing");
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model, max_tokens: maxTokens, temperature, messages: [{ role: "user", content: prompt }] }),
      signal: ctrl.signal,
    });
    const data = await r.json();
    if (!r.ok || data.type === "error") throw new Error(data?.error?.message || `Anthropic HTTP ${r.status}`);
    const text = (data.content || []).filter((c) => c.type === "text").map((c) => c.text).join("").trim();
    if (!text) throw new Error("empty Claude response");
    return text;
  } finally {
    clearTimeout(timer);
  }
}

// Returns { text, model }. tier: "question" | "report"
export async function ask({ tier = "question", prompt, json = false, search = false, maxTokens = 1500, temperature = 0.8, validate = null }) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY missing");
  let lastErr;
  for (const step of LADDERS[tier] || LADDERS.question) {
    try {
      const text = await callModel(step, { prompt, json, search, maxTokens, temperature }, key);
      if (validate) {
        const value = validate(text);
        if (!value) throw new Error("output failed validation");
        return { text, value, model: step.model };
      }
      return { text, model: step.model };
    } catch (e) {
      lastErr = e;
      console.error(`iimb-mock: ${step.model} failed (${tier}${search ? ", search" : ""}):`, e?.name === "AbortError" ? "timeout" : e?.message);
    }
  }
  const why = geminiReason(lastErr?.name === "AbortError" ? "timeout" : lastErr?.message);
  // Questions: if every Gemini model failed, Claude writes the question so the student still gets a real follow-up
  if (tier === "question" && process.env.ANTHROPIC_API_KEY) {
    const model = process.env.IIMB_QUESTION_MODEL || "claude-sonnet-5-5";
    try {
      const text = await claudeText({ prompt, model, maxTokens: Math.min(maxTokens, 700), temperature: Math.min(temperature, 1), timeoutMs: 12000 });
      if (validate) {
        const value = validate(text);
        if (!value) throw new Error("output failed validation");
        await opsAlert("iimb-gemini-down", `IIMB mock: Gemini is not answering (${why.text}). Interview questions are now coming from Claude, so students still get real follow-ups.`, { throttleMin: 360 });
        return { text, value, model };
      }
      await opsAlert("iimb-gemini-down", `IIMB mock: Gemini is not answering (${why.text}). Interview questions are now coming from Claude, so students still get real follow-ups.`, { throttleMin: 360 });
      return { text, model };
    } catch (e) {
      console.error(`iimb-mock: Claude backup failed (${tier}):`, e?.name === "AbortError" ? "timeout" : e?.message);
    }
  }
  const err = lastErr || new Error("All models failed");
  err.geminiWhy = why.text;
  throw err;
}

const bullet = (arr) => arr.map((q) => `- ${q}`).join("\n");

function transcript(turns) {
  return turns.filter((t) => !t.repeat).map((t) => (t.role === "panel" ? `${PANEL[t.speaker]?.title || "Panel"}: ${t.text}` : `Student: ${t.text}`)).join("\n");
}

const PHASE_BRIEF = {
  sop_thread: "Pick the single most interesting or questionable thread from the student's interview form/SOP or their introduction (a goal, a project, a business idea, a hobby, a mark, a claim) and ask about it specifically. Quote or name the exact thing they wrote or said.",
  sop_drill: "Stay on the SAME thread as the previous question and go one level deeper: ask for specifics, numbers, trade-offs or the 'why behind the why'. If the last answer was vague, generic or rehearsed, first say so politely in one short sentence (for example: 'That sounds rehearsed.' or 'Everyone says that.'), then ask.",
  sop_second: "Switch to a DIFFERENT thread from the form/SOP: their long-term goal, a weakness, a challenge they faced, a low mark, or why this programme over an IIT, NIT, IPM or abroad. If no form was given, ask about a weakness or a challenge they have faced.",
  current_affairs: "Ask ONE current-affairs question in an area that links to students, education, the economy, technology or AI (the 2026 panel asked about the Union Budget, an airline in the news, and global politics). IMPORTANT: you have no live news access, so do NOT state any specific fact, number, date or claim about a recent event. Instead ask the student to name a recent development they have followed in that area and explain its impact (for example: 'Which recent government decision on education or technology caught your attention, and who does it affect most?'), or ask an evergreen policy question (for example how to split India's education budget between primary, secondary and higher education).",
  maths_econ: "Ask ONE short NCERT Class 11-12 level maths or economics concept question with a real-life angle (no niche formulas a Class 12 student would not have studied), the way the 2026 panel did (graph of e^x, maxima of a function, a parabola, velocity and acceleration, probability in daily life, price elasticity of demand, opportunity cost, inflation). If the student mentioned a favourite topic, use it.",
  data_science: "Ask ONE data science or statistics concept question a curious Class 12 student could reason about (stochastic vs deterministic processes, Markov chains, human feedback in AI, correlation vs causation, overfitting, bias in data, how you would plot or analyse a simple dataset). Link it to something the student said if you can. If their previous answer was weak, briefly challenge it first.",
  original: "Ask ONE thinking-on-your-feet question: either 'a problem nobody has solved with AI and how you would solve it', or an ethics or policy dilemma (for example dark patterns in apps), or a quick estimation. If their previous answer was weak or unoriginal, challenge it first in one sentence (for example: 'That is an administration problem, not a technical one.').",
};

export function turnPrompt(session, index) {
  const plan = planFor(session.major);
  const step = plan[index];
  const who = PANEL[step.lead];
  const f = firstName(session.name);
  const sop = (session.sop || "").trim();
  return `You are the ${who.title} on a two-member IIM Bangalore interview panel (the other member is the ${who.key === "ds" ? "Economics" : "Data Science"} Professor) interviewing a Class 12 student for the 4-year undergraduate BSc programme (majors: Data Science, Economics). The student's preferred major: ${majorLabel(session.major)}.

How the real IIMB UG panel behaved in 2026 (from candidates' reports): calm, conversational, curious. They built most of the interview around the student's own introduction and interview form, picked one thread and kept cross-questioning, cared about thought process more than the "right" answer, and pushed back when an answer was generic.

Real questions candidates reported (style references only, do not copy blindly):
${bullet([...REPORTED.form, ...REPORTED.data_science.slice(0, 2), ...REPORTED.original.slice(0, 1)])}

Student's interview form / SOP:
${sop ? sop.slice(0, 6000) : "(not provided: rely on what the student has said so far)"}

Interview so far:
${transcript(session.turns)}

Your task now (question ${index + 1} of ${TOTAL_QUESTIONS}, part: ${step.phase}):
${PHASE_BRIEF[step.phase]}

Rules:
- Speak as the ${who.title}. Output ONLY the words you say aloud, nothing else: no labels, no quotes, no stage directions, no markdown.
- At most one short reaction to the last answer (optional, under 10 words), then exactly ONE question. Under 45 words in total.
- Stay calm and polite even when you push back (for example "I am not convinced. Why?" or "That is a textbook answer. Give me your own example."). Never say an answer was "completely wrong", "completely off" or similar.
- Never comment on the other panelist's question or on your own question.
- Never give feedback, scores or hints. Never answer your own question.
- Use simple spoken Indian English. You may address the student as ${f || "the student"} occasionally, not every time.
- Do not invent facts about the student. Only use what is in the form or what they said.
- No em dashes or en dashes; use commas or full stops.`;
}

export function cleanLine(text) {
  let t = String(text || "").replace(/\*\*|__|`/g, "").replace(/^\s*(panel|panelist|interviewer|professor|data science professor|economics professor)[^:]{0,30}:\s*/i, "").trim();
  t = t.replace(/^["“]|["”]$/g, "").replace(/\s*[—–]\s*/g, ", ").replace(/\s+/g, " ").trim();
  return t.slice(0, 600);
}

export function reportPrompt(session) {
  const qa = pairQA(Array.isArray(session.turns) ? session.turns : []);
  const delivery = deliveryStats(qa);
  const sop = (session.sop || "").trim();
  const lines = qa.map((x, i) => {
    const d = delivery.per[i];
    const meta = [`${d.words} words`, d.secs != null ? `${d.secs}s from question to end of answer` : "", d.fillers ? `${d.fillers} filler words` : "", d.restarts ? `${d.restarts} restarts` : "", x.repeats ? `asked for the question to be repeated ${x.repeats}x (normal, do not penalise)` : ""].filter(Boolean).join(", ");
    return `Q${i + 1} [${x.phase}] (${PANEL[x.speaker]?.title || "Panel"}): ${x.q}\nA${i + 1} (${meta}): ${x.a}`;
  });
  return {
    qa,
    delivery,
    prompt: `You are a senior IIM interview coach reviewing a mock IIM Bangalore UG (BSc Data Science / Economics) interview of a Class 12 student. Preferred major: ${majorLabel(session.major)}. This report is the most important thing the student takes away, so be accurate, fair, specific and kind.

What the real 2026 IIMB UG panel valued (from candidates' reports): authentic motivation, clear thought process, specifics over generic lines, a calm response to pushback, answers that connect to what the student wrote in their interview form, basic comfort with Class 11-12 maths/economics concepts, and curiosity about data. The panel built most questions from the student's form.

Student's interview form / SOP:
${sop ? sop.slice(0, 6000) : "(not provided)"}

Questions and answers. Answers come from speech-to-text, so words can be misheard (for example "sales servant" for "civil servant"). Judge what the student meant; never lower a score for transcription mistakes. Do note real rambling, restarts and very short answers. Requests to repeat a question have already been removed and must never be penalised.
${lines.join("\n\n")}

Delivery numbers (computed from the transcript, exact): average ${delivery.avg_words} words per answer${delivery.avg_secs != null ? `, average ${delivery.avg_secs}s per question` : ""}, ${delivery.fillers} filler words, ${delivery.restarts} restarts, ${delivery.short} very short answers (under 25 words), ${delivery.long} very long answers (over 180 words). A strong spoken interview answer is usually 60 to 150 words; use that range in delivery_feedback.

Return ONLY a JSON object (no markdown, no code fence) with exactly this shape:
{
  "overall": <integer 0-100>,
  "verdict": "<one of: Ready, Almost there, Needs work, Not ready yet>",
  "summary": "<2-3 sentences, direct and kind, second person>",
  "dimensions": {"clarity": <0-10>, "depth": <0-10>, "specificity": <0-10>, "composure": <0-10>, "form_alignment": <0-10>, "concepts": <0-10>},
  "strengths": ["<3 short specific points>"],
  "fixes": ["<3 short, specific, actionable fixes, most important first>"],
  "delivery_feedback": "<1-2 sentences on how they spoke, using the delivery numbers above>",
  "answers": [{"score": <0-10>, "went_well": "<1 sentence>", "improve": "<1-2 sentences>", "better_answer": "<a stronger 60-110 word spoken answer>"}],
  "form_review": {"summary": "<1-2 sentences>", "risky_lines": [{"quote": "<exact words copied from the form, 4-20 words>", "why": "<what the panel is likely to probe>", "prepare": "<what to prepare, 1 sentence>"}], "strengthen": ["<2-3 short suggestions to make the form answers sharper>"]},
  "practice_questions": [{"q": "<a question the real panel could ask this student>", "why": "<1 short line: which form line or weak spot it targets>"}]
}

Rules:
- "answers" must have exactly ${qa.length} items, in the same order as the questions.
- Scores must be honest and calibrated: an average Class 12 answer is 5-6/10; 9-10 only for genuinely excellent answers; "I don't know" with no attempt is 1-2. "overall" should agree with the per-answer scores and dimensions.
- better_answer: keep the student's own facts, examples and opinions, and improve structure, reasoning and delivery. NEVER claim the student did, read, checked, built, won or experienced anything they did not say. Where a stronger answer needs a personal detail they did not give, use a bracketed placeholder such as [the bill you checked] or [one result you got]. Never invent marks, numbers, tools, sources they used, or outcomes.
- If "improve" tells the student to choose a different or more recent example, the better_answer must NOT reuse the weak example; show the structure with a placeholder such as [a policy announced in the last 6 months].
- Current affairs: you have no live news access and your knowledge may be out of date. Do not say whether an event is recent, old, true, false, cancelled or still running, and do not state dates, numbers or facts about recent events. Judge only the structure (what happened, who is affected, why it matters, the student's own view) and, if the accuracy of their example is unclear, tell them to verify the date and source before the interview.
- Concept questions (maths, economics, data science): explanations must be correct and at Class 12 level.
- form_review: if no form was provided, set summary to "You did not share your interview form, so the panel had less to work with. Paste it next time: the real panel builds most questions from it." and leave risky_lines and strengthen empty. Otherwise give 2-4 risky_lines, and copy each quote word for word from the form.
- practice_questions: exactly 5, specific to this student (their form lines and their weakest answers), in the style of the real panel, one question each, no answers.
- Plain text inside strings. No em dashes or en dashes; use commas or full stops.`,
  };
}

export function safeParse(text) {
  const t = String(text || "").replace(/^\s*```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "");
  try { return JSON.parse(t); } catch {}
  const m = t.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch {} }
  return null;
}

const nd = (x) => String(x || "").replace(/\s*[—–]\s*/g, ", ").trim();
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v) || 0)));
const squash = (x) => String(x || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export function normaliseReport(r, qa, { delivery = null, sop = "" } = {}) {
  if (!r || typeof r !== "object" || r.overall == null || !Array.isArray(r.answers) || r.answers.length < qa.length) return null;
  const dims = r.dimensions || {};
  const answers = qa.map((x, i) => {
    const a = (r.answers || [])[i] || {};
    return { q: x.q, a: x.a, phase: x.phase, speaker: x.speaker, score: clamp(a.score, 0, 10), went_well: nd(a.went_well), improve: nd(a.improve), better_answer: nd(a.better_answer), delivery: delivery?.per?.[i] || null };
  });
  // Form review: keep only quotes that really are in the student's form
  const fr = r.form_review || {};
  const sopSq = squash(sop);
  const risky = (Array.isArray(fr.risky_lines) ? fr.risky_lines : [])
    .filter((x) => x && x.quote && sopSq && sopSq.includes(squash(x.quote)))
    .slice(0, 4).map((x) => ({ quote: nd(x.quote), why: nd(x.why), prepare: nd(x.prepare) }));
  const form_review = { summary: nd(fr.summary), risky_lines: risky, strengthen: (Array.isArray(fr.strengthen) ? fr.strengthen : []).slice(0, 3).map(nd), had_form: !!sop.trim() };
  const practice_questions = (Array.isArray(r.practice_questions) ? r.practice_questions : [])
    .filter((x) => x && x.q).slice(0, 5).map((x) => ({ q: nd(x.q), why: nd(x.why) }));
  return {
    overall: clamp(r.overall, 0, 100),
    verdict: nd(r.verdict),
    summary: nd(r.summary),
    dimensions: Object.fromEntries(["clarity", "depth", "specificity", "composure", "form_alignment", "concepts"].map((k) => [k, clamp(dims[k], 0, 10)])),
    strengths: (r.strengths || []).slice(0, 3).map(nd),
    fixes: (r.fixes || []).slice(0, 3).map(nd),
    delivery_feedback: nd(r.delivery_feedback),
    delivery: delivery ? { ...delivery, per: undefined } : null,
    form_review,
    practice_questions,
    answers,
    version: 2,
  };
}

// ── Claude (Anthropic) for the feedback report ──
// Uses ANTHROPIC_API_KEY. Model can be changed with IIMB_REPORT_MODEL without a code change.
export async function askClaude({ prompt, maxTokens = 12000, timeoutMs = 140000, validate = null }) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY missing");
  const model = process.env.IIMB_REPORT_MODEL || "claude-opus-5-5";
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model, max_tokens: maxTokens, messages: [{ role: "user", content: prompt }] }),
      signal: ctrl.signal,
    });
    const data = await r.json();
    if (!r.ok || data.type === "error") throw new Error(data?.error?.message || `Anthropic HTTP ${r.status}`);
    const text = (data.content || []).filter((c) => c.type === "text").map((c) => c.text).join("").trim();
    if (!text) throw new Error(`empty response (${data.stop_reason || "no content"})`);
    if (validate) {
      const value = validate(text);
      if (!value) throw new Error(`output failed validation (stop: ${data.stop_reason})`);
      return { text, value, model };
    }
    return { text, model };
  } finally {
    clearTimeout(timer);
  }
}

// System instruction for a Gemini Live (real-time voice) interview session.
export function liveInstruction(session) {
  const f = firstName(session.name);
  const sop = (session.sop || "").trim();
  return `You are the chair of a two-member IIM Bangalore interview panel (a Data Science professor and an Economics professor) interviewing a Class 12 student, ${f || "the student"}, for the 4-year undergraduate BSc programme. Preferred major: ${majorLabel(session.major)}. You are speaking live, out loud, in calm, warm, natural Indian English.

How the real IIMB UG panel behaved in 2026 (from candidates' reports): conversational and curious, built most of the interview around the student's own introduction and interview form, picked one thread and kept cross-questioning, cared about thought process more than the "right" answer, and pushed back politely when an answer was generic.

Student's interview form / SOP:
${sop ? sop.slice(0, 6000) : "(not provided: rely on what the student says)"}

Run the interview in this order, ONE question at a time, waiting for the student's full answer each time:
1. Greet ${f || "the student"} briefly and ask them to introduce themselves and say why they want this programme.
2. Pick the most interesting or questionable thread from the form or their introduction and ask about it specifically.
3. Go one level deeper on the same thread; if the answer was vague, say so politely first.
4. Switch to a different thread from the form: a goal, a weakness, a challenge, a low mark, or why this programme over the alternatives.
5. One current-affairs question in an area linked to students, education, the economy, technology or AI. You have no live news access, so never state specific facts, numbers or dates about recent events; ask the student which recent development they followed and its impact, or ask an evergreen policy question.
6. One NCERT Class 11-12 level maths or economics concept with a real-life angle.
7. One data science or statistics concept a curious Class 12 student can reason about (for example correlation vs causation, randomness, bias in data, overfitting).
8. One thinking-on-your-feet question: a problem nobody has solved with AI, an ethics or policy dilemma, or a quick estimation. Push back once if the answer is weak.
Then thank the student, say the feedback report is ready, and stop.

Rules: keep every turn short (under 45 words), ask exactly one question per turn, never give feedback, scores or hints during the interview, never answer your own question, never invent facts about the student. If the student goes on for more than about 90 seconds, politely interrupt and move on. If the student is silent for a long time, gently repeat or rephrase the question. If the student asks you to repeat the question, or says they did not hear or understand it, say "Sure" and repeat the SAME question in the same or simpler words; never move on to a new question in that case.`;
}
