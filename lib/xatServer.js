// Server-only helpers for the XAT score calculator (service-role Supabase).
// Never import this from a page component; only from pages/api/* or getServerSideProps.
import { catDb } from "./catServer";
import { EXAM_YEAR } from "./xatScoring";

export const xatDb = catDb;

// { questionId: { answer, is_dropped } } for the given question IDs
export async function loadXatKeys(db, questionIds, year = EXAM_YEAR) {
  const ids = Array.from(new Set((questionIds || []).filter(Boolean)));
  const out = {};
  for (let i = 0; i < ids.length; i += 200) {
    const { data, error } = await db
      .from("xat_answer_keys")
      .select("question_id, answer, is_dropped")
      .eq("exam_year", year)
      .in("question_id", ids.slice(i, i + 200));
    if (error) throw error;
    (data || []).forEach((k) => { out[k.question_id] = { answer: k.answer, is_dropped: k.is_dropped }; });
  }
  return out;
}

export function xatScoreColumns(result) {
  const sec = result.sections;
  return {
    score_total: result.total,
    score_valr: sec.VALR.score,
    score_dm: sec.DM.score,
    score_qadi: sec.QADI.score,
    score_gk: result.gk.score,
    penalty_unattempted: result.penalty,
    correct: result.correct,
    wrong: result.wrong,
    unattempted: result.unattempted,
    pending_key: result.pendingKey,
    key_source: result.keySource,
    sections: { ...sec, GK: result.gk, _meta: { raw: result.raw, penalty: result.penalty, freeSkips: result.freeSkips, skippedPart1: result.skippedPart1, part1Max: result.part1Max } },
    answers: result.answers.map(({ n, s, q, c, o, ks, k, r, m }) => ({ n, s, q, c, o, ks, k, r, m })),
  };
}

// Rebuild a result object from a saved row (for the report page)
export function resultFromRow(row) {
  const sec = row.sections || {};
  const meta = sec._meta || {};
  const sections = { VALR: sec.VALR, DM: sec.DM, QADI: sec.QADI };
  return {
    total: Number(row.score_total),
    raw: meta.raw != null ? meta.raw : Number(row.score_total) + Number(row.penalty_unattempted || 0),
    penalty: Number(row.penalty_unattempted || 0),
    freeSkips: meta.freeSkips || 12,
    skippedPart1: meta.skippedPart1 != null ? meta.skippedPart1 : row.unattempted,
    part1Max: meta.part1Max || 75,
    gk: sec.GK || { score: Number(row.score_gk || 0), correct: 0, wrong: 0, unattempted: 0, max: 20 },
    sections,
    correct: row.correct, wrong: row.wrong, unattempted: row.unattempted,
    pendingKey: row.pending_key || 0, keySource: row.key_source,
    answers: row.answers || [],
  };
}
