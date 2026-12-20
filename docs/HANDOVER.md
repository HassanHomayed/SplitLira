# SplitLira: project handover (CCE395 Project 2, Team 2)

Paste this whole file into a new Claude chat and say: "Continue this project from where it stopped."

## Team and course
- Team 2: Nabih Harb (GitHub: NabihHarb) and Hassan Homayed (GitHub: HassanHomayed)
- Course: CCE395 / MTE395 Special Topics, AUST, Fall 2026. Instructor: Mr. Maroun Attieh (GitHub: MarounAttiehAUST)
- Moodle course: https://aust.mrooms.net (M2 assignment id=543976, M3 id=543977, Demo id=543978)

## Project
SplitLira is a web app that splits a group bill paid in mixed USD and LBP. It shows each person's fair share and who pays whom, with every payment in both $ and LBP.

- Live app: https://nabihharb.github.io/SplitLira/ (GitHub Pages, main branch, root)
- Repo: https://github.com/NabihHarb/SplitLira (public)
- Stack: static HTML, CSS and JS with no framework. `src/splitlira.js` holds the pure logic (integer cents). `src/app.js` holds the UI. Tests use Node's built-in runner: `npm test`, 14/14 passing.
- Files: README.md, SPEC.md (R1–R8, A1–A14 in Given/When/Then), tests/acceptance.test.js, CLAUDE.md, AI_USE.md, .claude/agents/ (architect, tester, reviewer), index.html, style.css
- Feedback form (anonymous, no sign-in): https://docs.google.com/forms/d/e/1FAIpQLSfIgWM0A1Q9ZNjiYMYSvxOglIAYPdjc8g8ptcDTpRF9MpMMOw/viewform. It is linked from the app's "Give feedback" button.
- Form responses (owner: Nabih's Google account): https://docs.google.com/forms/d/1rHE9zOKXQsgmd7QC-HaU0mgC25ix5xhJpoaDTcln_eo/edit#responses

## Milestones
| Milestone | Due | Points | Status |
|---|---|---|---|
| M1: Pitch + team + 3 agent drafts | Dec 6 | 5 | Submitted |
| M2: Live v1 | Dec 13 | 15 | Submitted Dec 12. Graded commit ff9852e |
| M3: Real users + final submission | Dec 20, 23:59 | 60 | NOT submitted when this note was written |
| Demo + individual oral | Tue Dec 22, in class | 20 | Prepare: 10-min live demo plus individual questions on any code or agent |

### M3 requirements (from Moodle)
Online text: public link, GitHub repo link, commit hash to grade.
Upload: report.pdf (4–6 pages) covering problem, design, users and what they said, results against SPEC.md, limitations, and an appendix with the AI Use Disclosure and AGENTS section.
Evidence of 10+ real users outside the class (sign-up count, screenshots, feedback form results). No passwords or private data.

Grading: working product vs spec 20 · real users and improvement 15 (10+ users, changes made from feedback) · 3 agents 10 (clear roles, limited tools, real use logged in AI_USE.md) · code quality and Git 5 (regular commits from every member) · report + AI_USE.md 10.

## Where things stood (Dec 20, about 23:00)
- Commits: 5, all by NabihHarb. The last is 388a5c2, which added the "Give feedback" button. Hassan had 0 commits.
- Collaborators: HassanHomayed accepted (collaborator since Dec 12). MarounAttiehAUST's invite was re-sent on Dec 19 and is pending.
- Feedback form: 1 response as of Dec 19 (outside the class, phone, ease 5/5, result correct, would use again, comment: "Nothing to improve for now"). The count may have grown since then.
- Report draft: source is docs/report.html in the repo (print it to PDF from a browser; the 3 app screenshots fig_input.png, fig_result.png, fig_error.png need to be retaken and placed next to it). Nabih also has report_DRAFT.pdf. The problem, design, results-vs-SPEC, limitations and agents table are written. The yellow placeholders need: user numbers, quotes and themes, changes made from feedback, real Claude Code agent runs (best and worst moment per agent), and evidence screenshots.

## Remaining work
1. Get 10+ real users from outside the class to use the app and fill in the form.
2. Make 1–2 improvements based on real feedback, with a test for each. Hassan commits some of them from his own account.
3. Run each agent in Claude Code at least once and log the prompt plus its best and worst moment in AI_USE.md.
4. Fill the report placeholders with real data, export report.pdf, and submit M3 on Moodle (link, repo, final commit hash, report.pdf, evidence).
5. Prepare both members for the demo and the individual oral.

## Rules to keep
- Never invent users, feedback, quotes or commits. Everything in the report must be real.
- No real passwords, payments or personal data. No secrets in the repo.
- Every member commits their own work and can explain every part of the code.
- Disclose all AI use in AI_USE.md.
