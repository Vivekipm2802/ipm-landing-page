import Head from "next/head";
import Link from "next/link";
import { NextSeo } from "next-seo";
import AppShell from "../../components/AppShell";
import XatScorecard from "../../components/XatScorecard";
import styles from "../Response.module.css";
import ui from "../IimbUg.module.css";
import { scoreXat } from "../../lib/xatScoring";

export default function XatReport({ report }) {
  if (!report) {
    return (
      <AppShell activePage="/xat-score-calculator" pageTitle="XAT Report">
        <NextSeo title="Report not found | IPM Careers" noindex nofollow />
        <div className={styles.page}>
          <div className={ui.notFound}>
            <div style={{ fontSize: "2.5rem" }}>🔍</div>
            <h1 className={styles.formTitle} style={{ fontSize: "1.4rem", margin: "12px 0 6px" }}>Report not found</h1>
            <p className={styles.formSubtitle}>This link may be wrong or the report was removed.</p>
            <Link href="/xat-score-calculator" className={styles.actionBtnPrimary}>Calculate your XAT score</Link>
          </div>
        </div>
      </AppShell>
    );
  }
  const { name, result, examYear, rank, count } = report;
  const first = String(name || "Student").split(" ")[0];
  const nice = first === first.toUpperCase() ? first.charAt(0) + first.slice(1).toLowerCase() : first;
  const url = `https://register.ipmcareer.com/xat-report/${report.uid}`;
  const sec = result.sections;
  return (
    <AppShell activePage="/xat-score-calculator" pageTitle="XAT Report">
      <Head><link rel="icon" href="/favicon_ipm.svg" /></Head>
      <NextSeo
        title={`${nice}'s XAT ${examYear || ""} Scorecard: ${result.total}/${result.part1Max} | IPM Careers`}
        description={`XAT Part 1 score: VA & LR ${sec.VALR.score}, DM ${sec.DM.score}, QA & DI ${sec.QADI.score}, total ${result.total} after the skip penalty. GK ${result.gk.score}.`}
        noindex
        nofollow
        openGraph={{ url, title: `${nice} scored ${result.total} in XAT ${examYear || ""}`, description: "Check your own XAT score free with the IPM Careers XAT score calculator." }}
      />
      <div className={styles.page}>
        <div className={ui.reportWrap} style={{ paddingTop: "1.2rem" }}>
          <XatScorecard name={name} examYear={examYear} result={result} uid={report.uid} rank={rank} count={count} isReportPage />
        </div>
      </div>
    </AppShell>
  );
}

export async function getServerSideProps({ params, res }) {
  const uid = String(params?.uid || "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uid)) {
    res.statusCode = 404;
    return { props: { report: null } };
  }
  const { xatDb, loadXatKeys } = await import("../../lib/xatServer");
  let db;
  try { db = xatDb(); } catch { return { props: { report: null } }; }
  const { data, error } = await db.from("xat_responses").select("uid, exam_year, name, candidate_name, answers").eq("uid", uid).limit(1);
  if (error || !data || !data.length) {
    res.statusCode = 404;
    return { props: { report: null } };
  }
  const row = data[0];
  const stored = Array.isArray(row.answers) ? row.answers : [];
  // Re-score with the latest answer key so the link updates when XLRI releases it
  let keys = {};
  try { keys = await loadXatKeys(db, stored.map((a) => a.q), row.exam_year); } catch {}
  const result = scoreXat(stored.map((a) => ({ ...a, k: a.ks || "" })), keys, row.exam_year);

  let rank = null, count = null;
  try {
    const { data: st } = await db.rpc("xat_score_stats", { p_year: row.exam_year, p_score: result.total });
    if (st && st[0]) {
      count = Number(st[0].total_students) || null;
      rank = st[0].better_than_you != null ? Number(st[0].better_than_you) + 1 : null;
    }
  } catch {}
  res.setHeader("Cache-Control", "public, s-maxage=120, stale-while-revalidate=600");
  // Only public-safe fields leave the server. Never phone, email or XAT ID.
  return {
    props: {
      report: {
        uid: row.uid,
        examYear: row.exam_year || null,
        name: row.candidate_name || row.name || "Student",
        rank, count,
        result: {
          total: result.total, raw: result.raw, penalty: result.penalty, freeSkips: result.freeSkips, skippedPart1: result.skippedPart1,
          part1Max: result.part1Max, gk: result.gk, sections: result.sections,
          correct: result.correct, wrong: result.wrong, unattempted: result.unattempted, pendingKey: result.pendingKey,
          answers: result.answers.map(({ n, s, c, k, r, m }) => ({ n, s, c, k: r === "N" ? "" : k, r, m })),
        },
      },
    },
  };
}
