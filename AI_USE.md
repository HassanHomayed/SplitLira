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
| 2026-12-20 | reviewer (Claude Code), run by Hassan | Review the whole project, not only the diff, for bugs, edge cases and mismatches with SPEC.md | CHANGES NEEDED. 14/14 tests passed, but two blocking issues: the summary and results table showed the first person's share as everyone's share (wrong on uneven splits, e.g. $10 split 3 ways), and the feedback link had no spec entry. 8 low-severity notes kept for later. |
| 2026-12-20 | architect (Claude Code), run by Hassan | Plan the fix for both blocking issues after SPEC.md was updated (R3/R8 wording, new R9, A15, A16) | Plan: add `shareLbp` to each row in `computeShares` so the UI does no currency math, print one share line per person in `summaryText`, show LBP under USD in the Share cell, rewrite the A13 check, add A15 and A16. Flagged that `index.html` already met A16. Plan followed. |
| 2026-12-20 | tester (Claude Code), run by Hassan | Update A13 and add A15 and A16 in `tests/acceptance.test.js`, then run `npm test` | A13 rewritten for the new per-person summary lines. A15 and A16 added. 16/16 pass. |
| 2026-12-20 | reviewer (Claude Code), run by Hassan | Review the uncommitted diff for the two fixes | APPROVE, 16/16 pass. Notes, not blocking: check the table at 360px with very large LBP totals; A16 does not check the GitHub link; per-person LBP shares are rounded separately, so they can add up to slightly more or less than the bill in LBP (allowed by R6). |
| 2026-12-20 | architect (Claude Code), run by Hassan | Plan fixes for the 8 low-severity review items after SPEC.md was updated (R2, R5-R8; A7, A8, A14 reworded; new A17-A22) | Plan: stricter `parseAmount` plus `checkAmount` for clear errors, rate range 1,000-1,000,000 and a $1,000,000 cap, `result.gap` and `gapNote` to explain an absorbed rounding gap, `parseSavedState` for localStorage, a DOM-free `copyWithFallback` so copy failure can be tested in Node, 44px tap targets and a scrolling table wrapper. Plan followed. |
| 2026-12-20 | tester (Claude Code), run by Hassan | Update A7, A8 and A14, add A17 to A22, run `npm test` | A8's old "must be 0 or more" check replaced. A7 now covers overpaid, A14 also checks external stylesheets, images and fonts. A17-A22 added. 22/22 pass. |
| 2026-12-20 | reviewer (Claude Code), run by Hassan | Review the uncommitted diff for the low-severity fixes | APPROVE, 22/22 pass. Notes, not blocking: no-break spaces pasted as thousands separators are now rejected; a 300+ digit amount says "not a number" instead of "too large"; two A21 checks read `app.js` source text and may break on harmless refactors; A20's wording does not list the "more than 20 saved people" case. |
| 2026-12-20 | architect (Claude Code), run by Hassan | Plan the fix for the no-break space regression after SPEC.md R2 was updated and A23 added | Plan: widen the space alternative in `AMOUNT_RE` to normal space, U+00A0 and U+202F, and strip the same characters in `parseAmount`; `checkAmount` needs no change. Accept mixed kinds of space (simpler, spec only forbids commas with spaces). Plan followed. Fixed: the first build wrote the invisible characters themselves into the source; replaced them with `\u00A0` / `\u202F` escapes. |
| 2026-12-20 | tester (Claude Code), run by Hassan | Add A23 and run `npm test` | A23 added. 23/23 pass. Fixed: the first write turned the `\u` escapes into raw invisible characters; replaced them with escape text and re-ran. |
| 2026-12-20 | reviewer (Claude Code), run by Hassan | Review the uncommitted diff for the no-break space fix | APPROVE, 23/23 pass, no raw invisible characters in any file. Suggested two wording-only SPEC.md clarifications (mixing kinds of space is allowed; A23 also covers an end-to-end split), which were applied. |

> The v1 entries above were done by Claude in the Claude app following our agent instructions. From now on, run the agents in Claude Code (`claude` in the repo, then for example "use the reviewer agent on my staged changes") and add a row for each real run.

## What we fixed or changed from the AI output
- Test script glob fixed (see the agent log).
- The A10 test data was adjusted so that the payments really add up to the bill.
- Uneven splits: the summary and results table showed one "each share" amount taken from the first person, so on a $10 bill split 3 ways two people were told $3.34 instead of $3.33. Each person's own share is now shown in USD and LBP (A15).
- The feedback link was added before the spec covered it. SPEC.md now has R9 and A16 for it.
- Low-severity review items: an absorbed rounding gap is now explained under the table (A17); the rate must be 1,000-1,000,000 and amounts are capped at $1,000,000 (A18); "1,2,3" and too many decimals are rejected with clear messages, and "5." is accepted (A19); bad saved data no longer breaks the page (A20); "Copied!" only shows when copying worked (A21); tap targets are at least 44px and the result table scrolls inside its box (A22).
- Regression from the stricter parser: thousands separators pasted as no-break spaces (U+00A0, U+202F) were rejected. They are accepted again (A23).
- Mobile layout: person rows now stack (name on its own line, then $ / LBP / remove) at widths under 480px.

## What the AI did not do
- No real user data was used. All test names (Rami, Lea, Karim…) are made up.
- No API keys or secrets exist in this project.
