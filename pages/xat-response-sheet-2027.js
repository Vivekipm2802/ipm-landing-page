import Link from "next/link";
import CatSheetLanding from "../components/CatSheetLanding";
import s from "./CatPlanner.module.css";

const FAQS = [
  { q: "When will the XAT 2027 response sheet be released?", a: "XLRI has not announced the date. XAT 2027 is on 3 January 2027. Last year the XAT 2026 response sheet came out on 6 January 2026, two days after the exam on 4 January, so expect the XAT 2027 response sheet in the first week of January 2027 on xatonline.in." },
  { q: "How do I download the XAT response sheet?", a: "Log in at xatonline.in with your XAT ID and password and open the response sheet. It opens as a page on the TCS iON server (the link starts with https://cdn3.digialm.com/ and ends with .html). Save it with Ctrl+S, or copy the link to check your score." },
  { q: "How do I calculate my XAT score from the response sheet?", a: "Paste the response sheet link into the IPM Careers XAT score calculator. It applies the XAT 2027 marking scheme (+1 correct, −0.25 wrong, −0.10 for every Part 1 question left unanswered after the first 12) and shows your VA & LR, DM, QA & DI and GK marks." },
  { q: "Does the XAT response sheet show the correct answers?", a: "The XAT 2026 response sheet marked the correct option for each question with a tick. If the XAT 2027 sheet comes out before the answer key, the calculator saves your attempts and your report updates once the key is released." },
  { q: "What does the XAT response sheet contain?", a: "Every question with its Question ID and Option IDs, whether you answered it, and the option you chose (A to E), section by section: Quantitative Aptitude & Data Interpretation, Decision Making, Verbal Ability & Logical Reasoning and General Knowledge." },
  { q: "Is GK counted in the XAT score?", a: "GK (Part 2) has no negative marking and is not used for the XAT percentile or cut-offs; XLRI uses it only in its own final selection. The calculator shows it separately." },
];

export default function XatResponseSheet2027() {
  return (
    <CatSheetLanding
      exam="XAT"
      calcPath="/xat-score-calculator"
      calcName="XAT 2027 Score Calculator"
      ctaText="Check my XAT score"
      fineText="Free. VA & LR, DM, QA & DI and GK marks with the new 12-skip rule."
      path="/xat-response-sheet-2027"
      pageTitle="XAT Response Sheet 2027"
      seoTitle="XAT Response Sheet 2027: Release Date, Download & Score"
      seoDesc="XAT 2027 response sheet: expected release date (last year 2 days after the exam), how to download it from xatonline.in, and a free calculator for your exact XAT score."
      h1="XAT Response Sheet 2027"
      sub="When it comes out, how to download it, and how to turn it into your exact XAT score in one minute."
      statusLine="XAT 2027 exam: 3 Jan 2027 · Response sheet expected in the first week of January"
      alertTitle="Get an email the minute the XAT response sheet is out"
      alertText="We'll email you as soon as XLRI releases the XAT 2027 response sheet, with a 1-minute score check, then the answer key and result."
      keywords="XAT response sheet 2027, XAT 2027 response sheet, XAT response sheet release date, XAT response sheet download, XAT score calculator, XAT 2027 score calculator, XAT answer key 2027"
      faqs={FAQS}
      nextLinks={<p style={{ marginTop: 24 }}>Next: <Link href="/xat-score-calculator">XAT score calculator</Link> · <Link href="/xat-answer-key-2027">XAT answer key 2027</Link> · <Link href="/mba-application-forms">MBA forms and deadlines</Link> · <Link href="/cat-score-calculator">CAT score calculator</Link></p>}
    >
      <h2>XAT response sheet 2027: key dates</h2>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr><th>Event</th><th>XAT 2027</th><th>Last year (XAT 2026)</th></tr></thead>
          <tbody>
            <tr><td>Exam</td><td>3 Jan 2027, 2 to 5 pm</td><td>4 Jan 2026</td></tr>
            <tr><td>Response sheet</td><td>Expected first week of Jan 2027</td><td>6 Jan 2026</td></tr>
            <tr><td>Provisional answer key</td><td>Expected Jan 2027</td><td>9 Jan 2026</td></tr>
            <tr><td>Result</td><td>Last week of Jan 2027 (XLRI)</td><td>16 Jan 2026</td></tr>
          </tbody>
        </table>
      </div>
      <h2>How to check your XAT score from the response sheet</h2>
      <p>Copy the response sheet link and paste it into the <Link href="/xat-score-calculator">XAT 2027 score calculator</Link>. It reads all 95 questions and applies the XAT 2027 marking scheme:</p>
      <ul>
        <li><strong>Part 1</strong> (VA &amp; LR, DM, QA &amp; DI): +1 correct, −0.25 wrong, and −0.10 for each question left unanswered after the first 12 (up from 8 last year).</li>
        <li><strong>Part 2</strong> (GK): +1 correct, no negative marking, not used for the percentile.</li>
      </ul>
      <p>You get section-wise marks, the skip penalty, your rank among students who checked here and a report link you can share.</p>
    </CatSheetLanding>
  );
}
