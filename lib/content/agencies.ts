import type { AgencyId } from "../standards";
export interface Check { id: string; label: string; detail?: string; src?: string }
export interface AgencyInfo {
  id: AgencyId; n: string; short: string; name: string; role: string; summary: string;
  stages: { id: string; label: string; note?: string }[]; stageSource: string; stageNote?: string;
  checks: Check[]; docs: Check[]; exam: { verified: boolean; title: string; text: string; url: string };
  subjects: string[]; resources: { label: string; url: string }[]; interview: string; alerts: string[]; verified?: string;
}
const V = "Verified on the agency site Dec 21, 2026.";
export const AGENCIES: AgencyInfo[] = [
  {
    id: "gadnr", n: "01", short: "Game Warden", name: "Georgia Game Warden", role: "Georgia DNR Law Enforcement Division",
    summary: "Wildlife, boating and conservation law across Georgia’s public and private land and water.",
    stages: [
      { id: "eligibility", label: "Eligibility review" }, { id: "resume", label: "Resume preparation" }, { id: "applied", label: "Application submitted" },
      { id: "docs", label: "Supporting documentation received" }, { id: "recruiter", label: "Recruiter contacted" },
      { id: "fitness", label: "Physical agility test", note: "Course, 1.5-mile run, 25 m clothed swim" }, { id: "interview", label: "Oral interview panel", note: "Hunting, fishing, boating and outdoor knowledge, plus judgment and demeanor" },
      { id: "background", label: "Background investigation" }, { id: "polygraph", label: "Polygraph examination" },
      { id: "medical", label: "Medical exam and drug screen" }, { id: "psych", label: "Psychological evaluation" }, { id: "final", label: "Final offer" }, { id: "academy", label: "Academy date" },
    ],
    stageSource: "https://gadnrle.org/selection-process", stageNote: "DNR lists these components but does not publish a guaranteed order. Follow your recruiter’s sequence. A conditional-offer stage is not mentioned on the page.",
    checks: [
      { id: "age", label: "At least 21 years old" }, { id: "citizen", label: "U.S. citizen" }, { id: "license", label: "Eligible for a Georgia driver’s license at appointment" },
      { id: "degree", label: "Associate degree or higher, 60 semester / 90 quarter hours, or 4 years active duty with honorable discharge" },
      { id: "postexam", label: "POST Entrance Exam passed and score sent with the application", detail: "Required for applicants who are not already POST certified. A copy of the scores must be included with the application." },
      { id: "vision", label: "Distant vision 20/60, correctable to 20/40 in each eye" }, { id: "hearing", label: "Hearing loss no greater than 24 dBA average in the better ear" },
      { id: "tattoo", label: "Read the body art policy", detail: "Nothing visible in the long-sleeve duty uniform; none on hands, neck, head or face." }, { id: "drug", label: "Read the illegal drug use policy and answer it truthfully" },
    ],
    docs: [{ id: "transcript", label: "College transcript or diploma" }, { id: "post", label: "POST Entrance Exam score report" }, { id: "dl", label: "Driver’s license" }, { id: "birth", label: "Birth certificate or proof of citizenship" }, { id: "history", label: "Supplemental work history form" }],
    exam: { verified: true, title: "POST Entrance Exam", url: "https://gadnrle.org/qualifications-employment", text: "This is the only written exam DNR publishes for applicants, and only for those not yet POST certified. DNR does not publish a wildlife-law written test. Wildlife, fishing and boating knowledge is assessed in the oral interview." },
    subjects: ["ga", "post", "ethics", "interview"], interview: "gadnr",
    resources: [{ label: "Selection process", url: "https://gadnrle.org/selection-process" }, { label: "Qualifications", url: "https://gadnrle.org/qualifications-employment" }, { label: "What is a Game Warden?", url: "https://gadnrle.org/conservation-ranger" }, { label: "Careers in DNR law enforcement", url: "https://gadnrle.org/careers-le" }, { label: "2026–27 Georgia regulations", url: "https://www.eregulations.com/georgia" }, { label: "POST agility course description", url: "https://www.gpstc.org/careers-in-public-safety/become-a-police-officer/physical-agility-testing-schedule/" }, { label: "DNR Training Academy: (478) 993-4540", url: "https://gadnrle.org/selection-process" }],
    alerts: ["Confirm your POST Entrance Exam score is in your file. DNR says it must accompany the application unless you are already certified."],
  },
  {
    id: "usms", n: "02", short: "U.S. Marshals", name: "U.S. Marshals", role: "Deputy U.S. Marshal",
    summary: "Fugitive apprehension, judicial security, prisoner operations and asset forfeiture.",
    stages: [
      { id: "eligibility", label: "Eligibility review" }, { id: "resume", label: "Two-page federal resume" }, { id: "applied", label: "USAJOBS application submitted" }, { id: "assessment", label: "Online assessment" },
      { id: "fitness", label: "Fitness screening", note: "One chance to pass" }, { id: "interview", label: "Structured interview" }, { id: "conditional", label: "Tentative offer" },
      { id: "background", label: "Background investigation (SSBI)" }, { id: "medical", label: "Medical screening" }, { id: "drug", label: "Drug test" }, { id: "final", label: "Final offer" }, { id: "academy", label: "FLETC training, Glynco GA" },
    ],
    stageSource: "https://www.usmarshals.gov/careers/deputy-us-marshals/excepted-service-hiring-process", stageNote: "USMS estimates 6 to 24 months from application to end of training. The hiring page does not list a polygraph.",
    checks: [
      { id: "citizen", label: "U.S. citizen" }, { id: "age", label: "Age 21–36, appointed before 37th birthday (unless waived)" }, { id: "degree", label: "Bachelor’s degree, or qualifying experience, or a combination (GL-5)" },
      { id: "gl7", label: "Check whether you qualify above GL-5", detail: "Higher grades need law enforcement experience or related graduate study. Read the current announcement." }, { id: "mobility", label: "Willing to sign a mobility agreement and stay 3 years at the first duty station" },
      { id: "firearm", label: "Willing and able to carry a handgun" }, { id: "resume", label: "Resume held to 2 pages" }, { id: "usajobs", label: "USAJOBS profile and saved search set up" },
    ],
    docs: [{ id: "resume", label: "Two-page resume" }, { id: "transcript", label: "College transcripts" }, { id: "birth", label: "Proof of citizenship" }],
    exam: { verified: true, title: "Online assessment", url: "https://www.usmarshals.gov/careers/deputy-us-marshals/excepted-service-hiring-process", text: "USMS confirms an online assessment follows the application, but publishes no section list on the hiring page. The modules here train general competencies, not a copy of the test." },
    subjects: ["reason", "read", "write", "math", "judge", "ethics", "federal"], interview: "usms",
    resources: [{ label: "Qualifications", url: "https://www.usmarshals.gov/careers/deputy-us-marshals/qualifications" }, { label: "Hiring process", url: "https://www.usmarshals.gov/careers/deputy-us-marshals/excepted-service-hiring-process" }, { label: "Fitness standards", url: "https://www.usmarshals.gov/careers/deputy-us-marshals/fitness-standards" }, { label: "FIT Readiness Program", url: "https://www.usmarshals.gov/resources/employees/fit-readiness-program" }, { label: "District recruiting officers", url: "https://www.usmarshals.gov/careers/deputy-us-marshals/district-recruiting-officers" }],
    alerts: ["The fitness screening is a single attempt. Do not accept a date until you clear every minimum with margin."],
  },
  {
    id: "atf", n: "03", short: "ATF", name: "ATF", role: "ATF Special Agent",
    summary: "Firearms, explosives, arson and violent crime investigations.",
    stages: [
      { id: "eligibility", label: "Eligibility review" }, { id: "applied", label: "USAJOBS application submitted" }, { id: "assessment", label: "Applicant exam", note: "Verbal, quantitative and investigative reasoning. Valid one year." },
      { id: "fitness", label: "Physical Task Test", note: "Valid one year" }, { id: "interview", label: "Panel interview" }, { id: "polygraph", label: "Polygraph", note: "Valid three years" },
      { id: "medical", label: "Medical and drug test" }, { id: "background", label: "Background investigation (Top Secret)" }, { id: "final", label: "Enter on Duty letter" }, { id: "academy", label: "CITP and SABT, FLETC Glynco (27 weeks)" },
    ],
    stageSource: "https://www.atf.gov/careers/becoming-special-agent", stageNote: "ATF says most applicants take 12 to 14 months.",
    checks: [
      { id: "ranking", label: "Received ranking notice after applying" }, { id: "vendor", label: "Watching for two exam-vendor emails (link and password), including spam", detail: "ATF says the testing link and password arrive in two separate emails." }, { id: "sample", label: "Worked through ATF’s official sample question booklet" },
      { id: "travel", label: "Budgeted for self-paid PTT travel" }, { id: "mobility", label: "Willing to be reassigned anywhere in the U.S. or overseas" }, { id: "announcement", label: "Saved a copy of the job announcement applied under" },
    ],
    docs: [{ id: "resume", label: "Federal resume" }, { id: "transcript", label: "College transcripts" }, { id: "announce", label: "Job announcement copy" }],
    exam: { verified: true, title: "ATF Special Agent Exam", url: "https://www.atf.gov/careers/preparing-atf-special-agent-exam", text: "Part A Verbal Reasoning, Part B Quantitative Reasoning, Part C Investigative Reasoning. ATF publishes its own sample booklet: use it alongside these independent modules. ATF’s Q&A page also mentions a separate applicant assessment test." },
    subjects: ["reason", "read", "math", "judge", "ethics", "write", "federal"], interview: "atf",
    resources: [{ label: "Becoming a Special Agent", url: "https://www.atf.gov/careers/becoming-special-agent" }, { label: "Physical Task Test", url: "https://www.atf.gov/careers/pre-employment-physical-task-test" }, { label: "Official exam prep and samples", url: "https://www.atf.gov/careers/preparing-atf-special-agent-exam" }, { label: "Careers Q&A", url: "https://www.atf.gov/careers/questions-and-answers" }],
    alerts: ["ATF says an initial “ineligible” status before testing is normal.", "ATF’s own pages disagree about PTT retests. Train as if you get one."],
  },
  {
    id: "fbi", n: "04", short: "FBI", name: "FBI", role: "FBI Special Agent",
    summary: "National security and criminal investigations.",
    stages: [
      { id: "eligibility", label: "Eligibility review" }, { id: "recruiter", label: "Recruiter contacted" }, { id: "applied", label: "Application and screening" }, { id: "assessment", label: "Phase I test" }, { id: "selfeval", label: "PFT self-evaluation and suitability questionnaire" },
      { id: "session", label: "Informational session (Meet and Greet)" }, { id: "fitness", label: "Physical Fitness Test" }, { id: "written", label: "Phase II written assessment" }, { id: "interview", label: "Phase II panel interview" },
      { id: "conditional", label: "Conditional appointment offer" }, { id: "background", label: "Background investigation", note: "Polygraph, fingerprints, drug test" }, { id: "medical", label: "Fit for Duty medical assessment" }, { id: "final", label: "Final offer and first office ranking" }, { id: "academy", label: "Basic Field Training Course" },
    ],
    stageSource: "https://www.fbijobs.gov/special-agents/application-and-evaluation-process", stageNote: "FBI says the process takes about a year or more.",
    checks: [
      { id: "citizen", label: "U.S. citizen" }, { id: "degree", label: "Bachelor’s degree from an accredited school" }, { id: "work", label: "Qualifying professional work experience confirmed with recruiter" },
      { id: "gl9", label: "GL-9 path checked", detail: "Since July 6, 2026 an advanced degree (master’s, JD or PhD) qualifies at GL-9, as does a bachelor’s plus one year of sworn service." },
      { id: "license", label: "Valid driver’s license" }, { id: "clearance", label: "Read the clearance and employment disqualifier pages" }, { id: "mobility", label: "Available for assignment anywhere" }, { id: "selfeval", label: "PFT self-evaluation completed at 10+ points" },
    ],
    docs: [{ id: "resume", label: "Resume" }, { id: "transcript", label: "College transcripts" }, { id: "selfeval", label: "Signed PFT self-evaluation form" }],
    exam: { verified: true, title: "Phase I test and Phase II written", url: "https://www.fbijobs.gov/special-agents/application-and-evaluation-process", text: "The FBI confirms a computer-based Phase I test, then a Phase II written assessment and panel interview. The current page does not list Phase I sections, so section lists found elsewhere are unverified here." },
    subjects: ["reason", "read", "write", "math", "judge", "ethics", "federal"], interview: "fbi",
    resources: [{ label: "Application and evaluation", url: "https://www.fbijobs.gov/special-agents/application-and-evaluation-process" }, { label: "Physical requirements", url: "https://www.fbijobs.gov/special-agents/physical-requirements" }, { label: "PFT self-evaluation form", url: "https://www.fbijobs.gov/file-repository/pft-self-evaluation-form.pdf/view" }, { label: "Testing overview guide", url: "https://www.fbijobs.gov/file-repository/guide_testingoverview.pdf/view" }, { label: "Eligibility", url: "https://www.fbijobs.gov/eligibility" }],
    alerts: ["The PFT order is now pull-ups, 300 m sprint, push-ups, 1.5-mile run. Older guides list a different test."],
  },
  {
    id: "delta", n: "05", short: "Delta Force", name: "Delta Force", role: "1st Special Forces Operational Detachment-Delta, U.S. Army",
    summary: "The Army’s special mission unit for counterterrorism and hostage rescue. Open to serving Soldiers only, so this track starts with the Army.",
    stages: [
      { id: "eligibility", label: "Eligibility review" }, { id: "recruiter", label: "Army recruiter: 18X conversation", note: "18X is the contract that lets a civilian enlist straight toward Special Forces. Rangers are another common route into Delta." },
      { id: "asvab", label: "ASVAB and enlistment medical", note: "18X needs a TECH score of 110 or higher" }, { id: "enlist", label: "18X contract signed", note: "This is a full-time military commitment. Get every promise in writing." },
      { id: "basic", label: "Basic and advanced individual training" }, { id: "airborne", label: "Airborne School" }, { id: "sfpc", label: "Special Forces Preparation Course", note: "6 weeks" },
      { id: "sfas", label: "Special Forces Assessment and Selection", note: "24 days" }, { id: "sfqc", label: "Special Forces Qualification Course", note: "53 weeks. Ends with the Green Beret." },
      { id: "service", label: "Time and record on a team", note: "Reported, not official: E-4 to E-8, age 22 or older, 2.5 years left to serve" }, { id: "prescreen", label: "Delta recruiting and pre-screening", note: "Reported, not official" },
      { id: "selection", label: "Delta Assessment and Selection", note: "Reported, not official: about a month. Most candidates do not finish." }, { id: "otc", label: "Operator Training Course", note: "Reported, not official: about 6 months" },
    ],
    stageSource: "https://www.goarmy.com/careers-and-jobs/specialty-careers/special-ops/special-forces", stageNote: "Stages 2 to 9 follow the Army’s Special Forces page. Stages 10 to 13 come from public reporting, because Delta publishes no official process.",
    checks: [
      { id: "age", label: "Age 18 to 34 for an 18X contract", detail: "From the Army’s Special Forces page. Some guides list a lower limit, so have the recruiter confirm your cutoff date." },
      { id: "recruiter", label: "Asked an Army recruiter specifically about 18X" }, { id: "family", label: "Talked the commitment through at home", detail: "Active duty means moves, long training absences and deployments." },
      { id: "citizen", label: "U.S. citizen" }, { id: "asvab", label: "ASVAB TECH score of 110 or higher" }, { id: "airborne", label: "Willing and able to attend Airborne School" },
      { id: "clearance", label: "Eligible for a Secret clearance" }, { id: "body", label: "Meets the Army waist-to-height standard" }, { id: "tradeoff", label: "Compared this against the law enforcement tracks", detail: "Enlisting would put those applications on hold, and several have their own age limits." },
    ],
    docs: [{ id: "birth", label: "Birth certificate or proof of citizenship" }, { id: "ssn", label: "Social Security card (keep the number out of this app)" }, { id: "transcript", label: "College transcripts and diploma" }, { id: "medical", label: "Medical records for the enlistment exam" }],
    exam: { verified: true, title: "ASVAB", url: "https://www.goarmy.com/careers-and-jobs/specialty-careers/special-ops/special-forces", text: "The ASVAB is the written test for enlisting. The Army lists a TECH score of 110 or higher for 18X. The math, reading and reasoning modules here build the same general skills. They are not a copy of the test." },
    subjects: ["math", "read", "reason", "judge", "ethics"], interview: "delta",
    resources: [{ label: "Army Special Forces: requirements and steps", url: "https://www.goarmy.com/careers-and-jobs/specialty-careers/special-ops/special-forces" }, { label: "Army Fitness Test", url: "https://www.army.mil/aft/" }],
    alerts: ["You cannot apply to Delta Force as a civilian. The first real step is a conversation with an Army recruiter about 18X.", "Anything marked “reported” comes from public reporting. Delta does not publish its requirements."],
    verified: "Read on the Army’s sites Dec 23, 2026.",
  },
];
export const VERIFIED_NOTE = V;
export const agency = (id: string) => AGENCIES.find((a) => a.id === id);
/** Used for agencies the owner adds. Nothing about standards is assumed. */
export const GENERIC_STAGES = ["Eligibility review", "Resume preparation", "Application submitted", "Recruiter contacted", "Supporting documentation received", "Assessment invitation", "Written assessment", "Physical fitness test", "Interview", "Conditional offer", "Background investigation", "Medical examination", "Psychological assessment", "Polygraph", "Final offer", "Academy date"].map((label) => ({ id: label.toLowerCase().replace(/\W+/g, "-"), label }));
