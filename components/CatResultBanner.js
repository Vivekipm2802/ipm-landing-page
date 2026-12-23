// "CAT 2026 result is out" strip (every CAT page, from AppShell) and card (replaces the old alert sign-up cards).
import Link from "next/link";

export const RESULT_PATH = "/cat-2026-result";

export default function CatResultBanner({ src = "banner" }) {
  return (
    <Link
      href={`${RESULT_PATH}?src=${encodeURIComponent(src)}`}
      style={{ display: "block", margin: "0 auto 12px", maxWidth: 760, padding: "11px 16px", borderRadius: 12, background: "#f9a01b", color: "#0b0b0c", textDecoration: "none", fontSize: ".92rem", lineHeight: 1.4, textAlign: "center" }}
    >
      <b>CAT 2026 result is out.</b> See the IIMs and colleges your percentile clears <b style={{ whiteSpace: "nowrap" }}>→</b>
    </Link>
  );
}

export function CatResultCard({ src = "card" }) {
  return (
    <div id="cat-alerts" style={{ border: "1px solid rgba(249,160,27,.45)", background: "rgba(249,160,27,.07)", borderRadius: 16, padding: 18, margin: "16px 0" }}>
      <div style={{ color: "#f4f1ea", fontWeight: 700, fontSize: "1.02rem" }}>The CAT 2026 result is out</div>
      <div style={{ color: "#cfc9bf", fontSize: ".9rem", lineHeight: 1.5, margin: "6px 0 12px" }}>Enter the percentile on your scorecard to see which IIM minimums you clear and which MBA forms are still open.</div>
      <Link href={`${RESULT_PATH}?src=${encodeURIComponent(src)}`} style={{ display: "inline-block", background: "#f9a01b", color: "#0b0b0c", fontWeight: 700, padding: "11px 16px", borderRadius: 12, textDecoration: "none", fontSize: ".92rem" }}>Check my percentile →</Link>
    </div>
  );
}
