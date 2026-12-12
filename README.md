# SplitLira

**Split a group bill paid in mixed US dollars and Lebanese lira, and see who owes whom.**

🔗 **Live app:** https://nabihharb.github.io/SplitLira/

Enter the bill total (in $ or LBP), the exchange rate, and what each person actually paid in $ and/or LBP. SplitLira shows everyone's fair share and the shortest list of payments to settle up, for example *"Karim pays Rami $14.00 or 1,260,000 LBP"*. You can copy the result straight into WhatsApp.

There is no sign-up, and nothing you type leaves your phone.

## Team 2: CCE395 Project 2 "Idea to Launch"
- Nabih Harb
- Hassan Homayed

## Run it locally

You need [Node.js](https://nodejs.org) 18 or newer for the tests. The app itself is plain HTML, CSS and JS.

```bash
git clone https://github.com/NabihHarb/SplitLira.git
cd SplitLira
npm test          # runs the acceptance tests A1 to A14 (no install needed)
npm start         # serves the app at http://localhost:3000
```

Or use any static server, for example `python3 -m http.server`, and open the printed URL.

## Project files

| Path | What it is |
|------|------------|
| `index.html`, `style.css` | The page (mobile first) |
| `src/splitlira.js` | Core logic: validation, equal split in integer cents, settle-up, rounding |
| `src/app.js` | UI wiring and localStorage |
| `SPEC.md` | Requirements R1 to R8 and acceptance criteria A1 to A14 (Given / When / Then) |
| `tests/acceptance.test.js` | One test per acceptance criterion |
| `.claude/agents/` | Our 3 Claude Code agents: `architect`, `tester`, `reviewer` |
| `CLAUDE.md` | Project rules for Claude |
| `AI_USE.md` | AI use disclosure: tools, prompts, agent log, fixes |

## Deployment

GitHub Pages serves the `main` branch root. Every push to `main` updates the live link.

## Privacy

SplitLira makes no network requests and stores your last bill only in your browser's `localStorage`. Use "Start over" to clear it.
