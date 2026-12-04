// GET /api/news-radar  (called every 10 minutes by Supabase pg_cron, job "news-radar")
// IIM UG News Radar: watches official IIM / NTA / NMIMS pages, Google News and other channels' YouTube uploads.
// The moment something new appears it alerts the IPM Careers team once, by email and (when set up) WhatsApp,
// with a ready-to-shoot title and 60-second script drafted from the official text.
// Safe to call by anyone: it only reads public pages, and each item is alerted a single time.
import { catDb } from "../../lib/catPlannerServer";
import { mailer } from "../../lib/mbaAlerts";
import { mailConfigured } from "../../lib/mail";
import { gemini } from "../../lib/gemini";
import https from "https";
import crypto from "crypto";
import { dueEvents } from "../../lib/examCalendar";
import { OFFICIAL, NEWS_QUERIES, RIVAL_CHANNELS, RELEVANT, NOISE, VIDEO_RELEVANT, VIDEO_NEWS, VIDEO_NOISE } from "../../lib/newsRadar";

export const config = { maxDuration: 60 };

const TO = (process.env.RADAR_EMAILS || process.env.NOTIFY_EMAIL || "ipmcareers24@gmail.com").split(",").map((s) => s.trim()).filter(Boolean);
const WA_NUMBERS = (process.env.RADAR_WA_NUMBERS || "7408344401,8299470392").split(",").map((s) => s.trim()).filter(Boolean);
const DAY = 864e5;

const strip = (h) => String(h || "").replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// IIM Rohtak's server sends an incomplete certificate chain, which Node rejects. For these read-only
// public pages only, read without the chain check (nothing is sent to the site).
const BROKEN_CHAIN = new Set(["www.iimrohtak.ac.in", "iimrohtak.ac.in"]);
function getLenient(url, hops = 3) {
  return new Promise((resolve) => {
    const req = https.get(url, { rejectUnauthorized: false, timeout: 12000, headers: { "User-Agent": "Mozilla/5.0 (IPM Careers news radar)" } }, (r) => {
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location && hops > 0) { r.resume(); return resolve(getLenient(new URL(r.headers.location, url).toString(), hops - 1)); }
      if (r.statusCode !== 200) { r.resume(); return resolve(null); }
      let body = ""; r.setEncoding("utf8"); r.on("data", (c) => { body += c; }); r.on("end", () => resolve(body));
    });
    req.on("timeout", () => { req.destroy(); resolve(null); });
    req.on("error", () => resolve(null));
  });
}

async function get(url) {
  if (BROKEN_CHAIN.has(new URL(url).hostname)) return getLenient(url);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { "User-Agent": "Mozilla/5.0 (IPM Careers news radar)", "Cache-Control": "no-cache" } });
    if (!r.ok) return null;
    return await r.text();
  } catch { return null; } finally { clearTimeout(timer); }
}

function links(html, base) {
  const out = {};
  const re = /<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html))) {
    let href = m[1].trim();
    try { href = new URL(href, base).toString(); } catch { continue; }
    if (/^(mailto|tel|javascript):/i.test(href)) continue;
    out[href] = strip(m[2]).slice(0, 200) || out[href] || "";
  }
  return out;
}

// Page text as short lines (table rows, paragraphs), for pages whose dates change as text.
const DATE_RX = /\b\d{1,2}(st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}\b|\b\d{1,2}[./-]\d{1,2}[./-]20\d\d\b/i;
function textLines(html) {
  const t = String(html || "").replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<nav[\s\S]*?<\/nav>|<footer[\s\S]*?<\/footer>/gi, " ")
    .replace(/<\/(tr|p|li|h\d|div|td|th|table)>|<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " ");
  return [...new Set(t.split("\n").map((l) => strip(l)).filter((l) => l.length >= 12 && l.length <= 400))];
}
const hashLine = (l) => crypto.createHash("sha1").update(l.toLowerCase()).digest("hex").slice(0, 12);

function rssItems(xml, kind) {
  const items = [];
  const re = kind === "yt" ? /<entry>([\s\S]*?)<\/entry>/g : /<item>([\s\S]*?)<\/item>/g;
  let m;
  while ((m = re.exec(xml || ""))) {
    const b = m[1];
    const pick = (tag) => (b.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`)) || [, ""])[1];
    if (kind === "yt") {
      const id = pick("yt:videoId");
      items.push({ id, title: strip(pick("title")), url: `https://www.youtube.com/watch?v=${id}`, at: pick("published"), by: strip(pick("name")) });
    } else {
      items.push({ id: strip(pick("guid")) || strip(pick("link")), title: strip(pick("title")), url: strip(pick("link")), at: pick("pubDate"), by: strip(pick("source")) });
    }
  }
  return items;
}

async function pool(tasks, n = 6) {
  const out = new Array(tasks.length);
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < tasks.length) { const k = i++; out[k] = await tasks[k](); } }));
  return out;
}

// Ready-to-shoot draft for each official / news item. Facts come only from the text we found.
async function drafts(items) {
  if (!items.length || !process.env.GEMINI_API_KEY) return {};
  const list = items.map((x, i) => `${i + 1}. Source: ${x.source}\nHeadline: ${x.title}\nLink: ${x.url}`).join("\n\n");
  try {
    const raw = await gemini({
      model: "gemini-2.5-flash", temperature: 0.4, max_tokens: 2500, json: true,
      system: "You help the IPM Careers YouTube team (IPMAT / IIM undergraduate admissions, Indian students aged 15-18) break official news first. Use ONLY facts in the headline given; never invent dates, numbers or eligibility. If a detail is not in the headline, say 'check the official notice'. Plain, punchy English. Never name other coaching brands.",
      prompt: `For each item, return JSON {"items":[{"n":1,"title":"YouTube title under 70 characters, starts with the institute and year","hook":"first line spoken in the first 3 seconds","script":"60-second Short script, 5-7 short lines, ends with: full details on our community post"}]}\n\n${list}`,
    });
    const parsed = JSON.parse(String(raw?.text ?? raw).replace(/^```json|```$/g, ""));
    return Object.fromEntries((parsed.items || []).map((d) => [d.n - 1, d]));
  } catch (e) { console.error("news-radar draft failed:", e?.message); return {}; }
}

async function whatsapp(text) {
  const key = process.env.INTERAKT_API_KEY, tpl = process.env.RADAR_WA_TEMPLATE;
  if (!key || !tpl) return "not set up";
  const sent = [];
  for (const n of WA_NUMBERS) {
    try {
      const r = await fetch("https://api.interakt.ai/v1/public/message/", {
        method: "POST",
        headers: { Authorization: `Basic ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ countryCode: "+91", phoneNumber: n, type: "Template", template: { name: tpl, languageCode: "en", bodyValues: [text.slice(0, 900)] } }),
      });
      sent.push(`${n}:${r.status}`);
    } catch (e) { sent.push(`${n}:ERR`); }
  }
  return sent.join(" ");
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const db = catDb();
  const keys = [...OFFICIAL.map((p) => `radar:${p.id}`), ...NEWS_QUERIES.map((q) => `radar:${q.id}`), "radar:rivals", "radar:calendar", "radar:email_backlog", "radar:heartbeat"];
  const { data: rows } = await db.from("iimb_watch_state").select("key, value").in("key", keys);
  const state = Object.fromEntries((rows || []).map((r) => [r.key, r.value || {}]));
  const now = Date.now(), iso = new Date(now).toISOString();
  const found = [];      // { kind, source, title, url, by? }
  const pending = [];    // state rows, saved only after the alert went out
  const baseline = [];

  // 1. Official pages
  const pages = await pool(OFFICIAL.map((p) => () => get(p.url)));
  OFFICIAL.forEach((p, i) => {
    const html = pages[i];
    if (!html) return;
    const key = `radar:${p.id}`, prev = state[key];
    const cur = links(html, p.url);
    if (!prev?.links) { baseline.push(p.name); }
    else {
      for (const [href, text] of Object.entries(cur)) {
        if (href in prev.links) continue;
        const t = `${text} ${href}`;
        if (NOISE.test(t)) continue;
        if (p.all || RELEVANT.test(t)) found.push({ kind: "official", source: p.name, title: text || href, url: href });
      }
    }
    let lines = prev?.lines;
    if (p.text) {
      const now_ = textLines(html), hs = now_.map(hashLine);
      if (prev?.lines) {
        const old = new Set(prev.lines);
        let n = 0;
        now_.forEach((l, k) => {
          if (old.has(hs[k]) || n >= 5 || NOISE.test(l)) return;
          if (!(RELEVANT.test(l) || DATE_RX.test(l))) return;
          found.push({ kind: "official", source: `${p.name} (new text on the page)`, title: l.slice(0, 220), url: p.url }); n++;
        });
      }
      lines = [...new Set([...hs, ...(prev?.lines || [])])].slice(0, 2000); // first read of a page's text = silent baseline
    }
    pending.push({ key, value: { links: { ...(prev?.links || {}), ...cur }, ...(lines ? { lines } : {}) }, updated_at: iso });
  });

  // 1b. Official dates announced in advance (portal releases change no public page)
  const calPrev = state["radar:calendar"]?.sent || [];
  const due = dueEvents(now, calPrev);
  for (const { ev, kind } of due) found.push({ kind: "official", source: kind === "now" ? "OFFICIAL DATE: happening now" : `OFFICIAL DATE: coming up (${ev.at.replace("T", " ")} IST)`, title: ev.title, url: ev.source });
  if (due.length) pending.push({ key: "radar:calendar", value: { sent: [...calPrev, ...due.map((x) => x.key)].slice(-500) }, updated_at: iso });

  // 2. Google News (last 48 hours only)
  const news = await pool(NEWS_QUERIES.map((q) => () => get(`https://news.google.com/rss/search?q=${encodeURIComponent(q.q)}&hl=en-IN&gl=IN&ceid=IN:en`)));
  NEWS_QUERIES.forEach((q, i) => {
    if (!news[i]) return;
    const key = `radar:${q.id}`, prev = state[key];
    const items = rssItems(news[i], "news");
    const seen = new Set(prev?.seen || []);
    if (!prev?.seen) baseline.push(`Google News: ${q.q}`);
    else for (const it of items) {
      if (seen.has(it.id)) continue;
      if (now - Date.parse(it.at || 0) > 2 * DAY) continue;
      if (!RELEVANT.test(it.title) && !/iim/i.test(it.title)) continue;
      found.push({ kind: "news", source: `Google News (${it.by || "news site"})`, title: it.title, url: it.url });
    }
    pending.push({ key, value: { seen: [...new Set([...items.map((x) => x.id), ...(prev?.seen || [])])].slice(0, 300) }, updated_at: iso });
  });

  // 3. Other channels' YouTube uploads (last 48 hours only)
  const feeds = await pool(RIVAL_CHANNELS.map((c) => () => get(`https://www.youtube.com/feeds/videos.xml?channel_id=${c}`)));
  const rprev = state["radar:rivals"];
  const rseen = new Set(rprev?.seen || []);
  const rall = [];
  feeds.forEach((xml) => { for (const it of rssItems(xml, "yt")) rall.push(it); });
  if (!rprev?.seen) baseline.push(`${RIVAL_CHANNELS.length} other YouTube channels`);
  else for (const it of rall) {
    if (rseen.has(it.id) || now - Date.parse(it.at || 0) > 2 * DAY || !VIDEO_RELEVANT.test(it.title) || !VIDEO_NEWS.test(it.title) || VIDEO_NOISE.test(it.title)) continue;
    found.push({ kind: "rival", source: "Another channel just uploaded", title: it.title, url: it.url });
  }
  pending.push({ key: "radar:rivals", value: { seen: [...new Set([...rall.map((x) => x.id), ...(rprev?.seen || [])])].slice(0, 1500) }, updated_at: iso });

  // 4. Alert
  const firstHand = found.filter((f) => f.kind !== "rival");
  const d = await drafts(firstHand);
  let emailed = false, emailError = null, wa = "nothing to send";
  const emailBacklog = [];
  if (found.length || baseline.length) {
    const official = found.filter((f) => f.kind === "official").length;
    const subject = found.length
      ? `${official ? "🚨 OFFICIAL: " : ""}${found[0].source}: ${found[0].title}`.slice(0, 140) + (found.length > 1 ? ` (+${found.length - 1} more)` : "")
      : `IIM UG News Radar is on: watching ${baseline.length} sources every 10 minutes`;
    const block = (f, i) => {
      const dr = f.kind === "rival" ? null : d[firstHand.indexOf(f)];
      return `<div style="border:1px solid #e5e7eb;border-radius:10px;padding:12px 14px;margin:12px 0;">
        <div style="font-size:12px;color:${f.kind === "official" ? "#c2410c" : "#6b7280"};font-weight:700;">${f.kind === "official" ? "OFFICIAL SOURCE" : f.kind === "news" ? "NEWS" : "OTHER CHANNEL"} · ${esc(f.source)}</div>
        <div style="font-size:16px;margin:6px 0;"><b>${esc(f.title)}</b></div>
        <a href="${esc(f.url)}">${esc(f.url).slice(0, 120)}</a>
        ${dr ? `<div style="margin-top:10px;background:#fff7ed;padding:10px;border-radius:8px;"><b>Suggested title:</b> ${esc(dr.title)}<br/><b>Hook:</b> ${esc(dr.hook)}<br/><b>60-sec script:</b><br/>${esc(dr.script).replace(/\n/g, "<br/>")}<br/><i style="color:#888">Check every fact against the official notice before recording.</i></div>` : ""}
      </div>`;
    };
    const html = found.length
      ? `<p><b>Shoot and post within the hour.</b> First video on official news wins the search.</p>${found.map(block).join("")}`
      : `<p>The radar now checks these sources every 10 minutes and alerts you once for every new item:</p><ul>${baseline.map((b) => `<li>${esc(b)}</li>`).join("")}</ul><p>IIM Bangalore UG is still covered by the IIMB UG watcher.</p>`;
    if (mailConfigured()) {
      try {
        await mailer().sendMail({ from: { name: "IIM UG News Radar", address: "info@ipmcareer.com" }, to: TO, subject, html: `<div style="font-family:Arial,sans-serif;max-width:640px;">${html}<p style="color:#888;font-size:12px;">Checked ${iso}</p></div>` });
        emailed = true;
      } catch (e) {
        emailError = String(e?.message || e).slice(0, 200);
        if (found.length) emailBacklog.push({ subject, html, at: iso }); // resend next run
      }
    }
    if (found.length) wa = await whatsapp(found.slice(0, 3).map((f) => `${f.kind === "official" ? "OFFICIAL" : f.kind === "news" ? "NEWS" : "OTHER CHANNEL"}: ${f.title} ${f.url}`).join(" | "));
    if (found.length) await db.from("news_radar_events").insert(found.map((f, i) => ({ kind: f.kind, source: f.source, title: f.title, url: f.url, draft: f.kind === "rival" ? null : d[firstHand.indexOf(f)] || null })));
  }
  // 5. Missed emails: resend anything that failed earlier (kept in radar:email_backlog)
  const backlogPrev = state["radar:email_backlog"]?.items || [];
  let backlog = [...backlogPrev.filter((b) => !emailBacklog.includes(b)), ...emailBacklog].slice(-30);
  if (backlogPrev.length && mailConfigured()) {
    try {
      await mailer().sendMail({ from: { name: "IIM UG News Radar", address: "info@ipmcareer.com" }, to: TO,
        subject: `Radar alerts that failed to email earlier (${backlogPrev.length})`,
        html: `<div style="font-family:Arial,sans-serif;max-width:640px;"><p>These alerts could not be emailed when they were found. They are sent now.</p>${backlogPrev.map((b) => `<hr/><p style="color:#888;font-size:12px;">Found ${esc(b.at)}</p><p><b>${esc(b.subject)}</b></p>${b.html}`).join("")}</div>` });
      backlog = emailBacklog.slice();
    } catch (e) { emailError = emailError || String(e?.message || e).slice(0, 200); }
  }
  if (backlog.length || backlogPrev.length) await db.from("iimb_watch_state").upsert({ key: "radar:email_backlog", value: { items: backlog }, updated_at: iso });

  // 6. Daily "radar is running" email after 9 am IST, so a quiet day never hides a fault
  const ist = new Date(now + 5.5 * 36e5), today = ist.toISOString().slice(0, 10);
  if (ist.getUTCHours() >= 9 && state["radar:heartbeat"]?.day !== today && mailConfigured()) {
    const { count } = await db.from("news_radar_events").select("id", { count: "exact", head: true }).gte("created_at", new Date(now - DAY).toISOString());
    const failed = OFFICIAL.filter((pg, i) => !pages[i]).map((pg) => pg.name);
    try {
      await mailer().sendMail({ from: { name: "IIM UG News Radar", address: "info@ipmcareer.com" }, to: TO,
        subject: `Radar daily check: running, ${count || 0} alert${count === 1 ? "" : "s"} in the last 24 hours`,
        html: `<div style="font-family:Arial,sans-serif;max-width:640px;"><p>The IIM UG News Radar is running and checks ${OFFICIAL.length} official pages, ${NEWS_QUERIES.length} Google News searches and ${RIVAL_CHANNELS.length} YouTube channels every 10 minutes.</p><p>Alerts in the last 24 hours: <b>${count || 0}</b>. If something happens and no alert arrives, it was not on these sources: tell Claude which page to add.</p>${failed.length ? `<p style="color:#b91c1c;">Could not read right now: ${failed.map(esc).join(", ")}</p>` : `<p>All official pages read fine on this check.</p>`}</div>` });
      await db.from("iimb_watch_state").upsert({ key: "radar:heartbeat", value: { day: today }, updated_at: iso });
    } catch (e) { emailError = emailError || String(e?.message || e).slice(0, 200); }
  }

  const delivered = emailed || /:2\d\d/.test(wa);
  for (const row of pending) {
    if (found.length && !delivered) break; // keep old state: these items will be alerted on the next run
    await db.from("iimb_watch_state").upsert(row);
  }
  return res.status(200).json({ sources: OFFICIAL.length + NEWS_QUERIES.length + RIVAL_CHANNELS.length, pagesRead: pages.filter(Boolean).length, pagesFailed: OFFICIAL.filter((p, i) => !pages[i]).map((p) => p.id), baseline: baseline.length, found: found.map((f) => ({ kind: f.kind, source: f.source, title: f.title })), emailed, emailError, whatsapp: wa });
}
