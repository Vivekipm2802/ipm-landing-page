// MBA college predictor: one percentile + category in, grouped colleges out.
// Sources: lib/iimCallData.js (IIM policies), lib/catCutoffs.js (cut-offs printed by colleges),
// lib/mbaForms.js (forms and dates). Nothing here estimates a cut-off a college has not published.
import { IIMS, evaluate } from "./iimCallData";
import { CAT_CUTOFFS, CITY } from "./catCutoffs";
import { MBA_FORMS, computeStatus } from "./mbaForms";
import { isPartner } from "./partnerLinks";

export const CITIES = ["Any", "Delhi NCR", "Mumbai", "Pune", "Bengaluru", "Chennai", "Hyderabad", "East", "Dehradun"];
export const cityMatch = (sel, txt) => {
  if (!sel || sel === "Any") return true;
  const t = String(txt || "").toLowerCase();
  if (sel === "Delhi NCR") return /delhi|noida|gurugram|gurgaon|ghaziabad/.test(t);
  if (sel === "Mumbai") return /mumbai|karjat/.test(t);
  if (sel === "East") return /kolkata|bhubaneswar|ranchi|dhanbad|guwahati|murshidabad/.test(t);
  if (sel === "Chennai") return /chennai|sri city|madurai/.test(t);
  return t.includes(sel.toLowerCase());
};

// Category cut-offs, only where the college itself prints them (see `detail` in catCutoffs.js)
const BY_CATEGORY = {
  "iit-ism": { GEN: 70, EWS: 63, OBC: 63, SC: 35, ST: 35, PWD: 35 },
  "nia-pune": { GEN: 75, EWS: 75, OBC: 70, SC: 70, ST: 70, PWD: 70 },
};
export const cutoffFor = (c, cat) => BY_CATEGORY[c.id]?.[cat] ?? c.cat;

const FORM_BY_ID = Object.fromEntries(MBA_FORMS.map((x) => [x.id, x]));
const LISTED = new Set(CAT_CUTOFFS.map((c) => c.id));
const BROAD = /\b(MAT|CMAT|ATMA|State CETs|MAH-CET|MH-CET|TANCET|TG-ICET|AMAT|KIITEE|UPESMET|CUET)\b/;
const isOpen = (st) => st.key === "open" || st.key === "closing";

export function predictColleges({ o, v = null, d = null, q = null, category = "GEN", gender = "male", city = "Any" }, now) {
  const profile = { category, gender, o, v, d, q, x: null, xii: null, ug: null, workex: 0 };
  const iims = IIMS.map((i) => evaluate(i, profile));
  // No overall minimum (IIM Shillong): can only be judged when all three sections are given
  const noSections = [v, d, q].some((x) => x == null);
  const unknown = iims.filter((r) => r.min.o == null && noSections);
  const known = iims.filter((r) => !unknown.includes(r));
  const aboveCall = known.filter((r) => r.status === "aboveCall");
  const eligible = known.filter((r) => ["comfortable", "clears", "belowCall"].includes(r.status)).sort((a, b) => (b.min.o || 0) - (a.min.o || 0));
  const nearIims = known.filter((r) => r.status === "below" && r.min.o != null && r.min.o > o && r.min.o - o <= 6);
  const sectionShort = known.filter((r) => r.status === "below" && (r.min.o == null || o >= r.min.o));

  const cut = CAT_CUTOFFS.map((c) => ({ ...c, need: cutoffFor(c, category), form: FORM_BY_ID[c.id] || null, st: FORM_BY_ID[c.id] ? computeStatus(FORM_BY_ID[c.id], now) : null }));
  const clear = cut.filter((c) => (c.need != null ? o >= c.need : q != null && q >= (c.sectional?.QA ?? 101))).sort((a, b) => (b.need ?? 0) - (a.need ?? 0));
  const near = cut.filter((c) => c.need != null && c.need > o && c.need - o <= 10).sort((a, b) => a.need - b.need);

  const rank = (x) => (isPartner(x.ref) ? 0 : 1);
  const noCut = MBA_FORMS
    .filter((x) => (x.type === "bschool" || x.type === "iit") && !LISTED.has(x.id) && (isPartner(x.ref) || /\bCAT\b/.test((x.exams || []).join(" "))))
    .map((x) => ({ ...x, city: CITY[x.id] || x.name, st: computeStatus(x, now) }))
    .filter((x) => isOpen(x.st));
  const flexible = noCut.filter((x) => isPartner(x.ref) || BROAD.test((x.exams || []).join(" "))).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  const reach = noCut.filter((x) => !flexible.includes(x)).sort((a, b) => String(a.deadline || "9999").localeCompare(String(b.deadline || "9999")));

  const inCity = (x) => cityMatch(city, x.city);
  return {
    aboveCall, eligible, nearIims, sectionShort, unknown,
    clear: clear.filter(inCity), near: near.filter(inCity),
    flexible: flexible.filter(inCity), reach: reach.filter(inCity),
    iimCount: aboveCall.length + eligible.length,
  };
}
