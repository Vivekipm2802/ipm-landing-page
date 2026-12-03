import Link from "next/link";
import CatSheetLanding from "../components/CatSheetLanding";
import s from "./CatPlanner.module.css";

const FAQS = [
  { q: "Is the CAT 2026 answer key out?", a: "Yes. The CAT 2026 provisional answer key was released with the response sheet on 3 December 2026 on iimcat.ac.in. Objections can be raised from 8 to 10 December 2026. Last year the key came out on 4 December 2025." },
  { q: "How do I check my score with the CAT answer key?", a: "Paste your CAT 2026 response sheet link into the IPM Careers score calculator. It matches every answer against the answer key and gives your VARC, DILR, QA and total out of 204, with correct, wrong and unattempted counts." },
  { q: "What happens if the answer key changes after objections?", a: "Your saved report link on IPM Careers re-scores itself with the final official key once it is released, so you do not need to check again." },
  { q: "How do I raise an objection to the CAT answer key?", a: "Objections are raised on the CAT website during the window announced with the provisional key. For CAT 2025 the window ran from 8 to 10 December 2025 and the fee was ₹1,500 per question, refunded only if the objection was accepted. Check the CAT 2026 notice for this year's dates and fee." },
  { q: "Does the answer key give my percentile?", a: "No. The answer key only tells you which answers are correct, so you can work out your raw score. Percentiles come with the result, after the IIMs normalise scores across slots. For an estimate, use the CAT percentile predictor." },
  { q: "Is there negative marking for TITA questions?", a: "No. A wrong TITA (type in the answer) question gets 0. Only a wrong MCQ costs 1 mark." },
];

export default function CatAnswerKey2026() {
  return (
    <CatSheetLanding
      path="/cat-answer-key-2026"
      pageTitle="CAT Answer Key 2026"
      seoTitle="CAT Answer Key 2026 OUT: Check Your Score Slot-wise in 1 Minute"
      seoDesc="CAT 2026 provisional answer key is out (3 Dec). Paste your response sheet link to check VARC, DILR, QA and total out of 204, plus slot-wise averages from 350+ sheets. Objections 8 to 10 Dec."
      h1="CAT Answer Key 2026"
      sub="The provisional key is out. Check your score against it in one minute, and see how your slot scored."
      statusLine="OUT NOW: released 3 December 2026 with the response sheet. Objections: 8 to 10 Dec."
      alertTitle="Get an email when the final key and result are out"
      alertText="The provisional key is out now. We email you when the final answer key and the CAT 2026 result are released."
      keywords="CAT answer key 2026, CAT 2026 answer key, CAT answer key release date, CAT provisional answer key, CAT answer key objection, CAT 2026 answer key slot 1, CAT 2026 answer key slot 2, CAT 2026 answer key slot 3, CAT score calculator"
      faqs={FAQS}
    >
      <h2>CAT 2026 slot-wise scores so far</h2>
      <p>Raw scores out of 204 from 344 CAT 2026 response sheets checked on the IPM Careers calculator on 3 December 2026 (as of 10:45 PM). These are students who chose to check here, not an official sample, so treat them as a guide to how each slot went.</p>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr><th>Slot</th><th>Sheets</th><th>Average</th><th>Median</th><th>Top 10% scored</th><th>Highest</th><th>Avg VARC / DILR / QA</th></tr></thead>
          <tbody>
            <tr><td>Slot 1</td><td>111</td><td>28</td><td>22</td><td>55+</td><td>114</td><td>9.9 / 10.2 / 8.3</td></tr>
            <tr><td>Slot 2</td><td>93</td><td>32</td><td>31</td><td>61+</td><td>82</td><td>14.0 / 8.7 / 9.2</td></tr>
            <tr><td>Slot 3</td><td>140</td><td>37</td><td>35</td><td>69+</td><td>111</td><td>14.8 / 10.2 / 12.4</td></tr>
          </tbody>
        </table>
      </div>
      <p>Slot 1 scored lowest on average, so if you wrote Slot 1, a lower raw score may still convert to a good percentile after the IIMs normalise scores across slots. <Link href="/cat-score-calculator">Check your own score and rank in your slot →</Link></p>

      <h2>CAT answer key 2026: key dates</h2>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr><th>Event</th><th>CAT 2026</th><th>Last year (CAT 2025)</th></tr></thead>
          <tbody>
            <tr><td>Exam</td><td>29 Nov 2026</td><td>30 Nov 2025</td></tr>
            <tr><td>Provisional answer key + response sheet</td><td>3 Dec 2026</td><td>4 Dec 2025</td></tr>
            <tr><td>Objection window</td><td>8 to 10 Dec 2026</td><td>8 to 10 Dec 2025 (₹1,500 per question)</td></tr>
            <tr><td>Final answer key and result</td><td>Awaited</td><td>December 2025</td></tr>
          </tbody>
        </table>
      </div>

      <h2>How the CAT answer key works</h2>
      <p>The IIMs first publish a provisional answer key, slot by slot, together with each candidate's response sheet. Candidates can challenge any answer during the objection window. After reviewing the objections, the IIMs fix the final key, which is used for the result. Questions can be dropped or have their answers changed at this stage.</p>

      <h2>Check your score against the key</h2>
      <p>You do not need to tally answers by hand. Paste your response sheet link in the box above and the <Link href="/cat-score-calculator">CAT score calculator</Link> applies the key: +3 for each correct answer, -1 for each wrong MCQ and 0 for a wrong TITA or an unattempted question. Your report link updates on its own when the final key is out.</p>

      <h2>After the answer key</h2>
      <p>Estimate your percentile with the <Link href="/cat-percentile-predictor">CAT percentile predictor</Link>, check which IIMs your profile clears with the <Link href="/iim-call-predictor">IIM call predictor</Link>, and do not miss <Link href="/mba-application-forms">MBA forms that close in December</Link>.</p>
    </CatSheetLanding>
  );
}
