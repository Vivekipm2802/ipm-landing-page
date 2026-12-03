// GET /api/cat-leaderboard → top 10 CAT 2026 scores + total count.
// Sheets still waiting for part of the answer key are included and flagged provisional.
// Public data only: first name + last initial, city, score. Never phone/email.
import { catDb, shortName } from "../../lib/catServer";
import { EXAM_YEAR } from "../../lib/catScoring";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Only GET allowed" });
  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=120");
  try {
    const db = catDb();
    const [top, total, slotRows] = await Promise.all([
      db.from("cat_responses")
        .select("name, city, score_total, pending_key")
        .eq("exam_year", EXAM_YEAR)
        .not("score_total", "is", null)
        .order("score_total", { ascending: false })
        .order("created_at", { ascending: true })
        .limit(10),
      db.from("cat_responses").select("id", { count: "exact", head: true }).eq("exam_year", EXAM_YEAR),
      db.from("cat_responses").select("slot, score_total").eq("exam_year", EXAM_YEAR).not("score_total", "is", null).not("slot", "is", null).limit(5000),
    ]);
    // Slot-wise average and highest raw score from sheets checked here
    const by = {};
    for (const r of slotRows.data || []) {
      const k = Number(r.slot); const v = Number(r.score_total);
      if (!k || !Number.isFinite(v)) continue;
      (by[k] = by[k] || []).push(v);
    }
    const slots = Object.keys(by).sort().map((k) => {
      const a = by[k];
      return { slot: Number(k), n: a.length, avg: Math.round(a.reduce((x, y) => x + y, 0) / a.length), top: Math.max(...a) };
    }).filter((x) => x.n >= 10);
    if (top.error) return res.status(500).json({ error: "Failed to fetch leaderboard" });
    return res.status(200).json({
      leaderboard: (top.data || []).map((r) => ({ name: shortName(r.name), city: r.city || "", total: Number(r.score_total) || 0, provisional: (r.pending_key || 0) > 0 })),
      count: total.count || 0,
      slots,
    });
  } catch {
    return res.status(500).json({ error: "Unexpected error" });
  }
}
