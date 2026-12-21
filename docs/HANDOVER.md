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
- Stack: static HTML, CSS and JS with no framework. `src/splitlira.js` holds the pure logic (integer cents). `src/app.js` holds the UI. Tests use Node's built-in runner: `npm test`, 23/23 passing.
- Files: README.md, SPEC.md (R1–R9, A1–A23 in Given/When/Then), tests/acceptance.test.js, CLAUDE.md, AI_USE.md, .claude/agents/ (architect, tester, reviewer), index.html, style.css
- Feedback form (anonymous, no sign-in): https://docs.google.com/forms/d/e/1FAIpQLSfIgWM0A1Q9ZNjiYMYSvxOglIAYPdjc8g8ptcDTpRF9MpMMOw/viewform. It is linked from the app's "Give feedback" button.
- Form responses (owner: Nabih's Google account): https://docs.google.com/forms/d/1rHE9zOKXQsgmd7QC-HaU0mgC25ix5xhJpoaDTcln_eo/edit#responses

## Milestones
| Milestone | Due | Points | Status |
|---|---|---|---|
| M1: Pitch + team + 3 agent drafts | Dec 6 | 5 | Submitted |
| M2: Live v1 | Dec 13 | 15 | Submitted Dec 12. Graded commit ff9852e |
| M3: Real users + final submission | Dec 20, 23:59 | 60 | Submitted |
| Demo + individual oral | Tue Dec 22, in class | 20 | Prepare: 10-min live demo plus individual questions on any code or agent |

### M3 requirements (from Moodle)
Online text: public link, GitHub repo link, commit hash to grade.
Upload: report.pdf (4–6 pages) covering problem, design, users and what they said, results against SPEC.md, limitations, and an appendix with the AI Use Disclosure and AGENTS section.
Evidence of 10+ real users outside the class (sign-up count, screenshots, feedback form results). No passwords or private data.

Grading: working product vs spec 20 · real users and improvement 15 (10+ users, changes made from feedback) · 3 agents 10 (clear roles, limited tools, real use logged in AI_USE.md) · code quality and Git 5 (regular commits from every member) · report + AI_USE.md 10.

## Where things stand (Dec 21)
- Commits: 5 by Hassan (b89bac9, 66bde12, 10ec1b8, 8a5ed51, ff7fdc4), merged through pull requests #1–#3, in addition to Nabih's commits.
- Tests: 23/23 passing (A1–A23). SPEC.md has R1–R9 and A1–A23.
- Collaborators: HassanHomayed accepted (collaborator since Dec 12). MarounAttiehAUST's invite was re-sent on Dec 19 and is pending.
- Feedback form: 10 responses, 7 from outside the class.
- M3: submitted on Dec 20 with graded commit 11b5e0e, report.pdf and the form summary.
- Report: report.pdf was submitted for M3. docs/report.html in the repo is an earlier draft.

## Remaining work
1. Prepare the 10-minute demo and the individual oral for Tue Dec 22.

## Rules to keep
- Never invent users, feedback, quotes or commits. Everything in the report must be real.
- No real passwords, payments or personal data. No secrets in the repo.
- Every member commits their own work and can explain every part of the code.
- Disclose all AI use in AI_USE.md.
