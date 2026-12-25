// ═══════════════════════════════════════════════════════════════════
// MBA 2027-29 application forms & deadlines (used by /mba-application-forms)
// Last checked: 23 Dec 2026 (weekly audit of 23 Dec). Dates are IST, the last day to submit.
//
// Fields
//   id, name, programme, type: "exam" | "iim" | "iit" | "bschool" | "symbiosis"
//   exams: accepted tests
//   opens: "YYYY-MM-DD" | null          → before this date the card shows "Opening soon"
//   deadline: "YYYY-MM-DD" | null       → main / final last date
//   dateText: shown when there is no exact deadline (e.g. "3rd week of Dec 2026")
//   rounds: [{ label, date }]           → early / multiple deadlines (next one is highlighted)
//   mode: "dated" (default) | "via-cat" | "opening-soon" | "rolling" | "closed" | "year-round"
//   fee, link (official apply / admissions page), note
//   source: "official" (checked on the official site) | "awaited" (official notice not out yet)
//   lastCycle: what happened last year, for "opening soon" entries (not a prediction)
// ═══════════════════════════════════════════════════════════════════

export const CHECKED_ON = "2026-12-23";

export const MBA_FORMS = [
  // ── Entrance exams ─────────────────────────────────────────────
  {
    id: "xat-2027", name: "XAT 2027", programme: "Entrance exam (XLRI & 160+ B-schools)", type: "exam",
    exams: ["XAT"], opens: "2026-07-15", deadline: "2026-12-11",
    rounds: [{ label: "Exam", date: "2027-01-03" }],
    fee: "₹2,300 + ₹200 per XLRI programme", link: "https://xatonline.in/registration",
    note: "Exam on Sunday 3 Jan 2027, 2-5 PM. XLRI programmes are chosen inside the XAT form.", source: "official",
  },
  {
    id: "snap-2026", name: "SNAP 2026", programme: "Entrance exam (Symbiosis institutes)", type: "exam",
    exams: ["SNAP"], opens: "2026-08-21", deadline: "2026-11-30",
    rounds: [{ label: "SNAP test 1", date: "2026-12-13" }, { label: "SNAP test 2", date: "2026-12-19" }, { label: "SNAP test 3", date: "2026-12-26" }],
    fee: "₹2,550 per attempt + ₹1,000 per programme", link: "https://www.snaptest.org/",
    note: "Registration closed on 30 Nov 2026 (extended). Up to 3 attempts, best score counts. Each Symbiosis institute also has its own programme registration (see Symbiosis cards).", source: "official",
  },
  {
    id: "nmat-2026", name: "NMAT by GMAC 2026", programme: "Entrance exam (NMIMS & others)", type: "exam",
    exams: ["NMAT"], opens: "2027-01-05", deadline: "2027-01-10",
    rounds: [{ label: "Main window registration closed", date: "2026-10-31" }, { label: "Main window tests end", date: "2026-12-20" }, { label: "January window registration (5 to 10 Jan) closes", date: "2027-01-10" }, { label: "January window tests (13 to 17 Jan)", date: "2027-01-13" }],
    fee: "₹3,000 + taxes", link: "https://www.mba.com/exams/nmat/register-schedule",
    note: "Main window tests ran 2 Nov to 20 Dec 2026. January 2027 window: register 5 to 10 Jan 2027, tests 13 to 17 Jan 2027 (retake registration also closes 10 Jan).", source: "official",
  },
  {
    id: "mat-dec-2026", name: "MAT December 2026", programme: "Entrance exam (AIMA)", type: "exam",
    exams: ["MAT"], opens: null, deadline: "2026-12-22",
    rounds: [{ label: "Paper-based test (PBT) registration closes", date: "2026-12-14" }, { label: "PBT exam", date: "2026-12-20" }, { label: "Computer-based test (CBT) registration closes", date: "2026-12-22" }, { label: "CBT exam", date: "2026-12-27" }],
    fee: "₹2,300 (PBT or CBT), ₹4,000 (both)", link: "https://mat.aima.in/",
    note: "No internet-based test this session.", source: "official",
  },
  {
    id: "ibsat-2026", name: "IBSAT 2026", programme: "Entrance exam (IBS, 9 campuses)", type: "exam",
    exams: ["IBSAT"], opens: "2026-07-01", deadline: "2026-12-24",
    rounds: [{ label: "Apply for tests 1-2 (5-6 Dec)", date: "2026-12-01" }, { label: "Apply for tests 3-4 (12-13 Dec)", date: "2026-12-08" }, { label: "Apply for tests 5-6 (19-20 Dec)", date: "2026-12-15" }, { label: "Apply for tests 7-8 (26-27 Dec)", date: "2026-12-24" }],
    fee: "₹1,800 (one form, all IBS campuses)", link: "https://www.ibsindia.org/admissions/",
    note: "Last date extended to 24 Dec 2026. Remote-proctored online test on December weekends. IBS also accepts CAT, XAT, NMAT and GMAT scores.", source: "official",
  },
  {
    id: "cmat-2027", name: "CMAT 2027", programme: "Entrance exam (NTA)", type: "exam",
    exams: ["CMAT"], opens: "2026-11-23", deadline: "2026-12-28",
    rounds: [{ label: "Last date without late fee", date: "2026-12-23" }, { label: "Fee payment closes", date: "2026-12-24" }, { label: "Late form with ₹500 late fee closes", date: "2026-12-28" }, { label: "Correction window (29 to 31 Dec)", date: "2026-12-31" }, { label: "Exam", date: "2027-02-11" }],
    fee: "₹2,500 (General male); ₹1,250 (female, third gender, EWS, OBC-NCL, SC, ST, PwBD) + charges/GST", link: "https://cmat.nta.nic.in/",
    note: "Extended by NTA (notice of 20 Dec 2026): apply by 23 Dec, 11:50 PM; pay the fee by 24 Dec. Late form 25 to 28 Dec with ₹500 extra. Corrections 29 to 31 Dec. Exam on 11 Feb 2027 (computer-based, 180 minutes).", source: "official",
  },
  {
    id: "mah-cet-2027", name: "MAH MBA/MMS CET 2027", programme: "State exam (JBIMS, SIMSREE, PUMBA & Maharashtra colleges)", type: "exam",
    exams: ["MAH CET"], mode: "opening-soon", fee: "To be announced", link: "https://cetcell.mahacet.org/",
    note: "Registration not open yet. CET Cell (16 Nov 2026): tentative exam dates 28 to 30 Jan 2027 (attempt 1) and 1 to 3 Apr 2027 (attempt 2). JBIMS and other Maharashtra MMS/MBA seats are filled through this exam and the state CAP process.",
    lastCycle: "Registration usually runs January-February.", source: "awaited",
  },
  {
    id: "cat-2026", name: "CAT 2026", programme: "Entrance exam (IIMs & 1,000+ B-schools)", type: "exam",
    exams: ["CAT"], mode: "closed", opens: "2026-08-03", deadline: "2026-09-22",
    rounds: [{ label: "Exam", date: "2026-11-29" }],
    fee: "₹2,700 (₹1,350 SC/ST/PwBD)", link: "https://iimcat.ac.in/",
    note: "Registration closed on 22 Sep 2026 (extended from 15 Sep). Exam on Sunday 29 Nov 2026.", source: "official",
  },
  {
    id: "gmat", name: "GMAT Focus Edition", programme: "Entrance exam (ISB, IIM one-year & GMAT routes)", type: "exam",
    exams: ["GMAT"], mode: "year-round", fee: "See mba.com", link: "https://www.mba.com/exams/gmat-exam/register",
    note: "Book a slot any time. Plan it around each school's GMAT deadline.", source: "official",
  },

  // ── IIMs ───────────────────────────────────────────────────────
  {
    id: "iim-cat", name: "IIM Ahmedabad, Bangalore, Calcutta & most IIMs", programme: "MBA / PGP 2027-29", type: "iim",
    exams: ["CAT"], mode: "via-cat", fee: "Included in the CAT fee", link: "https://iimcat.ac.in/",
    note: "No separate form: IIMs are selected in the CAT 2026 application (closed 22 Sep). Shortlists come after the CAT result. IIM Calcutta asks shortlisted candidates to fill an interview form later.", source: "official",
  },
  {
    id: "iim-mumbai", name: "IIM Mumbai", programme: "MBA, MBA (OSCM), MBA (Sustainability) 2027-29", type: "iim",
    exams: ["CAT"], mode: "opening-soon", fee: "Last cycle: ₹2,000 (₹1,000 reserved)", link: "https://iimmumbai.ac.in/admissions",
    note: "Needs a separate IIM Mumbai application in addition to CAT. 2027-29 notice not out yet.",
    lastCycle: "Last year the form opened after the CAT result.", source: "awaited",
  },
  {
    id: "iim-rohtak", name: "IIM Rohtak", programme: "PGP (MBA) 2027-29", type: "iim",
    exams: ["CAT"], mode: "via-cat", fee: "Last cycle: ₹3,095 registration", link: "https://admission.iimrohtak.ac.in/",
    note: "Chosen in the CAT form, then a paid registration on IIM Rohtak's portal after the CAT result (link is emailed).",
    lastCycle: "Last year's registration ran 26 Dec 2025 to 9 Jan 2026.", source: "awaited",
  },
  {
    id: "iim-udaipur", name: "IIM Udaipur", programme: "MBA 2027-29", type: "iim",
    exams: ["CAT"], mode: "via-cat", fee: "No separate fee", link: "https://mba.iimu.ac.in/admissions/",
    note: "No form before CAT, but eligible candidates get an email after the CAT result to complete a mandatory registration.", source: "awaited",
  },

  // ── IITs (forms open after the CAT result) ─────────────────────
  {
    id: "iit-bombay", name: "SJMSOM, IIT Bombay", programme: "MBA 2027-29", type: "iit", exams: ["CAT"], mode: "opening-soon",
    fee: "See official site", link: "https://www.som.iitb.ac.in/master-of-business-administration-programme/",
    note: "Opens after the CAT 2026 result.", lastCycle: "Last year: 1 Jan to 2 Feb 2026.", source: "awaited",
  },
  {
    id: "iit-delhi", name: "DMS, IIT Delhi", programme: "MBA 2027-29", type: "iit", exams: ["CAT"],
    opens: "2026-11-30", deadline: "2027-01-25", fee: "See official site", link: "https://dms.iitd.ac.in/admission-mba-telecom/",
    note: "Applications from 30 Nov 2026 (tentative), last date 25 Jan 2027.", source: "official",
  },
  {
    id: "iit-madras", name: "DoMS, IIT Madras", programme: "MBA 2027-29", type: "iit", exams: ["CAT"], mode: "opening-soon",
    fee: "₹1,600 (₹800 SC / ST / PwD)", link: "https://doms.iitm.ac.in/index.php/admissions/mba-admissions/",
    note: "Form opens the day after the CAT result.", lastCycle: "Last year: 25 Dec 2025 to 31 Jan 2026.", source: "awaited",
  },
  {
    id: "iit-kanpur", name: "DoMS, IIT Kanpur", programme: "MBA 2027-29", type: "iit", exams: ["CAT"], mode: "opening-soon",
    fee: "₹2,000 (₹1,000 SC / ST / DAP)", link: "https://iitk.ac.in/ime/mba-admission-notice",
    note: "Opens after the CAT 2026 result (tentatively last week of Dec 2026). Last date 31 Jan 2027, 5 PM (official notice).", lastCycle: "Last year: 25 Dec 2025 to 10 Feb 2026 (extended).", source: "awaited",
  },
  {
    id: "iit-kharagpur", name: "VGSoM, IIT Kharagpur", programme: "MBA 2027-29", type: "iit", exams: ["CAT"], mode: "opening-soon",
    fee: "Last cycle: ₹1,600 (₹800 reserved)", link: "https://som.iitkgp.ac.in/MBA/impdates.php",
    note: "Opens one day after the CAT 2026 result. Last date 31 Jan 2027 (official, tentative).", lastCycle: "Last year it closed on 5 Feb 2026.", source: "awaited",
  },
  {
    id: "iit-roorkee", name: "DoMS, IIT Roorkee", programme: "MBA 2027-29", type: "iit", exams: ["CAT"], mode: "opening-soon",
    fee: "See official site", link: "https://iitr.ac.in/Academics/Admission%20To%20MBA%20Programmes.html",
    note: "2027 notice not out yet.", source: "awaited",
  },

  // ── Top B-schools ──────────────────────────────────────────────
  {
    id: "spjimr", name: "SPJIMR Mumbai", programme: "PGDM 2027-29", type: "bschool", exams: ["CAT", "GMAT"],
    opens: "2026-09-15", deadline: "2026-11-27", fee: "₹2,500", link: "https://pgdmadmissions.spjimr.org/",
    note: "For freshers and up to 5 years of work experience.", source: "official",
  },
  {
    id: "mdi", name: "MDI Gurgaon", programme: "PGDM, HRM, IB, Business Analytics, BFS 2027-29", type: "bschool", exams: ["CAT", "GMAT (IB)"],
    opens: "2026-09-24", deadline: "2026-11-28", fee: "₹3,000 incl. GST (₹3,590 with MDI Murshidabad)", link: "https://admissions.mdi.ac.in/mdi-application-form",
    note: "Closes at 5 PM on 28 Nov, the day before CAT.", source: "official",
  },
  {
    id: "iift", name: "IIFT Delhi / Kolkata / Kakinada / GIFT City", programme: "MBA (IB) and MBA (BA) 2027-29", type: "bschool", exams: ["CAT"],
    opens: "2026-10-12", deadline: "2026-12-08", fee: "₹3,000 (₹1,500 reserved); MBA (BA) ₹2,000 (₹1,000 SC / ST / PwD / TG)", link: "https://applyadmission.net/iift2027/",
    note: "Last date extended to 8 Dec 2026. Separate IIFT form needed; shortlisting uses CAT 2026.", source: "official",
  },
  {
    id: "xlri", name: "XLRI Jamshedpur / Delhi", programme: "PGDM (BM, HRM, GM) 2027-29", type: "bschool", exams: ["XAT", "GMAT/GRE (GM)"],
    opens: "2026-07-15", deadline: "2026-12-11", fee: "₹2,300 XAT + ₹200 per XLRI programme", link: "https://applications.xatonline.in/",
    note: "Applied for inside the XAT 2027 form (last date 11 Dec 2026). The GMAT/GRE route for PGDM (GM) closes 31 Dec 2026.", source: "official",
  },
  {
    id: "xim", name: "XIM University, Bhubaneswar", programme: "MBA (BM, HRM, RM, SM and more) 2027", type: "bschool", exams: ["XAT", "CAT", "GMAT", "XGMT", "NMAT"],
    opens: null, deadline: "2026-12-31", fee: "₹1,900 first programme, ₹850 second", link: "https://apply.xim.edu.in/",
    note: "Last date extended to 31 Dec 2026. Separate XIM form (not through XAT). XGMT 2027 on 17 Jan 2027.", source: "official",
  },
  {
    id: "imt", name: "IMT Ghaziabad (+ Nagpur, Hyderabad)", programme: "PGDM 2027-29", type: "bschool", exams: ["CAT", "XAT", "GMAT", "CMAT (Nagpur)"],
    opens: null, deadline: "2026-11-28", fee: "₹3,500", link: "https://www.imt.edu/admissions/pgdm/",
    note: "GMAT scores by 15 Jan 2027. CT-PI from 8 Jan 2027.", source: "official",
  },
  {
    id: "mica", name: "MICA Ahmedabad (MICAT)", programme: "PGDM-C / PGDM 2027-29", type: "bschool", exams: ["MICAT", "CAT / XAT / GMAT"],
    opens: null, deadline: "2027-01-30",
    rounds: [{ label: "MICAT-I registration closes", date: "2026-11-21" }, { label: "MICAT-I exam", date: "2026-12-05" }, { label: "MICAT-II registration closes", date: "2027-01-30" }, { label: "MICAT-II exam", date: "2027-02-12" }],
    fee: "₹2,500 + ₹500 per extra programme", link: "https://www.mica.ac.in/admissions/",
    note: "MICAT is compulsory, plus a CAT, XAT or GMAT score. Better of MICAT-I and II counts.", source: "official",
  },
  {
    id: "nmims", name: "NMIMS (SBM) Mumbai & campuses", programme: "MBA 2027-29", type: "bschool", exams: ["NMAT"],
    opens: "2026-08-20", deadline: "2026-10-31", fee: "₹3,000 (NMIMS form) + NMAT fee", link: "https://nmat.nmims.edu/",
    note: "Extended twice (10 Oct, then 25 Oct) and closed on 31 Oct 2026.", source: "official",
  },
  {
    id: "bitsom", name: "BITSoM Mumbai", programme: "MBA 2027-29", type: "bschool", exams: ["CAT", "GMAT", "GRE"],
    opens: "2026-08-19", deadline: "2027-01-24",
    rounds: [{ label: "Round 1 closes", date: "2026-11-15" }, { label: "Round 2 closes", date: "2027-01-24" }],
    fee: "₹3,000", link: "https://admissions.bitsom.edu.in/", note: "Round 1 CAT score submission by 12 Jan 2027.", source: "official",
  },
  {
    id: "imi", name: "IMI New Delhi", programme: "PGDM, HRM, B&FS 2027-29", type: "bschool", exams: ["CAT", "XAT", "GMAT"],
    opens: null, deadline: "2027-01-30", fee: "See official site", link: "https://admission.imi.edu/delhi/",
    note: "Last date extended to 30 Jan 2027. Interviews in Feb 2027, admission decision in Mar 2027.", source: "official",
  },
  {
    id: "fore", name: "FORE School of Management, Delhi", programme: "PGDM (5 programmes) 2027-29", type: "bschool", exams: ["CAT", "XAT", "GMAT"],
    opens: null, deadline: "2026-12-20", fee: "₹1,770 one programme (+₹590 each extra)", link: "https://admissions.fsm.ac.in/",
    note: "Last date extended to 20 Dec 2026. Shortlists in the 2nd week of Jan 2027.", source: "official",
  },
  {
    id: "lbsim", name: "LBSIM Delhi", programme: "PGDM 2027-29", type: "bschool", exams: ["CAT", "XAT", "GMAT"],
    opens: null, deadline: "2026-12-20",
    rounds: [{ label: "Lower fee (₹1,500) ends", date: "2026-11-15" }],
    fee: "₹1,500 till 15 Nov, then ₹2,200", link: "https://forms.lbsim.ac.in/pgdm-application-form-2027",
    note: "Last date to apply 20 Dec 2026 (official LBSIM notice).", source: "official",
  },
  {
    id: "irma", name: "IRMA Anand (Tribhuvan Sahkari University)", programme: "MBA (Rural Management) 2027-29", type: "bschool", exams: ["CAT", "XAT"],
    opens: null, deadline: "2026-12-24", fee: "₹2,200 (₹1,100 SC/ST/PwD; nil for BPL)", link: "https://tsu.ac.in/admission/mba/admissions-notice",
    note: "Admissions now run through Tribhuvan Sahkari University. Written test and PI 22-28 Feb 2027.", source: "official",
  },
  {
    id: "tapmi", name: "TAPMI Manipal / Bengaluru", programme: "MBA 2027-29", type: "bschool", exams: ["CAT", "XAT", "GMAT", "NMAT"],
    opens: "2026-10-15", deadline: "2026-12-31", fee: "₹2,500 for up to 2 programmes", link: "https://apply.manipal.edu/tapmi",
    note: "NMAT is not accepted for the flagship MBA.", source: "official",
  },
  {
    id: "gim", name: "GIM Goa", programme: "PGDM 2027-29", type: "bschool", exams: ["CAT", "XAT", "GMAT"],
    opens: null, deadline: "2027-01-04",
    rounds: [{ label: "First Mover (lowest fee)", date: "2026-10-22" }, { label: "Early Bird", date: "2026-11-19" }, { label: "Achiever's Round", date: "2026-12-03" }, { label: "CAT applicants", date: "2026-12-23" }, { label: "Last date", date: "2027-01-04" }],
    fee: "₹2,000 to ₹2,750 + GST (cheaper if you apply early)", link: "https://admissions.gim.ac.in/admission-application-form-2027-2029",
    note: "The fee goes up after each round.", source: "official",
  },
  {
    id: "kjsim", name: "K J Somaiya Institute of Management, Mumbai", programme: "MBA 2027-29", type: "bschool", exams: ["CAT", "XAT", "GMAT", "NMAT", "CMAT"],
    opens: null, deadline: "2027-01-20", rounds: [{ label: "Early Bird Scholarship deadline", date: "2026-12-07" }], fee: "See official site", link: "https://applykjsim.somaiya.edu/",
    note: "Closes 11:59 PM, 20 Jan 2027.", source: "official",
  },
  {
    id: "nirma", name: "Institute of Management, Nirma University", programme: "MBA 2027-29", type: "bschool", exams: ["CAT"],
    opens: "2026-09-14", deadline: "2027-01-18", fee: "₹1,600", link: "https://admissions.nirmauni.ac.in/mba.html",
    note: "Last date 18 Jan 2027. Shortlisting in the 4th week of Jan 2027, selection process in the 1st week of Feb 2027.", source: "official",
  },
  {
    id: "greatlakes", name: "Great Lakes Chennai & Gurgaon", programme: "PGDM 2027-29", type: "bschool", exams: ["CAT", "XAT", "GMAT"],
    opens: null, deadline: null, rounds: [{ label: "Cycle 1 deadline (extended)", date: "2026-12-02" }, { label: "Cycle 2 deadline", date: "2027-01-02" }],
    fee: "₹2,200", link: "https://application.greatlakes.edu.in/pgdm",
    note: "Cycle 1 closed on 2 Dec 2026. Cycle 2 closes 2 Jan 2027; Cycles 3 and 4 are still TBD on the official site.", source: "official",
  },
  {
    id: "isb", name: "ISB Hyderabad / Mohali", programme: "PGP (one-year), Class of 2028", type: "bschool", exams: ["GMAT", "GRE"],
    opens: null, deadline: "2027-01-17",
    rounds: [{ label: "Round 2", date: "2026-12-06" }, { label: "Round 3 (final)", date: "2027-01-17" }],
    fee: "See official site", link: "https://www.isb.edu/programmes/post-graduate-programmes/pgp-in-management/application-deadlines",
    note: "Needs work experience; Round 1 (20 Sep) has passed.", source: "official",
  },
  {
    id: "bimtech", name: "BIMTECH Greater Noida", programme: "PGDM 2027-29", type: "bschool", exams: ["CAT", "XAT", "GMAT", "CMAT"],
    opens: null, deadline: "2026-12-31", fee: "₹2,250", link: "https://online.admissions.bimtech.ac.in/", rounds: [{ label: "Scholar's Round", date: "2026-11-30" }], note: "Scholar's Round closed on 30 Nov 2026. Last date to apply for the 2027-29 batch: 31 Dec 2026.", source: "official",
  },
  {
    id: "jaipuria", name: "Jaipuria Institute of Management", programme: "PGDM 2027-29 (all campuses)", type: "bschool", exams: ["CAT", "XAT", "CMAT", "MAT", "GMAT"],
    mode: "rolling", fee: "₹1,000", link: "https://www.jaipuria.ac.in/admissions/", note: "Open; no fixed last date published.", source: "official",
  },
  {
    id: "xiss", name: "XISS Ranchi", programme: "PGDM 2027-29", type: "bschool", exams: ["CAT", "XAT", "CMAT"],
    mode: "rolling", opens: "2026-10-15", fee: "₹2,360 (incl. GST)", link: "https://xiss.ac.in/admission/",
    note: "Closes once enough applications are received.", source: "official",
  },
  {
    id: "fms", name: "FMS Delhi", programme: "MBA 2027-29", type: "bschool", exams: ["CAT"],
    opens: "2026-10-26", deadline: "2026-11-26", fee: "₹1,000 (₹350 SC / ST / PwD)", link: "https://fmsadmissions.co.in/",
    note: "Applications closed on 26 Nov 2026. Separate FMS form on the official admissions portal; CAT 2026 registration number was required.", source: "official",
  },
  {
    id: "dfbe", name: "DFBE (formerly DFS), University of Delhi", programme: "MBA (Finance) & MBA (Business Economics)", type: "bschool", exams: ["CAT"],
    opens: "2026-11-27", deadline: "2027-01-31", fee: "See official site", link: "https://mfc.edu/admissions-2027/",
    note: "Admissions 2027 open from 27 Nov 2026 to 31 Jan 2027.", source: "official",
  },
  {
    id: "dse", name: "Dept. of Commerce, Delhi School of Economics", programme: "MBA (IB), MBA (HRD), MBA (BA)", type: "bschool", exams: ["CAT"], mode: "opening-soon",
    fee: "To be announced", link: "https://www.commerce.du.ac.in/admission",
    note: "Usually opens after the CAT result.", source: "awaited",
  },
  {
    id: "tiss", name: "TISS Mumbai", programme: "MA HRM & LR, ODCL, MHA, M.Sc Analytics", type: "bschool", exams: ["CAT"],
    opens: null, deadline: "2026-12-11", fee: "See official site", link: "https://admissions.tiss.ac.in/view/5/admissions/ma-admissions/cat-pg-programme-2027-28-admissions-application-de/",
    note: "CAT-PG programmes 2027-28: applications closed on 11 Dec 2026 (extended deadline). Uses CAT 2026 scores.", source: "official",
  },
  {
    id: "welingkar", name: "Welingkar (WeSchool) Mumbai", programme: "PGDM 2027-29", type: "bschool", exams: ["CAT", "XAT", "GMAT", "CMAT", "ATMA"], mode: "rolling",
    fee: "See official site", link: "https://www.welingkar.org/pgdm", note: "PGDM 2027-29 applications open since 11 Oct 2026; no last date published.", source: "official",
  },
  {
    id: "ubs", name: "UBS Chandigarh (Panjab University)", programme: "MBA 2027-29", type: "bschool", exams: ["CAT"],
    opens: "2026-11-23", deadline: "2027-02-04", fee: "₹3,250 (₹1,625 SC / ST / PwD)", link: "https://ubs.puchd.ac.in/includes/noticeboard/2026/20261123161211-notice.pdf",
    note: "Registration open since 23 Nov 2026; closes 4 Feb 2027.", source: "official",
  },

  // ── More IITs and B-schools (added 19 Oct 2026, checked on official sites) ──
  {
    id: "iit-ism", name: "IIT (ISM) Dhanbad", programme: "MBA / MBA (Business Analytics) 2027", type: "iit", exams: ["CAT"], mode: "opening-soon",
    fee: "₹1,600 (₹800 SC / ST / PwD)", link: "https://www.iitism.ac.in/home-mba",
    note: "Opens the day after the CAT 2026 result. Last date 31 Jan 2027 (official notice).", lastCycle: "Last year: 24 Dec 2025 to 31 Jan 2026.", source: "awaited",
  },
  {
    id: "iit-jodhpur", name: "IIT Jodhpur (SME)", programme: "MBA / MBA-Technology 2027", type: "iit", exams: ["CAT"], mode: "opening-soon",
    fee: "Last cycle: ₹1,200 (₹600 reserved)", link: "https://iitj.ac.in/schools/en/how-to-apply",
    note: "2027 notice not out yet.", lastCycle: "Last year: 13 Jan to 12 Feb 2026.", source: "awaited",
  },
  {
    id: "iit-guwahati", name: "IIT Guwahati (School of Business)", programme: "MBA 2027", type: "iit", exams: ["CAT"],
    opens: "2027-01-08", deadline: "2027-02-20",
    fee: "₹1,600 (₹800 female / transgender / SC / ST / PwD)", link: "https://iitg.ac.in/acad/admission/pg_admission/mba.php",
    note: "Portal opens 8 Jan 2027 and closes 5 PM, 20 Feb 2027.", source: "official",
  },
  {
    id: "iit-mandi", name: "IIT Mandi (School of Management)", programme: "MBA (Data Science & AI) 2027", type: "iit", exams: ["CAT", "GMAT (foreign)"], opens: "2026-12-21", deadline: "2027-01-25",
    fee: "₹2,400 (₹1,200 SC / ST / PwD / female)", link: "https://som.iitmandi.ac.in/admissions/mba",
    note: "Applications open 21 Dec 2026 and close 25 Jan 2027, 5 PM. Apply on the Samarth portal (cas.iitmandi.ac.in). Written test and interview in March 2027.", source: "official",
  },
  {
    id: "srcc-gbo", name: "SRCC GBO, University of Delhi", programme: "PG Diploma in Global Business Operations 2027", type: "bschool", exams: ["SRCC GBO test"],
    opens: "2026-12-10", deadline: "2027-01-22",
    rounds: [{ label: "Exam (3 to 5 PM)", date: "2027-02-27" }],
    fee: "₹2,500 (₹1,500 SC / ST / CW / EWS / PwBD)", link: "https://srccgbo.edu.in/",
    note: "Own online entrance test (27 Feb 2027, 3 to 5 PM) plus GD/PI. Registration 10 Dec 2026 to 22 Jan 2027.", source: "official",
  },
  {
    id: "fms-bhu", name: "FMS / IMS, BHU Varanasi", programme: "MBA / MBA-IB 2027", type: "bschool", exams: ["CAT"],
    opens: null, deadline: "2027-01-04", fee: "₹2,000 (₹1,000 SC / ST)", link: "https://bhumbaadm.samarth.edu.in/",
    note: "MBA 2027-28 registration is open on the BHU Samarth portal and closes 4 Jan 2027.", source: "official",
  },
  {
    id: "mdi-murshidabad", name: "MDI Murshidabad", programme: "PGDM 2027-29", type: "bschool", exams: ["CAT", "XAT", "GMAT"],
    opens: null, deadline: "2027-06-25",
    rounds: [{ label: "Common MDI form (Gurgaon + Murshidabad) closes", date: "2026-11-28" }, { label: "Murshidabad-only form closes", date: "2027-06-25" }],
    fee: "₹1,180 incl. GST", link: "https://admissions.mdim.ac.in/",
    note: "Apply through the common MDI form by 28 Nov, or later through the Murshidabad-only form.", source: "official",
  },
  {
    id: "imi-kolkata", name: "IMI Kolkata", programme: "PGDM 2027-29", type: "bschool", exams: ["CAT", "XAT", "CMAT", "GMAT"],
    opens: null, deadline: "2027-01-30", fee: "See official site (no extra fee if you applied to IMI Delhi)", link: "https://admission.imi.edu/kolkata/",
    note: "Last date extended to 30 Jan 2027. Interviews in Feb 2027.", source: "official",
  },
  {
    id: "xime", name: "XIME Bengaluru / Chennai / Kochi", programme: "PGDM / PGDM-BA 2027-29", type: "bschool", exams: ["XAT", "CAT", "CMAT", "MAT", "GMAT"],
    mode: "rolling", fee: "₹2,000 (+₹500 for a second campus)", link: "https://admissions.xime.org/",
    note: "Open; GD/PI in phases. No last date published.", source: "official",
  },
  {
    id: "bim-trichy", name: "BIM Trichy", programme: "MBA 2027-29", type: "bschool", exams: ["CAT", "XAT", "GMAT"],
    opens: "2026-09-07", deadline: "2027-01-31", fee: "₹1,500 (₹1,000 SC / SCA / ST)", link: "https://bim.edu/index/admissions-2027-2029/",
    note: "GD/PI in February 2027.", source: "official",
  },
  {
    id: "liba", name: "LIBA Chennai", programme: "PGDM 2027-29", type: "bschool", exams: ["CAT", "XAT"],
    mode: "rolling", fee: "Last cycle: ₹2,000", link: "https://admissions.liba.edu/",
    note: "Registration open; no last date published. Needs 60% in 10th, 12th and graduation.", source: "official",
  },
  {
    id: "ifmr-krea", name: "IFMR GSB, Krea University", programme: "MBA 2027-29", type: "bschool", exams: ["CAT", "XAT", "CMAT", "NMAT", "GMAT", "GRE"],
    opens: "2026-08-28", deadline: "2027-04-30",
    rounds: [{ label: "Early round", date: "2026-11-30" }, { label: "Round 1", date: "2027-01-30" }, { label: "Round 2", date: "2027-02-28" }, { label: "Round 3", date: "2027-04-30" }],
    fee: "₹1,500", link: "https://ifmrgsbadmissions.krea.edu.in/ifmr-mba-programme-applynow",
    note: "Dates marked tentative by the institute.", source: "official",
  },
  {
    id: "nia-pune", name: "National Insurance Academy (NIA) Pune", programme: "PGDM (Insurance & Risk / Technology) 2027-29", type: "bschool", exams: ["CAT", "XAT", "CMAT"],
    opens: null, deadline: "2027-03-15", fee: "See official site", link: "https://pgdm.niapune.org.in/admissions",
    note: "Upper age limit 28 (30 for SC/ST/PwD) on 1 July 2027.", source: "official",
  },

  // ── More B-schools (from Shiksha's admission list, each checked on the official site 20 Oct 2026) ──
  {
    id: "imi-bhubaneswar", name: "IMI Bhubaneswar", programme: "PGDM 2027-29", type: "bschool", exams: ["CAT", "XAT", "CMAT", "GMAT"],
    opens: null, deadline: "2027-01-30", fee: "See official site", link: "https://admission.imi.edu/bhubaneswar/",
    note: "Last date extended to 30 Jan 2027. Interviews in Feb 2027, admission decision in Mar 2027.", source: "official",
  },
  {
    id: "ksom-kiit", name: "KIIT School of Management (KSOM), Bhubaneswar", programme: "MBA 2027-29", type: "bschool",
    exams: ["KIITEE Management", "CAT", "XAT", "MAT", "CMAT", "GMAT", "ATMA"],
    opens: null, deadline: "2027-01-20",
    rounds: [{ label: "Last date if you take KIITEE Management", date: "2027-01-04" }, { label: "Last date with CAT/XAT/MAT/CMAT/GMAT/ATMA", date: "2027-01-20" }],
    fee: "See official site", link: "https://ksom.ac.in/programs/mba-full-time/apply/",
    note: "KIITEE Management exam 9-11 Jan 2027; GD/PI in the first week of Feb 2027.", source: "official",
  },
  {
    id: "christ-university", name: "Christ University, Bengaluru", programme: "MBA 2027-29", type: "bschool",
    exams: ["CAT", "XAT", "MAT", "CMAT", "ATMA", "GMAT", "GRE"],
    opens: "2026-09-05", deadline: "2027-01-24", fee: "See official site", link: "https://christuniversity.in/admission/2027-mba-admission-process",
    note: "Session I closes 5 PM, 24 Jan 2027. Needs 60 percentile in CAT/XAT/CMAT/ATMA.", source: "official",
  },
  {
    id: "alliance", name: "Alliance School of Business, Bengaluru", programme: "MBA 2027-29", type: "bschool",
    exams: ["AMAT", "CAT", "XAT", "MAT", "CMAT", "GMAT", "NMAT"],
    mode: "rolling", fee: "₹1,000", link: "https://apply.alliance.edu.in/mba-application-form-2027",
    note: "Form is open. No round deadlines are listed on the official form page.", source: "official",
  },
  {
    id: "aim-delhi", name: "AIM (Asia-Pacific Institute of Management), New Delhi", programme: "PGDM 2027-29", type: "bschool",
    exams: ["CAT", "XAT", "CMAT", "MAT", "GMAT", "ATMA"],
    mode: "rolling", fee: "See official site", link: "https://apply.asiapacific.edu/",
    rounds: [{ label: "Early-bird scholarship deadline", date: "2026-12-25" }], note: "2027-29 admissions open. Early-bird scholarship deadline 25 Dec 2026; no final last date published.", source: "official",
  },
  {
    id: "itm-navi-mumbai", name: "ITM Business School, Navi Mumbai", programme: "MBA iConnect 2027-29", type: "bschool",
    exams: ["CAT", "XAT", "NMAT", "CMAT", "GMAT", "MAT", "ATMA", "MAH-CET"],
    mode: "rolling", fee: "See official site", link: "https://mbaadmissions.itm.edu/", ref: "itm", catNote: "Accepts CAT, XAT, NMAT, CMAT and more",
    note: "Formerly PGDM iConnect, now an MBA. Open; no last date published.", source: "official",
  },
  {
    id: "atlas-isme", name: "ATLAS ISME (ATLAS SkillTech University), Mumbai", programme: "MBA, July 2027 intake", type: "bschool",
    exams: ["CAT", "XAT", "NMAT", "GMAT", "MAT", "CMAT", "ATMA", "State CETs"],
    opens: "2026-09-01", deadline: "2026-12-04",
    fee: "₹1,500 application fee", link: "https://atlasuniversity.edu.in/schools/isme/admissions/postgraduate/admissions-mba-master-of-business-administration", ref: "atlas", catMin: 70, catNote: "CAT/XAT 70+ percentile preferred",
    note: "After the form: ATLAS Aptitude Test, then group discussion and interview on 5 Dec 2026. Result 14 Dec, acceptance by 19 Dec. Entrance scores are preferred (suggested CAT/XAT 70 percentile, NMAT 200). Needs a 3-year degree with 50%. Form tip: the profile photo must be under 5 MB and its file name must have no spaces, dots, numbers or special characters.", source: "official",
  },
  {
    id: "dbs-global", name: "DBS Global University (Doon Business School), Dehradun", programme: "MBA 2027", type: "bschool",
    exams: [],
    mode: "rolling", fee: "See official site", link: "https://admissions.dgu.ac/", ref: "dbs",
    note: "Applications are open on the official portal; no last date published. Check accepted exams and selection steps on the portal.", source: "official",
  },
  {
    id: "upes-mba", name: "UPES School of Business, Dehradun", programme: "MBA 2027", type: "bschool",
    exams: ["CAT", "XAT", "MAT", "CMAT", "NMAT", "GMAT", "CUET-PG", "UPESMET"],
    mode: "rolling", fee: "₹1,750", link: "https://www.upes.ac.in/admissions/mba", ref: "upes", catMin: 50, catNote: "CAT/XAT 50+ percentile skips UPESMET",
    note: "Applications open for 2027; no MBA last date published. Selection: UPESMET or a national exam, then an interview. CAT/XAT 50+ percentile, MAT/CMAT 70+, NMAT 120+ or GMAT 400+ skips UPESMET. Needs 50% in Class X, XII and graduation (60% in graduation for the EY-partnered MBAs).", source: "official",
  },
  {
    id: "gibs-blr", name: "GIBS Business School, Bangalore", programme: "PGDM & MBA 2027", type: "bschool",
    exams: ["CAT", "XAT", "NMAT", "CMAT", "GMAT", "MAT", "ATMA", "State CETs"],
    mode: "rolling", fee: "See official site", link: "https://admission.gibsbschool.com/", ref: "gibs", catNote: "Accepts CAT, XAT, NMAT, CMAT, MAT and more",
    note: "2027 admissions are open; no last date published. Final-year students can apply.", source: "official",
  },
  {
    id: "fbbs-ggn", name: "First Bridge Business School, Gurugram", programme: "PGDM 2027-29 / PGDM-X 2027-28", type: "bschool",
    exams: ["CAT", "XAT", "GMAT"],
    mode: "rolling", fee: "₹1,500 (₹1,000 with our code)", link: "https://www.fbbs.ac.in/admission/application-form?source=16", ref: "fbbs", catNote: "CAT / XAT / GMAT welcome, not mandatory",
    note: "AICTE-approved PGDM (2 years, 240 seats) and PGDM-X (1 year, for 3+ years of work). Rolling, selective intake: apply online, shortlist, interview, offer. 6-month paid internship. First batch started on 1 Sep 2026, so there is no placement record yet.", source: "official",
  },
  {
    id: "scaler-ssb", name: "Scaler School of Business, Bengaluru", programme: "PGP in Management & Tech, 2027 intake (18 months)", type: "bschool",
    exams: [],
    mode: "rolling", fee: "₹500 in the early-bird round", link: "https://www.scaler.com/school-of-business/admission/", ref: "scaler", catNote: "CAT not mandatory: profile and interviews",
    rounds: [{ label: "Early-bird round closes", date: "2026-12-27" }],
    note: "Early-bird last date 27 Dec 2026. Full-time, on campus, with a 3 to 6 month internship. No entrance score needed: selection is on your profile, a video essay and interviews. Course fee ₹23 lakh. You get a PGP certificate, not an MBA or PGDM degree.", source: "official",
  },
  {
    id: "lexicon-mile", name: "Lexicon MILE, Pune", programme: "PGDM 2027-29", type: "bschool",
    exams: ["CAT", "XAT", "CMAT", "MAT", "MH-CET", "ATMA", "GMAT", "CUET"],
    mode: "rolling", fee: "See official site", link: "https://admissions.lexiconmile.com/", ref: "lexicon", catNote: "Accepts CAT, XAT, CMAT, MAT and more",
    note: "Applications open for the 2027-29 batch; no last date published. Needs a 3-year degree with 50% (45% reserved categories) and a valid entrance score.", source: "official",
  },
  {
    id: "isms-pune", name: "ISMS (International School of Management Studies), Pune", programme: "PGDM 2027", type: "bschool",
    exams: [],
    mode: "rolling", fee: "See official site", link: "https://ismspune.in/portal/register.html", ref: "isms",
    note: "Applications are open on the official portal; no last date published. Check accepted exams and selection steps on the portal.", source: "official",
  },
  {
    id: "universal-ai", name: "Universal AI University, Karjat (Mumbai)", programme: "MBA / PGDM 2027-28", type: "bschool",
    exams: [],
    mode: "rolling", fee: "See official site", link: "https://admissions.universalai.in/", ref: "uaiu",
    note: "Admissions for 2027-28 are open on the official portal; no last date published. Check accepted exams and selection steps on the portal.", source: "official",
  },
  {
    id: "imperial-pune", name: "Imperial School of Business, Pune", programme: "PGDM 2027", type: "bschool",
    exams: [],
    mode: "rolling", fee: "See official site", link: "https://admissions.imperialbschool.com/pgdm-application-form", ref: "imperial",
    note: "The PGDM application form is open on the official portal; no last date published. Check accepted exams and selection steps on the portal.", source: "official",
  },
  {
    id: "tsm-madurai", name: "Thiagarajar School of Management (TSM), Madurai", programme: "PGDM 2027-29", type: "bschool",
    exams: ["CAT", "XAT", "MAT", "CMAT", "GMAT", "TANCET"],
    mode: "rolling", fee: "₹1,500", link: "https://tsm.ac.in/mba-pgdm-admissions/",
    note: "Phase 1 opened 1 Oct 2026, first come, first served. The old application link stopped working, so this goes to the official admissions page.", source: "official",
  },
  {
    id: "empi", name: "EMPI Business School, New Delhi", programme: "PGDM 2027-29", type: "bschool",
    exams: ["CAT", "XAT", "CMAT", "MAT", "ATMA", "GMAT"],
    mode: "rolling", fee: "₹1,113", link: "https://pgdm-admission.empi.ac.in/",
    note: "2027-29 form is live; shortlisted applicants book GD/PI slots online.", source: "official",
  },
  {
    id: "ipe-hyderabad", name: "IPE Hyderabad", programme: "PGDM 2027-29 (6 programmes)", type: "bschool",
    exams: ["CAT", "XAT", "MAT", "CMAT", "ATMA", "GMAT", "TG-ICET"],
    mode: "rolling", fee: "See official site", link: "https://admissions.ipeindia.org/",
    note: "2027-29 admissions open; no last date published.", source: "official",
  },
  {
    id: "dpu-gbsrc", name: "DPU Global Business School, Pune", programme: "MBA 2027-29", type: "bschool",
    exams: ["DPU AIET", "CAT", "XAT", "CMAT", "MAT", "ATMA", "MAH-CET"],
    mode: "rolling", fee: "See official site", link: "https://applygbsrc.dpu.edu.in/",
    note: "Portal says 'Admissions Open 2027'; DPU's own test date not announced yet.", source: "official",
  },
  {
    id: "amity-noida", name: "Amity Business School, Noida", programme: "MBA 2027-29", type: "bschool",
    exams: ["CAT", "XAT", "MAT", "CMAT", "GMAT", "NMAT"], mode: "rolling",
    fee: "Last cycle: ₹1,500", link: "https://noida.amity.edu/schools/abs/admissions",
    note: "Official page says MBA admissions are open (no year stated). No last date published.", source: "official",
  },
  {
    id: "vpsm", name: "Vijay Patil School of Management, Navi Mumbai", programme: "MBA 2027-29", type: "bschool",
    exams: ["CAT", "XAT", "GMAT", "GRE"], mode: "opening-soon",
    fee: "See official site", link: "https://2026-admis.dypatil.edu/vpsm/",
    note: "Official page still shows the 2026 intake.", lastCycle: "Last cycle's form ran with no fixed last date.", source: "awaited",
  },
  {
    id: "crescent", name: "Crescent School of Business, Chennai", programme: "MBA 2027-29", type: "bschool",
    exams: ["CAT", "XAT", "CMAT", "ATMA", "MAT", "GMAT", "TANCET", "CSBAT"], mode: "rolling",
    fee: "See official site", link: "https://www.csbedu.in/mba-programmes/",
    note: "CSB homepage says applications are invited for the 2027-28 academic year; no dates published yet.", lastCycle: "Last year's phase-1 selection was on 10 May 2026.", source: "official",
  },
  {
    id: "jkbs", name: "JK Business School, Gurugram", programme: "PGDM 2027-29", type: "bschool",
    exams: ["CAT", "XAT", "MAT", "CMAT", "GMAT", "JKBS Test"], mode: "rolling",
    fee: "₹1,000", link: "https://apply.jkbschool.org/pgdm",
    note: "Applications open for 2027 admissions; no last date published.", source: "official",
  },
  {
    id: "fiib", name: "FIIB New Delhi", programme: "PGDM / PGDM-FM 2027-29", type: "bschool",
    exams: ["CAT", "XAT", "GMAT", "CMAT", "MAT", "ATMA"],
    opens: null, deadline: "2026-12-20", fee: "₹1,500", link: "https://admissions.fiib.edu.in/",
    note: "Round 1 closes 20 Dec 2026. Needs 50% in graduation and a CAT, XAT, CMAT, MAT, GMAT or ATMA score. Selection: AI decision round and a faculty interview.", source: "official",
  },
  {
    id: "lloyd", name: "Lloyd Business School, Greater Noida", programme: "PGDM 2027-29", type: "bschool",
    exams: ["CAT", "XAT", "CMAT", "MAT", "GMAT"], mode: "rolling",
    fee: "See official site", link: "https://www.lloydbusinessschool.edu.in/admissions/",
    note: "Official page says 'Admissions open for 2027'. No fixed last date published.", source: "official",
  },

  // ── Symbiosis (SNAP + institute registration) ──────────────────
  ...[
    ["sibm-pune", "SIBM Pune", "MBA 2027-29", "2026-12-12", "https://sibm.edu/mba_importantdates"],
    ["scmhrd", "SCMHRD Pune", "MBA, MBA (IDM), MBA (BA) 2027-29", "2026-12-12", "https://scmhrd.edu/programmes/mba/?tab=admission_process"],
    ["sibm-blr", "SIBM Bengaluru", "MBA, MBA (BA) 2027-29", "2026-12-28", "https://www.sibmbengaluru.edu.in/mba"],
    ["siib", "SIIB Pune", "MBA (IB), MBA (Agri Business) 2027-29", "2026-12-18", "https://siib.ac.in/admissions/admission-calendar/"],
    ["scit", "SCIT Pune", "MBA (ITBM, DS&DA, AI in Business) 2027-29", "2026-12-25", "https://www.scit.edu/mba-in-it-business-management"],
    ["siom", "SIOM Nashik", "MBA (Operations & Supply Chain) 2027-29", "2027-01-17", "https://www.siom.in/mba-operations-management"],
    ["sibm-nagpur", "SIBM Nagpur", "MBA 2027-29", "2027-01-20", "https://www.sibmnagpur.edu.in/mba-3-2/"],
  ].map(([id, name, programme, deadline, link]) => ({
    id, name, programme, type: "symbiosis", exams: ["SNAP"], opens: "2026-08-21", deadline,
    rounds: [{ label: "SNAP 2026 registration closes", date: "2026-11-30" }, { label: `${name} programme registration closes`, date: deadline }],
    fee: "₹1,000 per programme (+ SNAP fee)", link,
    note: "SNAP 2026 registration closed on 30 Nov (extended from 25 Nov). Choose this institute on the SNAP portal by its own last date.", source: "official",
  })),
];

export const TYPES = [
  { key: "all", label: "All" },
  { key: "exam", label: "Entrance exams" },
  { key: "iim", label: "IIMs" },
  { key: "iit", label: "IITs" },
  { key: "bschool", label: "Top B-schools" },
  { key: "symbiosis", label: "Symbiosis (SNAP)" },
];

const DAY = 86400000;
// Deadline counts as open until 23:59:59 IST on that date
const endOfDayIST = (iso) => new Date(`${iso}T23:59:59+05:30`).getTime();
const startOfDayIST = (iso) => new Date(`${iso}T00:00:00+05:30`).getTime();

export function computeStatus(f, now) {
  const mode = f.mode || "dated";
  const next = (f.rounds || []).filter((r) => r.date && endOfDayIST(r.date) >= now && !/exam|test \d|window ends/i.test(r.label))
    .sort((a, b) => a.date.localeCompare(b.date))[0] || null;
  if (mode === "via-cat") return { key: "viacat", label: "Via CAT form", next: null };
  if (mode === "year-round") return { key: "open", label: "Open all year", next: null };
  if (mode === "opening-soon") return { key: "soon", label: "Opening soon", next: null };
  if (mode === "rolling") return { key: "open", label: "Open", rolling: true, next: null };
  if (mode === "closed") return { key: "closed", label: "Closed", next: null };
  if (f.opens && startOfDayIST(f.opens) > now) return { key: "soon", label: "Opening soon", next };
  if (!f.deadline) return { key: "open", label: "Open", next };
  const end = endOfDayIST(f.deadline);
  if (now > end) return { key: "closed", label: "Closed", next: null };
  const days = Math.max(0, Math.ceil((end - now) / DAY) - 1);
  const closing = days <= 14;
  return { key: closing ? "closing" : "open", label: closing ? "Closing soon" : "Open", days, next };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// Rolling form with a dated early round still ahead: "Early bird till 27 Dec 2026", else "Open · no fixed last date"
export function openText(f, now = Date.now()) {
  const r = (f.rounds || []).find((x) => /early/i.test(x.label) && endOfDayIST(x.date) >= now);
  return r ? `Early bird till ${fmtDate(r.date)}` : "Open · no fixed last date";
}
// Same output on server and browser (no locale differences)
export function fmtDate(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
