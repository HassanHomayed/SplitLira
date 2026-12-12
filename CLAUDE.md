# CLAUDE.md: project rules for SplitLira

SplitLira splits one group bill paid in mixed USD and LBP and shows who owes whom. It has **one core feature**. Do not add others unless SPEC.md is updated first.

## Stack
- Static site: `index.html`, `style.css`, `src/app.js` (UI), `src/splitlira.js` (pure logic).
- No framework, no build step, no runtime dependencies. Hosted on GitHub Pages from `main`.
- Tests: Node 18+ built-in runner. Run `npm test`.

## Workflow
1. **Spec first.** Every change maps to a requirement (R#) and acceptance criterion (A#) in SPEC.md. If it is not in the spec, update the spec first.
2. **Plan** with the `architect` agent. It reads only and never edits.
3. Build the smallest change that meets the criterion.
4. **Test** with the `tester` agent. Each A# has exactly one test named `A#_...` in `tests/acceptance.test.js`.
5. **Review** with the `reviewer` agent before every commit. Commit only on APPROVE.
6. Log anything significant in AI_USE.md: the prompt, which agent, and what you fixed.

## Code rules
- All money math happens in **integer US cents** inside `src/splitlira.js`. Never do currency math in the UI.
- LBP is shown rounded to the nearest 1,000. USD is shown to 2 decimals.
- Keep `src/splitlira.js` free of DOM code so it stays testable.
- Escape every user-typed string before inserting it into HTML (see `esc()` in `app.js`).
- Mobile first: tap targets of at least 44px, and it must work at 360px width.

## Safety rules
- No secrets in the repo. If a key is ever needed, it goes in an environment variable and `.env` stays git-ignored.
- No real passwords, payments or personal data. Use made-up names in tests.
- No network calls from the app. Data stays in the browser (`localStorage`).
- Never force-push to `main`. Each team member commits their own work.

## Commands
- `npm test`: run all acceptance tests
- `npm start`: serve locally at http://localhost:3000 (or open `index.html` through any static server)
