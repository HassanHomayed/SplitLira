# AI_USE.md: AI use disclosure

AI use is expected in CCE395 and is disclosed here. Both team members can explain every part of the code.

## Tools used

| Tool | Used for |
|------|----------|
| Claude (Anthropic), agent mode in the Claude app | Drafted the M1 pitch and the 3 agent files. Built v1 (M2): the spec, core logic, UI, tests and docs. Created the GitHub repo and set up GitHub Pages. |
| Claude Code (CLI) with our 3 agents in `.claude/agents/` | Planning, testing and reviewing changes from v1 onward (see the agent log) |

## Key prompts

1. **M1 (Dec 6):** asked Claude to draft a one-page pitch for a mixed USD/LBP bill splitter and three agents (architect, tester, reviewer), each with one job and limited tools.
2. **M2 (Dec 12):** *"now go check what M2 is about and do it also open GitHub and do the project file … and submit what's needed"*. Claude read the M2 brief and our M1 files on Moodle, then built v1 to match.
3. **Within the M2 build:** Claude wrote SPEC.md first (R1 to R8, A1 to A14), then the logic in integer cents, then one test per criterion, then the UI.

## Agent log

| Date | Agent (role) | Task | Result |
|------|--------------|------|--------|
| 2026-12-12 | Architect role | Plan v1 from SPEC.md: keep the pure logic in `src/splitlira.js` and the DOM in `src/app.js`, do the math in integer cents, flag rounding and tolerance risks | Plan followed. Risk flagged: LBP payments convert to fractions of a cent, so a $0.02 tolerance plus gap absorption were added (R6). |
| 2026-12-12 | Tester role | Write A1 to A14 and run `npm test` | First run failed because `node --test tests/` did not find the files. Changed to `node --test tests/*.test.js`. 14/14 pass. |
| 2026-12-12 | Reviewer role | Grep for secrets, check against the spec, check XSS on names | No secrets. User names are escaped with `esc()` before being put into HTML. APPROVE. |

> The v1 entries above were done by Claude in the Claude app following our agent instructions. From now on, run the agents in Claude Code (`claude` in the repo, then for example "use the reviewer agent on my staged changes") and add a row for each real run.

## What we fixed or changed from the AI output
- Test script glob fixed (see the agent log).
- The A10 test data was adjusted so that the payments really add up to the bill.
- Mobile layout: person rows now stack (name on its own line, then $ / LBP / remove) at widths under 480px.

## What the AI did not do
- No real user data was used. All test names (Rami, Lea, Karim…) are made up.
- No API keys or secrets exist in this project.
