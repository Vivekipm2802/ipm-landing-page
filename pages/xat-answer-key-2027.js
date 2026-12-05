import Link from "next/link";
import CatSheetLanding from "../components/CatSheetLanding";
import s from "./CatPlanner.module.css";

const FAQS = [
  { q: "When will the XAT 2027 answer key be released?", a: "XLRI has not announced the date. Last year the XAT 2026 provisional answer key came out on 9 January 2026, five days after the exam, with a short objection window. XAT 2027 is on 3 January 2027, so expect the key in the second week of January 2027 on xatonline.in." },
  { q: "How do I check my score with the XAT answer key?", a: "Paste your XAT 2027 response sheet link into the IPM Careers XAT score calculator. It matches every answer against the key and applies the XAT 2027 marking scheme, including the skip penalty after 12 unanswered Part 1 questions." },
  { q: "What is the XAT 2027 marking scheme?", a: "Part 1: +1 correct, −0.25 wrong, and −0.10 for every unanswered question after the first 12. Part 2 (GK): +1 correct, no negative marking. GK is not used for the XAT percentile." },
  { q: "Can I challenge the XAT answer key?", a: "Yes. XLRI opens an objection window after the provisional key. For XAT 2026 the window opened on 9 January 2026; the official page did not list a fixed closing date, so check xatonline.in as soon as the key is out." },
  { q: "What happens if the answer key changes?", a: "Your saved XAT report on IPM Careers re-scores itself with the latest key, so you do not need to check again." },
];

export default function XatAnswerKey2027() {
  return (
    <CatSheetLanding
      exam="XAT"
      calcPath="/xat-score-calculator"
      calcName="XAT 2027 Score Calculator"
      ctaText="Check my XAT score"
      fineText="Free. VA & LR, DM, QA & DI and GK marks with the new 12-skip rule."
      path="/xat-answer-key-2027"
      pageTitle="XAT Answer Key 2027"
      seoTitle="XAT Answer Key 2027: Release Date, Objections & Score Check"
      seoDesc="XAT 2027 answer key: expected date, how objections work, the revised marking scheme (12 free skips) and a free calculator that scores your XAT response sheet."
      h1="XAT Answer Key 2027"
      sub="When the key comes out, how objections work, and your score checked against it in one minute."
      statusLine="XAT 2027 exam: 3 Jan 2027 · Answer key expected in January"
      alertTitle="Get an email the minute the XAT answer key is out"
      alertText="We'll email you as soon as XLRI releases the XAT 2027 response sheet and answer key, with a 1-minute score check, then the result."
      keywords="XAT answer key 2027, XAT 2027 answer key, XAT answer key release date, XAT provisional answer key, XAT answer key objection, XAT marking scheme 2027, XAT score calculator"
      faqs={FAQS}
      nextLinks={<p style={{ marginTop: 24 }}>Next: <Link href="/xat-score-calculator">XAT score calculator</Link> · <Link href="/xat-response-sheet-2027">XAT response sheet 2027</Link> · <Link href="/mba-application-forms">MBA forms and deadlines</Link> · <Link href="/cat-score-calculator">CAT score calculator</Link></p>}
    >
      <h2>XAT answer key 2027: key dates</h2>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr><th>Event</th><th>XAT 2027</th><th>Last year (XAT 2026)</th></tr></thead>
          <tbody>
            <tr><td>Exam</td><td>3 Jan 2027</td><td>4 Jan 2026</td></tr>
            <tr><td>Response sheet</td><td>Expected first week of Jan 2027</td><td>6 Jan 2026</td></tr>
            <tr><td>Provisional answer key and objections</td><td>Expected Jan 2027</td><td>9 Jan 2026</td></tr>
            <tr><td>Result</td><td>Last week of Jan 2027 (XLRI)</td><td>16 Jan 2026</td></tr>
          </tbody>
        </table>
      </div>
      <h2>XAT 2027 marking scheme (revised)</h2>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr><th>Part</th><th>Correct</th><th>Wrong</th><th>Unattempted</th></tr></thead>
          <tbody>
            <tr><td>Part 1: VA &amp; LR, DM, QA &amp; DI</td><td>+1</td><td>−0.25</td><td>First 12 free, then −0.10 each</td></tr>
            <tr><td>Part 2: General Knowledge</td><td>+1</td><td>0</td><td>0</td></tr>
          </tbody>
        </table>
      </div>
      <p>Up to XAT 2026 only 8 questions could be left unanswered without a penalty. Example: 40 correct, 12 wrong and 23 unanswered gives 40 − 3 − 0.10 × 11 = <strong>35.9</strong>. <Link href="/xat-score-calculator">Calculate yours</Link>.</p>
    </CatSheetLanding>
  );
}
