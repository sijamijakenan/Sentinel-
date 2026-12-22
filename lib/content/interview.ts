export interface IQ { id: string; q: string; tag: string; ag?: string; guide: string }
export const IQS: IQ[] = [
  { id: "about", tag: "Opening", q: "Tell us about yourself.", guide: "Present, past, future in 90 seconds. Current work, the thread that led here, why this badge. Leave your life story out." },
  { id: "whyle", tag: "Motivation", q: "Why law enforcement?", guide: "One real moment or reason, then what you have done about it. Skip “I want to help people” unless you attach proof." },
  { id: "leave", tag: "Motivation", q: "Why would you leave corporate employment for this?", guide: "Answer pay, schedule and risk directly. The panel wants to know you have counted the cost with your family." },
  { id: "agencyq", tag: "Motivation", q: "Why this agency and not another one?", guide: "Name the mission, a specific unit or duty, and how your background fits. If you applied elsewhere, say so honestly." },
  { id: "whygw", tag: "Motivation", ag: "gadnr", q: "Why do you want to be a Georgia Game Warden?", guide: "Tie your own time on Georgia water to protecting it. Mention boating safety, education and solo rural work, not just fishing." },
  { id: "integrity", tag: "Integrity", q: "Tell us about a time you did the right thing when it cost you something.", guide: "Name the cost. Small and true beats dramatic and vague." },
  { id: "mistake", tag: "Integrity", q: "Describe a mistake you made at work and how you handled it.", guide: "Own it in the first sentence. Spend most of the answer on the fix and the habit you changed." },
  { id: "difficult", tag: "People", q: "Tell us about dealing with a difficult person.", guide: "Describe behavior, not labels. Show how you listened, set a limit and kept the work moving." },
  { id: "ethics", tag: "Ethics", q: "A fellow officer asks you to leave something out of a report. What do you do?", guide: "State the answer first: no, the report is complete and truthful. Then how you would say it and who you would tell." },
  { id: "pressure", tag: "Pressure", q: "Tell us about performing under serious time pressure.", guide: "Give the real deadline and stakes. Show how you ranked tasks and what you let go." },
  { id: "failure", tag: "Integrity", q: "What is your biggest professional failure?", guide: "Choose a real one. Avoid disguised strengths." },
  { id: "lead", tag: "Leadership", q: "Describe a time you led a team through a problem.", guide: "Say what you decided, not only what the team did. Include one person you developed or corrected." },
  { id: "team", tag: "Teamwork", q: "Tell us about a team success where you were not the leader.", guide: "Give credit by role. Show you can follow." },
  { id: "conflict", tag: "People", q: "Describe a conflict with a coworker or vendor and how it ended.", guide: "Explain their side fairly before yours. End on the working relationship." },
  { id: "family", tag: "Life", q: "How does your family feel about nights, weekends, holidays and possible relocation?", guide: "Have the conversation at home before you answer this one. Be specific about what you agreed." },
  { id: "outdoors", tag: "Knowledge", ag: "gadnr", q: "What is your experience with hunting, fishing and boating?", guide: "Be exact about what you have and have not done. Say how you are closing gaps. DNR’s panel asks about all three." },
  { id: "bust", tag: "Judgment", ag: "gadnr", q: "You stop a father fishing with his kids. He has no license and is polite. Walk us through it.", guide: "Safety, greeting, reason, identification, facts, decision and explanation. Show discretion within policy and treat everyone the same." },
  { id: "bui", tag: "Judgment", ag: "gadnr", q: "You are alone on the lake at dusk and see a boat weaving near swimmers. What do you do?", guide: "Protect life first, communicate your location, stop the boat safely, assess, document. Say when you would call for help." },
  { id: "friend", tag: "Ethics", q: "You stop a friend for a violation. What happens next?", guide: "Same standard for everyone. Mention disclosing the relationship and asking another officer to take it." },
  { id: "transfer", tag: "Skills", q: "How does a finance and procurement background help you in this job?", guide: "Translate: records analysis, documentation that survives audit, interviewing vendors, spotting what does not reconcile. Stay modest about fieldwork." },
  { id: "fugitive", tag: "Judgment", ag: "usms", q: "You are assigned to courtroom security for months, not fugitive work. How do you handle it?", guide: "Judicial security is a core Marshals mission. Show you know that." },
  { id: "atfq", tag: "Motivation", ag: "atf", q: "What does ATF do that no other agency does?", guide: "Firearms and explosives regulation together with criminal enforcement, tracing and arson work. Learn it from atf.gov." },
  { id: "fbiq", tag: "Motivation", ag: "fbi", q: "Which FBI core competency is your weakest?", guide: "The FBI publishes six: collaboration, communication, initiative, organizing and planning, problem solving and judgment, professionalism and leadership. Pick one honestly." },
  { id: "close", tag: "Closing", q: "Do you have anything to add?", guide: "Yes. One sentence of fit, one of commitment, thank them. Stop talking." },
];
export const RUBRIC = [
  { id: "direct", label: "Answered the question in the first 15 seconds" }, { id: "specific", label: "Used a real, specific example" }, { id: "own", label: "Said “I” for my own actions" },
  { id: "result", label: "Gave a result or lesson" }, { id: "calm", label: "Steady pace, few fillers" }, { id: "honest", label: "Everything was accurate" },
];
/** Prompts only. The app never writes an accomplishment for the owner. */
export const TRANSLATE = [
  { from: "Financial analysis", to: "Evidence review and pattern recognition", ask: "When did you find a number that did not reconcile? How did you trace it, and who did you tell?" },
  { from: "Procurement", to: "Integrity with money and vendors", ask: "When did a vendor offer something, push a boundary, or miss a commitment? What did you do?" },
  { from: "Business operations", to: "Organizing work under competing demands", ask: "What process broke, and what did you do in the first hour?" },
  { from: "Supporting senior leadership", to: "Briefing clearly up a chain of command", ask: "When did you have to give a leader bad news? What exactly did you say?" },
  { from: "Problem solving", to: "Judgment with incomplete information", ask: "When did you have to decide before you had all the facts?" },
  { from: "Process improvement", to: "Initiative", ask: "What did you change without being told to? What measurable difference did it make?" },
  { from: "Working with vendors", to: "De-escalation and firm communication", ask: "Describe the angriest conversation. How did it start and end?" },
  { from: "Managing deadlines", to: "Performing under pressure", ask: "What was the tightest deadline, and what did you choose not to do?" },
  { from: "Outdoor recreation and fishing", to: "Field knowledge and commitment to the resource", ask: "When did you see a violation or unsafe boating? What did you do? What would you do now?" },
  { from: "CDL training and testing", to: "Safety discipline and following procedure", ask: "What did pre-trip inspection teach you about checklists? Did you ever fail a step and redo it?" },
];
