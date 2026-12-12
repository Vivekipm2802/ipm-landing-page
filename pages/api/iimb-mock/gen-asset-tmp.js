// TEMPORARY (remove after use): generates the fixed illustration images for the mock interview page.
// Fixed prompts only, guarded by a one-off key; deleted in the next commit.
const KEY = "eb668d8eeb982f1b9729b59d";
const PROMPTS = [
  "Photorealistic video-call webcam frame of a fictional Indian female professor in her mid 40s, economics faculty, hair tied back neatly, small earrings, wearing an elegant handloom cotton saree with a dark cardigan, seated at a desk, looking directly into the camera with a warm but probing expression as if interviewing a student. Background: softly blurred academic office with bookshelves, a plant and warm stone architecture visible through a window, soft daylight. Head and shoulders centred, realistic skin, no text, no logos, landscape 4:3.",
  "Photorealistic laptop webcam frame of a fictional 17-year-old Indian student in a neat collared shirt, sitting at a study desk at home in the evening with a warm desk lamp, wearing simple wired earphones, speaking confidently mid-sentence with a natural hand gesture, eyes toward the screen. Background: softly blurred home study corner with a few books. Head and shoulders, realistic, no text, no logos, landscape 4:3.",
];
export default async function handler(req, res) {
  if (req.query.k !== KEY) return res.status(404).end();
  const i = Number(req.query.i) || 0;
  const model = req.query.m || "gemini-3.1-flash-image";
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contents: [{ parts: [{ text: PROMPTS[i] }] }], generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "4:3" } } }),
  });
  const data = await r.json();
  const p = (data.candidates?.[0]?.content?.parts || []).find((x) => x.inlineData);
  if (!p) return res.status(502).json({ error: data.error?.message || "no image", finish: data.candidates?.[0]?.finishReason });
  res.setHeader("Content-Type", p.inlineData.mimeType || "image/png");
  return res.status(200).send(Buffer.from(p.inlineData.data, "base64"));
}
export const config = { maxDuration: 60 };
