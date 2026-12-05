// GET /api/xat-leaderboard → top 10 XAT scores (Part 1, after skip penalty) + total count + averages.
// Public data only: first name + last initial, city, score. Never phone/email.
import { xatDb } from "../../lib/xatServer";
import { shortName } from "../../lib/catServer";
import { EXAM_YEAR } from "../../lib/xatScoring";

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Only GET allowed" });
  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=120");
  try {
    const db = xatDb();
    const [top, total, stats] = await Promise.all([
      db.from("xat_responses").select("name, city, score_total, pending_key").eq("exam_year", EXAM_YEAR).not("score_total", "is", null)
        .order("score_total", { ascending: false }).order("created_at", { ascending: true }).limit(10),
      db.from("xat_responses").select("id", { count: "exact", head: true }).eq("exam_year", EXAM_YEAR),
      db.rpc("xat_score_stats", { p_year: EXAM_YEAR, p_score: null }),
    ]);
    if (top.error) return res.status(500).json({ error: "Failed to fetch leaderboard" });
    const st = stats.data && stats.data[0];
    return res.status(200).json({
      leaderboard: (top.data || []).map((r) => ({ name: shortName(r.name), city: r.city || "", total: Number(r.score_total) || 0, provisional: (r.pending_key || 0) > 0 })),
      count: total.count || 0,
      avg: st && st.avg_score != null ? Number(st.avg_score) : null,
      top: st && st.top_score != null ? Number(st.top_score) : null,
    });
  } catch {
    return res.status(500).json({ error: "Unexpected error" });
  }
}
