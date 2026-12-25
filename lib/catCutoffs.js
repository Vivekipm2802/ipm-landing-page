// ═══════════════════════════════════════════════════════════════════
// MBA colleges by CAT percentile (used by /mba-colleges-by-cat-percentile and the 50/60/70 pages)
// Only numbers printed on each college's OWN official website or brochure. Checked 14 Dec 2026.
// Research notes and quotes: crm-work/research/cat-percentile-cutoffs.json (51 colleges checked,
// 41 do not publish a CAT number and are deliberately left out of this list).
//
// kind: "min"       eligibility minimum (you cannot be considered below it)
//       "shortlist" last cycle's shortlisting cut-off (can move this year)
//       "preferred" the college calls it a suggested / preferred score; it also has its own test
//       "skip-test" scoring this lets you skip the college's own test; below it you can still take that test
//       "sectional" no overall minimum, only a section minimum
// ═══════════════════════════════════════════════════════════════════

export const CUTOFFS_CHECKED_ON = "14 Dec 2026";

export const CAT_CUTOFFS = [
  {
    id: "upes-mba", ref: "upes", name: "UPES School of Business, Dehradun", city: "Dehradun", cat: 50, kind: "skip-test", intake: "current admissions page",
    detail: "CAT/XAT 50 percentile or above skips UPESMET and goes straight to interview. Below 50 you can still apply through UPESMET.",
    other: "MAT/CMAT 70 percentile, NMAT 120, GMAT 400, CUET-PG",
    source: "https://www.upes.ac.in/admissions/mba",
  },
  {
    id: "xiss", name: "XISS Ranchi", city: "Ranchi", cat: 25, kind: "shortlist", intake: "2027-29",
    detail: "Cut-off for the GD-PI call, by programme (General / Reserved): Rural Management 25 / 20, Marketing 35 / 30, Finance 35 / 30, HR 60 / 45. XISS says these may be revised.",
    other: "XAT same as CAT; CMAT higher (35 to 70 by programme)",
    source: "https://xiss.ac.in/admission/",
  },
  {
    id: "christ-university", name: "Christ University, Bengaluru (MBA)", city: "Bengaluru", cat: 60, kind: "min", intake: "2027-29",
    detail: "Minimum to be eligible. Christ says the score is only an eligibility criterion and has no bearing on selection after that.",
    other: "CMAT, XAT and ATMA 60 percentile, MAT 600, GMAT 450, GRE 295",
    source: "https://christuniversity.in/admission/mba-eligibility-2027",
  },
  {
    id: "ifmr-krea", name: "IFMR GSB, Krea University", city: "Sri City / Chennai", cat: 70, kind: "min", intake: "2027-29",
    detail: "Minimum 70 percentile in CAT 2025 or CAT 2026.",
    other: "XAT 70 percentile, NMAT 210, GMAT 525, GRE 310",
    source: "https://ifmrgsbadmissions.krea.edu.in/ifmr-mba-programme-applynow",
  },
  {
    id: "atlas-isme", ref: "atlas", name: "ATLAS ISME, Mumbai", city: "Mumbai", cat: 70, kind: "preferred", intake: "2027-29",
    detail: "ATLAS calls 70 a suggested cut-off for preferred scores. It also runs its own ATLAS Aptitude Test, so this is not a hard bar.",
    other: "XAT 70 percentile, NMAT 200, state CET 80 percentile; also GMAT, MAT, CMAT, ATMA",
    source: "https://atlasuniversity.edu.in/schools/isme/admissions/postgraduate/admissions-mba-master-of-business-administration",
  },
  {
    id: "welingkar", name: "Welingkar (WeSchool), Mumbai & Bengaluru", city: "Mumbai", cat: 70, kind: "shortlist", intake: "2026-28",
    detail: "Last cycle's cut-off by programme: 70 for Healthcare and Rural Management (Mumbai) and Business Design & Innovation (Bengaluru), 75 for Retail, Media & Entertainment and Business Design, 80 for the flagship Mumbai PGDM.",
    other: "CMAT and ATMA cut-offs 70 to 85 by programme",
    source: "https://www.welingkar.org/pgdm/assets/pdf/Entrance_test_jan_2026.pdf",
  },
  {
    id: "iit-ism", name: "IIT (ISM) Dhanbad (MBA)", city: "Dhanbad", cat: 70, kind: "shortlist", intake: "2026-28",
    detail: "Last cycle's interview shortlist cut-off: General 70, OBC-NCL and EWS 63, SC, ST and PwD 35.",
    other: "CAT only",
    source: "https://www.iitism.ac.in/storage/files/mba-admission-summary-2026-2027.pdf",
  },
  {
    id: "nia-pune", name: "National Insurance Academy (NIA), Pune", city: "Pune", cat: 75, kind: "min", intake: "2027-29",
    detail: "Qualifying minimum: General and EWS 75, NC-OBC, SC, ST and PwD 70.",
    other: "XAT 80 (75 reserved), CMAT 95 (90 reserved)",
    source: "https://pgdm.niapune.org.in/admissions/Information%20Brochure%20PGDM%20Batch%202027-29.pdf",
  },
  {
    id: "nirma", name: "Institute of Management, Nirma University", city: "Ahmedabad", cat: 81, kind: "shortlist", intake: "2026-28",
    detail: "Nirma lists 81 percentile as its MBA cut-off for 2026.",
    other: "CAT (GMAT for NRI/foreign applicants)",
    source: "https://admissions.nirmauni.ac.in/mba.html",
  },
  {
    id: "iit-guwahati", name: "IIT Guwahati, School of Business (MBA)", city: "Guwahati", cat: null, sectional: { QA: 60 }, kind: "sectional", intake: "2026-28",
    detail: "No overall CAT minimum. You need 60 percentile or above in the Quant (QA) section.",
    other: "CAT only",
    source: "https://iitg.ac.in/acad/admission/master/MBA_Selection_Process.pdf",
  },
];

export const KIND_LABEL = {
  min: "Minimum to apply",
  shortlist: "Last year's cut-off",
  preferred: "Preferred score",
  "skip-test": "Skips own test",
  sectional: "Section minimum",
};

// Cities for the MBA forms list (only the colleges these pages can show)
export const CITY = {
  "xim": "Bhubaneswar", "imt": "Ghaziabad", "kjsim": "Mumbai", "bimtech": "Greater Noida", "jaipuria": "Noida / Lucknow / Jaipur / Indore",
  "xiss": "Ranchi", "welingkar": "Mumbai", "imi-kolkata": "Kolkata", "xime": "Bengaluru / Chennai / Kochi", "ifmr-krea": "Sri City",
  "nia-pune": "Pune", "imi-bhubaneswar": "Bhubaneswar", "ksom-kiit": "Bhubaneswar", "christ-university": "Bengaluru", "alliance": "Bengaluru",
  "aim-delhi": "New Delhi", "itm-navi-mumbai": "Navi Mumbai", "atlas-isme": "Mumbai", "dbs-global": "Dehradun", "upes-mba": "Dehradun",
  "gibs-blr": "Bengaluru", "fbbs-ggn": "Gurugram", "scaler-ssb": "Bengaluru", "lexicon-mile": "Pune", "isms-pune": "Pune", "universal-ai": "Karjat (Mumbai)",
  "imperial-pune": "Pune", "tsm-madurai": "Madurai", "empi": "New Delhi", "ipe-hyderabad": "Hyderabad", "dpu-gbsrc": "Pune",
  "amity-noida": "Noida", "crescent": "Chennai", "jkbs": "Gurugram", "fiib": "New Delhi", "lloyd": "Greater Noida", "vpsm": "Navi Mumbai",
};

export const BANDS = [50, 60, 70];
export const bandPath = (b) => `/mba-colleges-for-${b}-percentile-in-cat`;
export const FINDER_PATH = "/mba-colleges-by-cat-percentile";

// Split the official list for a percentile p
export function cutoffsFor(p) {
  const v = Number(p);
  const ok = [], near = [];
  for (const c of CAT_CUTOFFS) {
    if (c.cat == null) { ok.push(c); continue; } // section-only rule: show with its note
    if (c.cat <= v) ok.push(c);
    else if (c.cat - v <= 12) near.push(c);
  }
  ok.sort((a, b) => (b.cat ?? 0) - (a.cat ?? 0));
  near.sort((a, b) => a.cat - b.cat);
  return { ok, near };
}
