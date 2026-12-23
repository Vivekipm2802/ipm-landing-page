import Link from "next/link";
import CatSheetLanding from "../components/CatSheetLanding";
import s from "./CatPlanner.module.css";

const FAQS = [
  { q: "Is the CAT 2026 response sheet out?", a: "Yes. The CAT 2026 response sheet and provisional answer key were released on 3 December 2026 on iimcat.ac.in. The objection window ran from 8 to 10 December 2026, and the result came out on 23 December 2026." },
  { q: "How do I download the CAT 2026 response sheet?", a: "Log in at iimcat.ac.in with your CAT user ID and password and open the response sheet. It opens from the TCS iON server, so the address starts with https://cdn.digialm.com/ and ends with .html. Save the page, or copy that link." },
  { q: "How do I calculate my CAT score from the response sheet?", a: "Paste your response sheet link into the IPM Careers CAT score calculator. It reads every answer and applies the CAT marking scheme: +3 for a correct answer, -1 for a wrong MCQ and 0 for a wrong TITA or an unattempted question. You get VARC, DILR, QA and a total out of 204 in under a minute." },
  { q: "My response sheet opens inside the portal. How do I get the link?", a: "Press Ctrl + U to view the page source, search for digialm and copy the link that ends with .html. On a phone, use the browser's share or copy-link option on the response sheet page. If that fails, save the page and upload the file in the score calculator." },
  { q: "Is the score from the response sheet my final CAT score?", a: "No. It is your raw score. The IIMs normalise scores across the three slots and then work out percentiles, so the official scaled score and percentile can differ from the raw total." },
  { q: "What is in the CAT response sheet?", a: "Every question you saw, the option or answer you marked, and the question ID. It does not show the correct answer; that comes in the provisional answer key, usually released with the response sheet." },
];

export default function CatResponseSheet2026() {
  return (
    <CatSheetLanding
      path="/cat-response-sheet-2026"
      pageTitle="CAT Response Sheet 2026"
      seoTitle="CAT Response Sheet 2026 OUT: Download & Check Score in 1 Minute"
      seoDesc="CAT 2026 response sheet is out (3 Dec). How to download it from iimcat.ac.in, and paste the link to get VARC, DILR, QA and total out of 204, plus slot-wise averages from 350+ sheets."
      h1="CAT Response Sheet 2026"
      sub="It is out. Download it from iimcat.ac.in and turn it into your exact score in one minute."
      statusLine="CAT 2026 result is out (23 December). Response sheet released 3 December."
      alertTitle="Get an email when the final key and result are out"
      alertText="The response sheet is out now. We email you when the final answer key and the CAT 2026 result are released."
      keywords="CAT response sheet 2026, CAT 2026 response sheet, CAT response sheet release date, CAT response sheet download, how to download CAT response sheet, CAT response sheet link, CAT score from response sheet, CAT 2026 score calculator"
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

      <h2>CAT response sheet 2026: key dates</h2>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr><th>Event</th><th>CAT 2026</th><th>Last year (CAT 2025)</th></tr></thead>
          <tbody>
            <tr><td>Exam</td><td>29 Nov 2026</td><td>30 Nov 2025</td></tr>
            <tr><td>Response sheet + provisional answer key</td><td>3 Dec 2026</td><td>4 Dec 2025</td></tr>
            <tr><td>Objection window</td><td>8 to 10 Dec 2026</td><td>8 to 10 Dec 2025 (₹1,500 per question)</td></tr>
            <tr><td>Result</td><td>23 Dec 2026</td><td>24 Dec 2025</td></tr>
          </tbody>
        </table>
      </div>

      <h2>How to download the CAT 2026 response sheet</h2>
      <ol>
        <li>Go to iimcat.ac.in and log in with your CAT user ID and password.</li>
        <li>Open the response sheet link shown after login.</li>
        <li>The sheet opens from the TCS iON server; its address starts with <b>https://cdn.digialm.com/</b> and ends with <b>.html</b>.</li>
        <li>Copy that link and paste it in the box above, or save the page as HTML and upload it in the <Link href="/cat-score-calculator">score calculator</Link>.</li>
      </ol>

      <h2>CAT 2026 marking scheme</h2>
      <p>68 questions, 204 marks: VARC 24 questions (72 marks), DILR 22 (66) and QA 22 (66). A correct answer is +3, a wrong MCQ is -1, and a wrong TITA answer or an unattempted question is 0.</p>

      <h2>After the response sheet</h2>
      <p>Once you have your raw score, see what it could mean in percentile terms with the <Link href="/cat-percentile-predictor">CAT percentile predictor</Link> or the <Link href="/cat-percentile">marks vs percentile tables</Link>, check which IIMs your profile clears with the <Link href="/iim-call-predictor">IIM call predictor</Link>, and keep an eye on <Link href="/mba-application-forms">MBA form deadlines</Link>, as several close in December.</p>
    </CatSheetLanding>
  );
}
