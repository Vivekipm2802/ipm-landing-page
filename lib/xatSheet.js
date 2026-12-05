// ═══════════════════════════════════════════════════════════════════
// XAT response sheet parser (server only: uses cheerio).
// The XAT response sheet is a TCS iON page on cdn*.digialm.com:
//   .main-info-pnl   XAT ID, Candidate Name, TC Name
//   .section-cntnr   one per section, label in .section-lbl
//   .question-pnl    one per question
//     .menu-tbl      Question ID / Option 1-5 ID / Status / Chosen Option (a letter A-E)
//     .questionRowTbl  options "A. ..." to "E. ..."; .rightAns (with a tick image) marks the
//                      correct option when the sheet carries the key
// The candidate's XAT ID is read but never stored.
// ═══════════════════════════════════════════════════════════════════
import cheerio from "cheerio";
import { sectionFromLabel, sectionByIndex, TOTAL_QUESTIONS, EXAM_YEAR } from "./xatScoring";

const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();
const squash = (s) => clean(s).toLowerCase().replace(/[^a-z0-9]/g, "");
const blank = (v) => {
  const t = clean(v);
  return !t || t === "--" || t === "-" || /^not\s*answered$/i.test(t) ? "" : t;
};
const letterOf = (t) => {
  const m = clean(t).match(/^\(?([A-Ea-e])[\).:\s]/) || clean(t).match(/^([A-Ea-e])$/);
  return m ? m[1].toUpperCase() : "";
};

export function parseXatSheet(html) {
  const $ = cheerio.load(html);
  const panels = $(".question-pnl");
  if (panels.length === 0) {
    return { error: "We could not find any questions on this page. Use the XAT response sheet link (it ends with .html), or save that page and upload the file." };
  }

  const info = {};
  $(".main-info-pnl td").each(function () {
    const label = squash($(this).text());
    const value = clean($(this).next("td").text());
    if (!value) return;
    if (!info.name && (label.includes("candidatename") || label.includes("participantname"))) info.name = value;
    else if (!info.centre && (label === "tcname" || label.includes("testcentre") || label.includes("testcenter"))) info.centre = value;
    else if (!info.testDate && label.includes("testdate")) info.testDate = value;
  });

  // Exam year: the sheet's image folder carries a millisecond timestamp from when the sheet was generated
  let year = null;
  const ts = html.match(/adcimages\/(1\d{12})\//);
  if (ts) {
    const d = new Date(Number(ts[1]));
    if (!isNaN(d.getTime())) year = d.getUTCMonth() <= 5 ? d.getUTCFullYear() : d.getUTCFullYear() + 1;
  }
  if (!year) { const m = String(info.testDate || "").match(/(20\d{2})/); if (m) year = Number(m[1]); }

  const labels = [];
  panels.each(function () {
    const box = $(this).closest(".section-cntnr");
    labels.push(sectionFromLabel(box.length ? box.find(".section-lbl").first().text() : ""));
  });
  const useLabels = labels.every(Boolean);

  const answers = [];
  panels.each(function (i) {
    const panel = $(this);
    const menu = panel.find(".menu-tbl");
    const row = panel.find(".questionRowTbl");
    const menuVal = (want) => {
      let out = "";
      menu.find("td").each(function () {
        if (out) return;
        if (squash($(this).text()).startsWith(want)) out = clean($(this).next("td").text());
      });
      return out;
    };

    const qid = menuVal("questionid").replace(/[^\w-]/g, "");
    const chosenRaw = blank(menuVal("chosenoption"));
    const chosen = letterOf(chosenRaw) || (/^[1-5]$/.test(chosenRaw) ? "ABCDE"[Number(chosenRaw) - 1] : "");
    const optionIds = [1, 2, 3, 4, 5].map((n) => menuVal(`option${n}id`).replace(/[^\w-]/g, "")).filter(Boolean);

    let key = "";
    let t = clean(row.find(".rightAns").first().text());
    if (!t) {
      const tick = row.find('img[src*="tick"]').first();
      if (tick.length) t = clean(tick.parent().text());
    }
    key = letterOf(t);

    answers.push({
      n: i + 1,
      s: useLabels ? labels[i] : sectionByIndex(i),
      q: qid,
      c: chosen,
      o: optionIds,
      k: key,
    });
  });

  const warnings = [];
  if (answers.length !== TOTAL_QUESTIONS) {
    warnings.push(`We found ${answers.length} questions instead of ${TOTAL_QUESTIONS}. Your score is worked out on what we found.`);
  }
  if (!useLabels) warnings.push("Section names were not readable, so sections were assigned by question order.");

  return {
    candidate: {
      name: info.name || "",
      centre: info.centre || "",
      testDate: info.testDate || "",
      year: year || EXAM_YEAR,
    },
    answers,
    warnings,
  };
}
