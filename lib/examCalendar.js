// Official dates published IN ADVANCE (admit cards, exams, result lists). Many releases happen inside
// an applicant portal at a pre-announced time, so no public page changes when they go live: a page
// watcher cannot see them. The News Radar alerts on these dates instead:
//   - a heads-up at 6 pm IST the day before
//   - a "LIVE NOW" alert at the official time (or 7 am IST for an all-day event)
// Add an event ONLY from the official page, and keep the source link. Times are IST.
export const EXAM_CALENDAR = [
  // CHRIST University, Selection Process 2027 (checked 4 Dec 2026)
  { id: "christ27-et-admit", at: "2026-12-03T23:00", title: "CHRIST University 2027: Entrance Test admit card released", source: "https://christuniversity.in/admission/ugpg-selection-process-dates-2027" },
  { id: "christ27-et", at: "2026-12-05", title: "CHRIST University 2027: Entrance Test today (online, time on the e-admit card)", source: "https://christuniversity.in/admission/ugpg-selection-process-dates-2027" },
  { id: "christ27-nonet-admit", at: "2026-12-09T23:00", title: "CHRIST University 2027: Non-Entrance-Test programmes admit card released (SA, MP, PI)", source: "https://christuniversity.in/admission/ugpg-selection-process-dates-2027" },
  { id: "christ27-sa-mp-pi", at: "2026-12-11", title: "CHRIST University 2027: Skill Assessment, Micro Presentation and PI begin (11-13 Dec)", source: "https://christuniversity.in/admission/ugpg-selection-process-dates-2027" },
  { id: "christ27-final", at: "2026-12-21T22:00", title: "CHRIST University 2027: final selection list published", source: "https://christuniversity.in/admission/ugpg-selection-process-dates-2027" },
  // IIM Indore (announced 9 Nov 2026)
  { id: "ipmat27-indore-exam", at: "2027-04-24", title: "IPMAT Indore 2027 exam today (afternoon shift)", source: "https://iimidr.ac.in/programmes/academic-programmes/five-year-integrated-programme-in-management-ipm/ipm-admissions-details/" },
];

// IST wall-clock string -> epoch ms. "2026-12-05" = all day (alert at 07:00 IST).
export function istTime(at) {
  const full = at.length === 10 ? `${at}T07:00` : at;
  return Date.parse(`${full}:00+05:30`);
}

/** Events due now that were not alerted yet: [{ ev, kind: "now" | "tomorrow", key }]. */
export function dueEvents(now, sent = []) {
  const out = [];
  for (const ev of EXAM_CALENDAR) {
    const t = istTime(ev.at);
    const eve = Date.parse(`${ev.at.slice(0, 10)}T18:00:00+05:30`) - 864e5; // 6 pm IST the day before
    if (now >= t && now < t + 6 * 36e5) { if (!sent.includes(`${ev.id}:now`)) out.push({ ev, kind: "now", key: `${ev.id}:now` }); }
    else if (now >= eve && now < t && !sent.includes(`${ev.id}:tomorrow`)) out.push({ ev, kind: "tomorrow", key: `${ev.id}:tomorrow` });
  }
  return out;
}
