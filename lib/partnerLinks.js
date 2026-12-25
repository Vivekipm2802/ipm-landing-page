// Referral apply links, kept in one place. Pages link to /go/<slug>?src=<where>, which logs the click
// (table partner_clicks, no personal data) and sends the student to the exact link below, unchanged.
// Never edit a URL here without the school sending a new one: the query string is how they credit us.

export const SITE = "https://register.ipmcareer.com";

export const PARTNER_LINKS = {
  // MBA (2027 intake)
  atlas: { name: "ATLAS ISME, Mumbai (MBA)", url: "https://www.atlasuniversity.edu.in/applicationform/admissions/9900036" },
  dbs: { name: "DBS Global University, Dehradun (MBA)", url: "https://bit.ly/40Jb8pM" },
  itm: { name: "ITM Business School, Navi Mumbai (MBA iConnect)", url: "https://sh.itm.edu/35" },
  upes: { name: "UPES School of Business, Dehradun (MBA)", url: "https://admission.upes.ac.in/Login?BCode=ysApp0gAXIDFHAhVkG75bw%3D%3D" },
  // MBA / PGDM 2027, links and codes sent on 28 Nov 2026 (credited to Guru Mantra / IMC)
  gibs: { name: "GIBS Business School, Bangalore (PGDM & MBA)", url: "https://gibsly.in/guruma", coupon: "GIBSIMC2933", couponText: "₹250 off the application fee", tip: false },
  isms: { name: "ISMS Pune (PGDM)", url: "https://ismspune.in/portal/register.html", coupon: "ISMS718ON", couponText: "use it while applying", tip: false },
  lexicon: { name: "Lexicon MILE, Pune (PGDM)", url: "https://admissions.lexiconmile.com/?utm_source=Gurumantra", coupon: "LXEB543", couponText: "50% off the application fee", tip: false },
  uaiu: { name: "Universal AI University, Karjat (MBA / PGDM)", url: "https://admissions.universalai.in/?utm_source=Tanvi%20Gaur&utm_medium=Guru%20Mantra&utm_campaign=Guru%20Mantra", tip: false },
  // First Bridge Business School, Gurugram (PGDM / PGDM-X 2027): links, code and offer sent by FBBS on 7 Dec 2026
  fbbs: { name: "First Bridge Business School, Gurugram (PGDM)", url: "https://www.fbbs.ac.in/admission/application-form?source=16", coupon: "FBBSGURU123", couponText: "₹500 off: ₹1,000 instead of ₹1,500", tip: false, interstitial: true, school: "First Bridge Business School", offLine: "₹500 off the application fee" },
  "fbbs-enquiry": { name: "First Bridge Business School: request a call back", url: "https://www.fbbs.ac.in/enquiry?source=16", tip: false },
  // Scaler School of Business, Bengaluru (PGP-MT 2027): link sent on 25 Dec 2026 (utm_campaign=edunextpartnership, p036)
  scaler: { name: "Scaler School of Business, Bengaluru (PGP in Management & Tech)", url: "https://bit.ly/4fQ3Ybl", tip: false },
  imperial: { name: "Imperial School of Business, Pune (PGDM)", url: "https://admissions.imperialbschool.com/pgdm-application-form?utm_source=IMPERIAL115&utm_medium=partnerreferral&utm_campaign=Gurumantra", coupon: "IMPERIAL115", couponText: "source code", tip: false },
  // UG (2027 intake). New links sent by Masters' Union on 16 Dec 2026 (replace the 26 Nov IPM_Kanpur links).
  // Discount code UGIPO is unchanged (see lib/muUg.js)
  "mu-tbm": { name: "Masters' Union UG: Technology & Business Management", url: "https://mastersunion.org/ug-technology-and-business-management?utm_source=IPMOnline&utm_medium=Whatsapp&utm_campaign=Invite" },
  "mu-psm": { name: "Masters' Union UG: Psychology & Marketing", url: "https://mastersunion.org/ug-psychology-and-marketing?utm_source=IPMOnline&utm_medium=Whatsapp&utm_campaign=Invite" },
  "mu-fne": { name: "Masters' Union UG: Finance & Economics", url: "https://mastersunion.org/ug-finance-and-economics?utm_source=IPMOnline&utm_medium=Whatsapp&utm_campaign=Invite" },
  "mu-dsai": { name: "Masters' Union UG: Data Science & AI", url: "https://mastersunion.org/ug-data-science-and-artificial-intelligence?utm_source=IPMOnline&utm_medium=Whatsapp&utm_campaign=Invite" },
  "mu-robotics": { name: "Masters' Union UG: Robotics & AI", url: "https://robotics.mastersunion.org/?utm_source=IPMOnline&utm_medium=Whatsapp&utm_campaign=Invite" },
  "mu-csai": { name: "Masters' Union UG: Computer Science & AI", url: "https://csai.mastersunion.org/?utm_source=IPMOnline&utm_medium=Whatsapp&utm_campaign=Invite" },
  "mu-biotech": { name: "Masters' Union UG: Bioscience & AI", url: "https://biotech.mastersunion.org/?utm_source=IPMOnline&utm_medium=Whatsapp&utm_campaign=Invite" },
};

export const isPartner = (slug) => Boolean(slug && PARTNER_LINKS[slug]);

// Discount / source code the school gave us, if any: { code, text }
export const partnerCoupon = (slug) => (slug && PARTNER_LINKS[slug]?.coupon ? { code: PARTNER_LINKS[slug].coupon, text: PARTNER_LINKS[slug].couponText || "" } : null);
// Whether to show "mention IPM Careers" (off for links credited under another name)
export const partnerTip = (slug) => Boolean(slug && PARTNER_LINKS[slug] && PARTNER_LINKS[slug].tip !== false);

// Relative link for pages on this site; absolute for emails and WhatsApp
export const goHref = (slug, src, absolute = false) =>
  `${absolute ? SITE : ""}/go/${slug}${src ? `?src=${encodeURIComponent(src)}` : ""}`;
