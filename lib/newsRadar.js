// IIM UG News Radar: what it watches. Server only. Used by pages/api/news-radar.js (every 10 minutes).
// all: true  = alert on ANY new link on the page (pages that are only about the UG/IPM programme)
// all: false = alert only on new links that look like UG/IPM admission news (busy home pages)
// text: true = ALSO alert when a new line of admission text appears (date tables change as text, not links)
// IIM Bangalore UG (ug.iimb.ac.in) is watched separately by /api/iimb-watch.
export const OFFICIAL = [
  { id: "iimi-ipm", name: "IIM Indore: IPM admissions", url: "https://iimidr.ac.in/programmes/academic-programmes/five-year-integrated-programme-in-management-ipm/ipm-admissions-details/", all: true, text: true },
  { id: "iimi-home", name: "IIM Indore: home page", url: "https://iimidr.ac.in/", all: false },
  { id: "iimr-ipm", name: "IIM Rohtak: IPM admission", url: "https://www.iimrohtak.ac.in/ipm-admission.php", all: true, text: true },
  { id: "iimr-home", name: "IIM Rohtak: home page", url: "https://www.iimrohtak.ac.in/", all: false },
  { id: "jipmat", name: "JIPMAT (NTA): IIM Jammu + IIM Bodh Gaya", url: "https://exams.nta.nic.in/jipmat/", all: true, text: true },
  { id: "iimj-home", name: "IIM Jammu: home page", url: "https://www.iimj.ac.in/", all: false },
  { id: "iimbg-home", name: "IIM Bodh Gaya: home page", url: "https://www.iimbg.ac.in/", all: false },
  { id: "iimranchi-adm", name: "IIM Ranchi: admissions", url: "https://iimranchi.ac.in/admissions/", all: false },
  { id: "iims-ipm", name: "IIM Shillong: IPM admission", url: "https://www.iimshillong.ac.in/ipm/admission-process/", all: true, text: true },
  { id: "iima-ipm", name: "IIM Amritsar: IPM admission", url: "https://iimamritsar.ac.in/academics/ipm/admission-process", all: true, text: true },
  { id: "iimu-bba", name: "IIM Udaipur: BBA admissions", url: "https://bba.iimu.ac.in/admissions.html", all: true },
  { id: "iimb-dbe", name: "IIM Bangalore: BBA (DBE) admissions", url: "https://dbe.iimb.ac.in/admissions", all: true },
  { id: "iimk-home", name: "IIM Kozhikode: home page (BMS)", url: "https://iimk.ac.in/", all: false },
  { id: "iimmumbai-home", name: "IIM Mumbai: home page (UG)", url: "https://iimmumbai.ac.in/", all: false },
  { id: "iift-ipm", name: "IIFT: IPM", url: "https://www.iift.ac.in/programme/integrated-program-in-management-ipm", all: true, text: true },
  // CHRIST University (added 4 Dec 2026 after the radar missed its admit card)
  { id: "christ-dates", name: "CHRIST University: selection process dates 2027", url: "https://christuniversity.in/admission/ugpg-selection-process-dates-2027", all: true, text: true },
  { id: "christ-sp", name: "CHRIST University: selection process 2027 details", url: "https://christuniversity.in/admission/2027-ugpgsp", all: true, text: true },
  { id: "christ-adm", name: "CHRIST University: admission home", url: "https://christuniversity.in/admission-home", all: false },
  { id: "npat", name: "NMIMS NPAT", url: "https://npat.nmims.edu/", all: true, text: true },
];

// Google News: newspaper and portal coverage, often hours before videos.
export const NEWS_QUERIES = [
  { id: "gn-ipmat", q: "IPMAT" },
  { id: "gn-jipmat", q: "JIPMAT" },
  { id: "gn-iim-ug", q: "IIM undergraduate programme admission" },
  { id: "gn-iim-ipm", q: "IIM integrated programme in management" },
  { id: "gn-iimb-ug", q: "IIM Bangalore UG" },
  { id: "gn-christ", q: "Christ University admission 2027" },
  { id: "gn-npat", q: "NPAT 2027" },
  { id: "gn-set", q: "Symbiosis SET 2027" },
];

// Other YouTube channels that upload IPMAT / IIM UG videos (found by a YouTube search, 2 Dec 2026).
// Their public upload feeds are read, so you know within 10 minutes when one of them posts news.
export const RIVAL_CHANNELS = [
  "UCabGm5HKqoxYHWoP_veQ3-Q", "UC9q2zoiNy69HuUpFRK_kntg", "UCQrGZTD65lXirLEQAMGn-SA", "UC2HLd5tgt2qrlzQsRgoIUAg",
  "UC85IpgygxFcL-Qtpa3cEmoA", "UCtwxFsHbPFYlGNQ1qvyyjyQ", "UCaLdDgSKaPe-R8lyjdCHqKg", "UCryHpTWTEO_4He52tNfmaQQ",
  "UCsafgjZYxEGYv5aDMsx18Nw", "UC1gFn0bXG6ERjJcXmdNhBwQ", "UCW2geozHRSUHbwhyjVeG1Ig", "UCn-0uCwRsVKsnPaPJndj9vQ",
  "UC_XruNqIIbMwj6-XJrrtMcA", "UCKWDroAvkUF8y9NGTxkDn8g", "UCbtBjr1Zj-nPm3UqzkpnJjA", "UCjyTsisSXxxc_z0DB6aX9SA",
  "UCJjteieO0z9s1RfQGoNIECA",
];

// What counts as UG / IPM admission news, and what is noise on an institute home page.
export const RELEVANT = /\bipm\b|ipmat|jipmat|integrated|undergrad|\bug\b|\bbba\b|\bbms\b|\bdbe\b|npat|admission|admit card|application|apply|registration|result|shortlist|merit|interview|\bwat\b|\bpi\b|answer key|response sheet|cut ?-?off|prospectus|brochure|exam date|test date|aptitude test|counsel/i;
export const NOISE = /tender|recruit|vacanc|career|jobs?\b|faculty position|\brti\b|alumni|newsletter|convocation|mdp|executive|ph\.?d|fpm|doctoral|\bdpm\b|epgp|pgpx|mba\b(?!.*(ipm|integrated|bba))|conference|seminar|webinar|workshop|placement report|annual report|privacy|cookie|login|facebook|twitter|linkedin|instagram|youtube|whatsapp|\.(css|js)(\?|$)/i;
export const VIDEO_RELEVANT = /iim|ipmat|\bipm\b|jipmat|\bbms\b|ugat|npat|\bbba\b|iift|nmims|christ|\bset\b|\bug\b/i;
// a rival upload alerts only when it also reads like news, not a prep lesson
export const VIDEO_NEWS = /\bout\b|released?|announced?|declared|notification|exam date|\bdates?\b|deadline|extended|result|admit card|answer key|cut ?-?offs?|shortlist|registration|form|merit list|new pattern|changed?|breaking|update|official|seats/i;
export const VIDEO_NOISE = /\bnda\b|\bcds\b|\bjee\b|neet|upsc|\bssc\b|clat|ailet|\bcat\b(?!.*(ipm|bba))|class\s?10|session\s?\d+|\bq\d+\b|#shorts? *$/i;
