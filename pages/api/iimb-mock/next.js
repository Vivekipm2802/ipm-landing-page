// POST /api/iimb-mock/next
// Body: { uid, answer }
// Saves the student's answer and returns the panel's next question, or { done: true, closing } after the last one.
// The transcript lives on the server, so the client cannot rewrite earlier turns.
import { catDb } from "../../../lib/catServer";
import { TOTAL_QUESTIONS, ANSWER_MAX, planFor, closingLine, isRepeatRequest, MAX_REPEATS_PER_QUESTION } from "../../../lib/iimbMock";
import { ask, turnPrompt, cleanLine } from "../../../lib/iimbMockServer";
import { opsAlert } from "../../../lib/opsAlert";

const UUID = /^[0-9a-f-]{36}$/i;

const FALLBACK = {
  sop_thread: "Tell us more about the one thing in your form you are most proud of. What exactly did you do?",
  sop_drill: "Can you be more specific? Give us one concrete example with numbers.",
  sop_second: "What is one weakness you are working on, and what have you done about it in the last six months?",
  current_affairs: "If you had to split India's education budget between primary, secondary and higher education, how would you do it and why?",
  maths_econ: "When did you last use probability in real life? Walk us through it.",
  data_science: "What is the difference between correlation and causation? Give an example where confusing the two could cause harm.",
  original: "Tell us one problem around you that has not been solved with AI yet. How would you approach it?",
};

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Only POST allowed" });
  res.setHeader("Cache-Control", "no-store");
  const { uid } = req.body || {};
  const answer = String(req.body?.answer ?? "").replace(/\s+/g, " ").trim().slice(0, ANSWER_MAX);
  if (!UUID.test(String(uid || ""))) return res.status(400).json({ error: "Invalid session." });
  if (!answer) return res.status(400).json({ error: "Please say or type an answer first. Even 'I am not sure, but...' is fine." });

  let db;
  try { db = catDb(); } catch { return res.status(500).json({ error: "Server is not configured." }); }
  const { data: s, error } = await db.from("iimb_mock_sessions").select("uid, name, major, sop, status, turns, created_at").eq("uid", uid).single();
  if (error || !s) return res.status(404).json({ error: "This interview session was not found. Please start again." });
  if (s.status !== "live") return res.status(409).json({ error: "This interview has already finished.", done: true });
  if (Date.now() - new Date(s.created_at).getTime() > 3 * 3600 * 1000) return res.status(410).json({ error: "This session has expired. Please start a new mock." });

  const turns = Array.isArray(s.turns) ? s.turns : [];
  const last = turns[turns.length - 1];
  // Double submit (network retry): the panel question is already waiting, return it again
  if (last && last.role !== "panel") return res.status(409).json({ error: "Please wait for the next question." });

  // "Can you repeat the question?" -> the panel repeats it, like a real panel. Not an answer, not scored.
  if (isRepeatRequest(answer)) {
    let k = turns.length - 1, repeatsSoFar = 0;
    while (k > 0 && turns[k].repeat) { if (turns[k].role === "panel") repeatsSoFar++; k--; }
    const orig = [...turns].reverse().find((t) => t.role === "panel" && !t.repeat);
    if (orig && orig.phase !== "closing" && repeatsSoFar < MAX_REPEATS_PER_QUESTION) {
      let body = orig.text.replace(/^(no worries|okay|ok|fair enough|alright|right|good|thank you)[^.?!]*[.!]\s*/i, "");
      for (let n = 0; n < 3; n++) body = body.replace(/^(please have a seat|we have read your interview form|to begin)[.,]\s*/i, "");
      const text = `Sure. ${body.charAt(0).toUpperCase()}${body.slice(1)}`;
      const now = new Date().toISOString();
      turns.push({ role: "student", text: answer, at: now, repeat: true });
      turns.push({ role: "panel", speaker: orig.speaker, phase: orig.phase, text, repeat: true, at: now });
      await db.from("iimb_mock_sessions").update({ turns, updated_at: now }).eq("uid", uid);
      const idx = turns.filter((t) => t.role === "panel" && !t.repeat).length - 1;
      return res.status(200).json({ done: false, repeat: true, question: text, speaker: orig.speaker, phase: orig.phase, index: idx });
    }
  }

  turns.push({ role: "student", text: answer, at: new Date().toISOString() });
  const asked = turns.filter((t) => t.role === "panel" && !t.repeat).length;

  if (asked >= TOTAL_QUESTIONS) {
    const closing = closingLine(s.name);
    turns.push({ role: "panel", speaker: "ds", phase: "closing", text: closing, at: new Date().toISOString() });
    await db.from("iimb_mock_sessions").update({ turns, status: "done", updated_at: new Date().toISOString() }).eq("uid", uid);
    return res.status(200).json({ done: true, closing, speaker: "ds" });
  }

  const step = planFor(s.major)[asked];
  let text = "", model = "", why = "";
  try {
    const out = await ask({ tier: "question", prompt: turnPrompt({ ...s, turns }, asked), search: !!step.search, temperature: 0.85 });
    text = cleanLine(out.text); model = out.model;
  } catch (e) {
    console.error("iimb-mock next: all models failed", step.phase, e?.message);
    why = e?.geminiWhy || "";
    if (step.search) {
      try { const out = await ask({ tier: "question", prompt: turnPrompt({ ...s, turns }, asked) }); text = cleanLine(out.text); model = out.model; } catch {}
    }
  }
  if (!text || text.length < 8) {
    text = FALLBACK[step.phase];
    await opsAlert("iimb-question-fallback", `IIMB mock: neither Gemini nor the Claude backup answered in time, so ${s.name || "a student"} got a standard backup question (${step.phase}). The interview continues normally.${why ? ` Reason: ${why}.` : ""}`, { throttleMin: 30 });
  }

  turns.push({ role: "panel", speaker: step.lead, phase: step.phase, text, model: model || "fallback", at: new Date().toISOString() });
  await db.from("iimb_mock_sessions").update({ turns, updated_at: new Date().toISOString() }).eq("uid", uid);
  return res.status(200).json({ done: false, question: text, speaker: step.lead, phase: step.phase, index: asked });
}

export const config = { maxDuration: 60 };
