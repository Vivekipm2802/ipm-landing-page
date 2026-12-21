// Retired 22 Dec 2026: this old endpoint was unused and let anyone on the internet use the site's
// Gemini key (gemini-live-token even returned the key itself). Kept as a stub so old links get a clear answer.
export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  return res.status(410).json({ error: "This endpoint has been retired." });
}
