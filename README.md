# SplitLira

**Split a group bill paid in mixed US dollars and Lebanese lira, and see who owes whom.**

🔗 **Live app:** https://nabihharb.github.io/SplitLira/

Enter the bill total (in $ or LBP), the exchange rate, and what each person actually paid in $ and/or LBP. SplitLira shows each person's own share in $ and LBP (if the bill doesn't divide evenly, the extra cents go to the first people in the list) and the shortest list of payments to settle up, for example *"Karim pays Rami $14.00 or 1,260,000 LBP"*. You can copy the result straight into WhatsApp.

Tried it? Use the **Give feedback** button on the page (a 1-minute anonymous form).

There is no sign-up, and nothing you type leaves your phone.

## Team 2: CCE395 Project 2 "Idea to Launch"
- Nabih Harb
- Hassan Homayed

## Run it locally

You need [Node.js](https://nodejs.org) 18 or newer for the tests. The app itself is plain HTML, CSS and JS.

```bash
git clone https://github.com/NabihHarb/SplitLira.git
cd SplitLira
npm test          # runs the acceptance tests A1 to A23 (no install needed)
npm start         # serves the app at http://localhost:3000
```

Or use any static server, for example `python3 -m http.server`, and open the printed URL.

## Project files

| Path | What it is |
|------|------------|
| `index.html`, `style.css` | The page (mobile first) |
| `src/splitlira.js` | Core logic: validation, equal split in integer cents, settle-up, rounding |
| `src/app.js` | UI wiring and localStorage |
| `SPEC.md` | Requirements R1 to R9 and acceptance criteria A1 to A23 (Given / When / Then) |
| `tests/acceptance.test.js` | One test per acceptance criterion |
| `docs/MANUAL_TEST.md` | Manual test results on the live link (iPhone and MacBook Air, Safari) |
| `docs/report.pdf` | Final report submitted for M3 |
| `.claude/agents/` | Our 3 Claude Code agents: `architect`, `tester`, `reviewer` |
| `CLAUDE.md` | Project rules for Claude |
| `AI_USE.md` | AI use disclosure: tools, prompts, agent log, fixes |

## How we use our agents

Every change starts with an update to `SPEC.md` if needed, then goes through our 3 Claude Code agents in `.claude/agents/`:

1. **architect** reads the spec and code and plans the smallest change. It never edits.
2. **tester** writes one `A#_...` test per acceptance criterion and runs `npm test`.
3. **reviewer** checks the diff for bugs, secrets and spec mismatches. We commit only after it says APPROVE.

Each agent run is logged in `AI_USE.md`.

## Deployment

GitHub Pages serves the `main` branch root. Every push to `main` updates the live link.

## Privacy

SplitLira makes no network requests and stores your last bill only in your browser's `localStorage`. Use "Start over" to clear it. The feedback form and the GitHub link are ordinary links that open only if you tap them.
