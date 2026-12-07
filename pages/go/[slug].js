// /go/<partner>?src=<where>  → logs one click (no personal data) and redirects to the school's referral link.
// Bots and link-preview fetchers are redirected but not counted.
import Head from "next/head";
import { useState } from "react";
import { PARTNER_LINKS } from "../../lib/partnerLinks";
import { MU_COUPON, MU_PROGRAMMES } from "../../lib/muUg";
import { catDb } from "../../lib/catServer";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|skype|curl|wget|python|axios|node-fetch|headless/i;

export async function getServerSideProps({ params, query, req, res }) {
  const slug = String(params.slug || "").toLowerCase();
  // /go/mu?src=… → one page with all Masters' Union UG programmes and the discount code (for messages / emails)
  if (slug === "mu") {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    const ua0 = String(req.headers["user-agent"] || "");
    const src = String(query.src || "direct").replace(/[^\w.-]/g, "").slice(0, 60) || "direct";
    if (!BOT.test(ua0)) {
      try {
        await Promise.race([catDb().from("partner_clicks").insert({ partner: "mu", src, referrer: String(req.headers.referer || "").replace(/^https?:\/\//, "").split("?")[0].slice(0, 200) || null, device: /mobile|android|iphone|ipad/i.test(ua0) ? "mobile" : "desktop", country: String(req.headers["x-vercel-ip-country"] || "").slice(0, 2) || null }), new Promise((r) => setTimeout(r, 1500))]);
      } catch {}
    }
    return { props: { chooser: true, src, code: MU_COUPON.code, off: MU_COUPON.off, programmes: MU_PROGRAMMES } };
  }
  const p = PARTNER_LINKS[slug];
  if (!p) return { redirect: { destination: "/mba-application-forms", permanent: false } };

  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  const ua = String(req.headers["user-agent"] || "");
  if (!BOT.test(ua)) {
    const row = {
      partner: slug,
      src: String(query.src || "direct").replace(/[^\w.-]/g, "").slice(0, 60) || "direct",
      referrer: String(req.headers.referer || "").replace(/^https?:\/\//, "").split("?")[0].slice(0, 200) || null,
      device: /mobile|android|iphone|ipad/i.test(ua) ? "mobile" : "desktop",
      country: String(req.headers["x-vercel-ip-country"] || "").slice(0, 2) || null,
    };
    try {
      // never hold the student up for more than 1.5 s
      await Promise.race([catDb().from("partner_clicks").insert(row), new Promise((r) => setTimeout(r, 1500))]);
    } catch (e) {
      console.error("partner click log failed:", e?.message);
    }
  }
  // Masters' Union: show the discount code first (one tap copies it and continues), unless the click came
  // from one of our own buttons that already copied it (?c=1). Bots still get the plain redirect.
  if (slug.startsWith("mu-") && query.c !== "1" && !BOT.test(ua)) {
    return { props: { url: p.url, name: p.name.replace(/^Masters' Union UG: /, ""), code: MU_COUPON.code, off: MU_COUPON.off } };
  }
  // Other partners with an exclusive application-fee code (e.g. First Bridge): same code-first page
  if (p.interstitial && p.coupon && query.c !== "1" && !BOT.test(ua)) {
    return { props: { url: p.url, name: p.name.replace(/ \(.*\)$/, ""), code: p.coupon, off: p.offLine || "discount", school: p.school || p.name } };
  }
  return { redirect: { destination: p.url, permanent: false } };
}

const wrap = { minHeight: "100vh", margin: 0, display: "grid", placeItems: "center", padding: "24px 16px", background: "#0b0b0c", color: "#ece8e1", fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif", boxSizing: "border-box" };
const card = { width: "100%", maxWidth: 440, background: "#151517", border: "1px solid rgba(249,160,27,0.35)", borderRadius: 20, padding: "26px 22px", textAlign: "center", boxShadow: "0 30px 80px rgba(0,0,0,.45)" };
const codeBox = { display: "inline-block", margin: "14px 0 6px", padding: "10px 22px", fontSize: 28, fontWeight: 800, letterSpacing: ".12em", color: "#f9a01b", border: "2px dashed rgba(249,160,27,0.7)", borderRadius: 12, background: "rgba(249,160,27,0.08)", userSelect: "all" };
const btn = { display: "block", width: "100%", marginTop: 16, padding: "15px 18px", border: 0, borderRadius: 12, background: "#f9a01b", color: "#0b0b0c", fontSize: 16, fontWeight: 800, cursor: "pointer" };
const steps = { textAlign: "left", margin: "18px 0 0", padding: "14px 16px 14px 34px", background: "#0d0d0f", borderRadius: 12, fontSize: 14, lineHeight: 1.55, color: "#cfc9bf" };

export default function Go({ url, name, code, off, chooser, src, programmes, school }) {
  const [done, setDone] = useState(false);
  if (chooser) {
    const pick = async (slug) => {
      try { await navigator.clipboard.writeText(code); } catch {}
      setDone(true);
      window.location.href = `/go/${slug}?src=${encodeURIComponent(src)}&c=1`;
    };
    return (
      <div style={wrap}>
        <Head>
          <title>{`Masters' Union UG: your ${off} discount code`}</title>
          <meta name="robots" content="noindex, nofollow" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
        </Head>
        <div style={card}>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", color: "#9a958c" }}>Masters&apos; Union, Gurugram · UG 2027</div>
          <h1 style={{ margin: "10px 0 0", fontSize: 22, lineHeight: 1.25, color: "#fff" }}>Your {off} discount code</h1>
          <div style={codeBox}>{code}</div>
          <div style={{ fontSize: 13, color: "#9a958c" }}>For IPM Careers students · copied when you pick a programme</div>
          <div style={{ display: "grid", gap: 8, marginTop: 16 }}>
            {programmes.map((x) => (
              <button key={x.slug} type="button" onClick={() => pick(x.slug)} style={{ ...btn, marginTop: 0, background: "#1d1d20", color: "#ece8e1", border: "1px solid rgba(249,160,27,0.45)", fontWeight: 700, fontSize: 15 }}>{x.label} →</button>
            ))}
          </div>
          {done && <div style={{ marginTop: 12, fontSize: 13, color: "#4ade80" }}>Code copied ✓ Opening the form…</div>}
          <ol style={steps}>
            <li>Paste <b style={{ color: "#f9a01b" }}>{code}</b> in the coupon box when you pay the application fee.</li>
            <li>Where the form asks how you heard about Masters&apos; Union, write <b style={{ color: "#fff" }}>IPM Careers</b>.</li>
          </ol>
          <p style={{ margin: "14px 0 0", fontSize: 11, color: "#6f6a63" }}>Referral link · you apply on the official Masters&apos; Union site</p>
        </div>
      </div>
    );
  }
  if (!url) return null;
  const go = async () => {
    try { await navigator.clipboard.writeText(code); } catch {}
    setDone(true);
    setTimeout(() => { window.location.href = url; }, 700);
  };
  return (
    <div style={wrap}>
      <Head>
        <title>{school ? `Your ${off} code for ${school}` : `Your ${off} discount code for Masters' Union`}</title>
        <meta name="robots" content="noindex, nofollow" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div style={card}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", color: "#9a958c" }}>{school ? name : <>Masters&apos; Union UG · {name}</>}</div>
        <h1 style={{ margin: "10px 0 0", fontSize: 22, lineHeight: 1.25, color: "#fff" }}>{school ? <>Copy your code first: {off}</> : <>Copy your {off} discount code first</>}</h1>
        <div style={codeBox}>{code}</div>
        <div style={{ fontSize: 13, color: "#9a958c" }}>For IPM Careers students</div>
        <button type="button" style={btn} onClick={go}>{done ? "Copied ✓ Opening the form…" : "Copy code & continue to apply"}</button>
        <ol style={steps}>
          <li>Paste <b style={{ color: "#f9a01b" }}>{code}</b> in the coupon box when you pay the application fee.</li>
          {!school && <li>Where the form asks how you heard about Masters&apos; Union, write <b style={{ color: "#fff" }}>IPM Careers</b>.</li>}
        </ol>
        <a href={url} style={{ display: "inline-block", marginTop: 14, fontSize: 13, color: "#9a958c" }}>Continue without the code</a>
        <p style={{ margin: "14px 0 0", fontSize: 11, color: "#6f6a63" }}>Referral link · you apply on the official {school || "Masters' Union"} site</p>
      </div>
    </div>
  );
}
