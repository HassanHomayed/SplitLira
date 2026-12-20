# SplitLira: Specification

**Team 2:** Nabih Harb, Hassan Homayed · CCE395 Project 2 "Idea to Launch"

## Problem

In Lebanon, one restaurant bill is often paid partly in US dollars and partly in Lebanese lira by several people. Working out who still owes whom, at which rate and in which currency, takes minutes of calculator math and someone usually over- or under-pays. Most bill-splitting apps assume a single currency.

## User

University students in Lebanon (starting at AUST) who share costs in groups of 3 to 8 friends and pay with a mix of USD and LBP.

## Core feature

**Mixed-currency bill split.** You enter the bill total, the exchange rate, the people, and what each person actually paid in USD and/or LBP. SplitLira shows each person's fair share and the shortest list of payments to settle up, with each payment given in both USD and LBP.

## Out of scope (v1)

Accounts and sign-up, saving bills on a server, real payments, uneven or item-by-item splits, tips and service charges as separate fields, and multiple bills.

## Requirements

| ID | Requirement |
|----|-------------|
| R1 | The user enters a bill total, chooses whether the total is in USD or LBP, and enters the exchange rate in LBP per 1 USD. |
| R2 | The user enters 2 to 20 people. For each person they enter a name, the USD paid, and the LBP paid. A blank amount counts as 0. Amounts may contain thousands separators (`1,250,000` or `1 250 000`), but only in groups of 3 digits (`1,2,3` is rejected). A space separator may be a normal space, a no-break space (U+00A0) or a narrow no-break space (U+202F), as pasted from phones and French-format numbers. Commas and spaces are not mixed in one amount; the three kinds of space may be mixed. A trailing dot (`5.`) reads as `5`. USD amounts have at most 2 decimals, and LBP amounts are whole numbers. |
| R3 | The bill is split **equally**. Each person's own share is shown next to their name in USD and LBP. If the bill does not divide evenly, leftover cents go one each to the first people in the list, so the shares always add up to the bill. |
| R4 | SplitLira shows a settle-up list. Each line reads "A pays B $X or Y LBP". The list has at most (people − 1) payments, and after the payments every balance is 0. |
| R5 | Invalid input shows a clear error message and no settle-up list. This covers a missing or zero total, a missing or zero rate, a rate outside 1,000 to 1,000,000 LBP per $1 (catches `89.5` typed for `89,500`), an amount that is not a number (the message says "is not a number"), negative amounts (the message says "cannot be negative"), a bill total or a person's payment worth more than $1,000,000, a missing or duplicate name, fewer than 2 or more than 20 people, and payments that add up to less or more than the bill. |
| R6 | Rounding: USD is exact to $0.01. LBP amounts are rounded to the nearest 1,000 LBP. Payments may differ from the bill by up to $0.02 (to allow for LBP rounding). Any such gap is absorbed so balances still settle exactly. When a gap is absorbed, the results say how much it was and whose balance it was taken from, so every row can still be checked as Paid − Share = Balance (± that gap). |
| R7 | The page works on a phone and a laptop from a public link, without sign-up. Inputs stay in the browser (localStorage only), and no data is sent to a server. Saved data that is missing or not in the expected shape is ignored, and the form starts fresh. Every tap target (inputs, buttons, links) is at least 44px tall, and at 360px width the page has no horizontal scroll (a wide result table scrolls inside its own box). |
| R8 | A "Copy summary" button copies a plain-text summary (each person's name and own share in USD and LBP, every payment in USD and LBP, and the rate) for pasting into WhatsApp. It says "Copied!" only when copying worked. If the browser blocks copying, the page says so and shows the summary text so the user can copy it by hand. |
| R9 | The page has a "Give feedback" link to an anonymous external form and a "Source on GitHub" link. Both are plain links the user chooses to tap. The feedback link opens in a new tab (`target="_blank"`, `rel="noopener"`). The app itself still sends no data (R7). |

## Acceptance criteria

Every criterion has exactly one test in `tests/acceptance.test.js`, named `A<n>_...`.

**A1: Simple USD split** (R1, R3, R4)
Given a $30 bill in USD at 89,500 LBP/$ and 3 people, where Rami paid $30 and Lea and Karim paid 0,
When the bill is split,
Then each share is $10.00, and the settle-up list is "Lea pays Rami $10.00" and "Karim pays Rami $10.00".

**A2: Mixed USD and LBP payments** (R2, R3, R4)
Given a $40 bill at 90,000 LBP/$, where Rami paid $20, Lea paid 1,800,000 LBP and Karim paid 0,
When the bill is split,
Then Rami and Lea each paid the equivalent of $20.00, and Karim pays $6.67 to Lea and $6.67 to Rami (or the LBP equivalents).

**A3: LBP equivalent shown on every payment** (R4, R6)
Given a $36 bill at 90,000 LBP/$, where Lea paid $36 and Rami paid 0,
When the bill is split,
Then the only payment is "Rami pays Lea $18.00 or 1,620,000 LBP".

**A4: Bill total in LBP** (R1)
Given a bill of 2,700,000 LBP at 90,000 LBP/$, where Rami paid 2,700,000 LBP and Lea paid 0,
When the bill is split,
Then the bill is $30.00, each share is $15.00, and Lea pays Rami $15.00.

**A5: Uneven division** (R3)
Given a $10 bill split between 3 people,
When the shares are computed,
Then the shares are $3.34, $3.33 and $3.33, and they add up to exactly $10.00.

**A6: LBP rounding to the nearest 1,000** (R6)
Given an amount of $1.00 at 89,750 LBP/$,
When it is converted to LBP,
Then it is shown as 90,000 LBP.

**A7: Payments must match the bill** (R5)
Given a $50 bill where the payments add up to only $40, or to $60,
When the bill is split,
Then an error says that $10.00 is still unpaid (or $10.00 is overpaid), and no settle-up list is shown.

**A8: Invalid input is rejected** (R5)
Given a total of 0 or blank, a rate of 0, a person with no name, a duplicate name, a negative amount, or an amount typed as "12abc",
When the bill is split,
Then a matching error message is shown for each problem.

**A9: Group size limits** (R2, R5)
Given 1 person, or 21 people,
When the bill is split,
Then an error asks for at least 2 or at most 20 people.

**A10: Shortest settle-up list that balances to zero** (R4, R6)
Given 6 people with mixed USD and LBP payments that add up to the bill within $0.02,
When the bill is split,
Then there are at most 5 payments, and applying them leaves every balance at exactly 0.

**A11: Thousands separators and blanks** (R2)
Given amounts typed as "1,250,000" and "" (blank),
When they are parsed,
Then they read as 1250000 and 0, and a typed value like "12abc" is rejected.

**A12: Everyone already paid their share** (R4)
Given a $20 bill where two people each paid $10,
When the bill is split,
Then the settle-up list is empty and the summary says "Everyone is settled up."

**A13: WhatsApp summary** (R8)
Given the result of A3,
When the summary is copied,
Then the text contains each share, "Rami pays Lea $18.00 or 1,620,000 LBP" and the rate.

**A14: Works without a server** (R7)
Given the repository,
When the page source is checked,
Then `index.html` has a mobile viewport tag and loads no external script, stylesheet, image or font (no `http` URL in a `src` attribute or in a `<link>` tag), the app makes no network calls (no `fetch`, `XMLHttpRequest`, `sendBeacon` or `WebSocket`), and data is only stored in `localStorage`.

**A15: Uneven shares shown per person** (R3, R8)
Given a $10 bill at 90,000 LBP/$ split between Rami, Lea and Karim, where Rami paid $10,
When the result and the summary are produced,
Then the summary lists "Rami: $3.34", "Lea: $3.33" and "Karim: $3.33", each with its LBP equivalent, and does not give one shared amount for everyone.

**A16: Feedback link** (R9)
Given the repository,
When `index.html` is checked,
Then it has a "Give feedback" link to an `https://docs.google.com/forms/` URL with `target="_blank"` and `rel="noopener"`, and the app scripts still make no network calls.

**A17: Absorbed rounding gap is explained** (R6)
Given a $10 bill at 90,000 LBP/$, where Rami paid 901,000 LBP and Lea paid 0,
When the bill is split,
Then the result reports a gap of $0.01 taken from Rami's balance, and Lea pays Rami $5.00. When payments match the bill exactly, no gap is reported.

**A18: Rate range and amount limits** (R5)
Given a rate of "89.5", or a rate of "2,000,000", or a bill total of $1,000,001, or a person who paid $2,000,000,
When the bill is split,
Then a matching error is shown for each, and no settle-up list is shown. A rate of 1,000 and a total of exactly $1,000,000 are accepted.

**A19: Strict amount parsing** (R2)
Given amounts typed as "1,2,3", "5.", "1 250 000", "10.005" in a USD field, and "1,000.5" in an LBP field,
When they are parsed and validated,
Then "1,2,3" is not a number, "5." reads as 5, "1 250 000" reads as 1250000, and the USD and LBP values with too many decimals are rejected with a clear error.

**A20: Bad saved data is ignored** (R7)
Given saved data that is not valid JSON, is not an object, has `people` that is not a list, or has a person that is `null` or has non-text fields,
When the saved data is loaded,
Then it is treated as no saved data (the form starts fresh) and nothing throws. Valid saved data is loaded unchanged.

**A21: Copy reports failure honestly** (R8)
Given a browser where both the clipboard API and the fallback copy fail,
When "Copy summary" is tapped,
Then the page does not say "Copied!", it says copying failed, and it shows the summary text for manual copying.

**A22: Mobile tap targets and narrow screens** (R7)
Given `style.css` and `index.html`,
When they are checked,
Then inputs, selects, buttons and link buttons have a minimum height of at least 44px, footer links have a tap area of at least 44px, and the result table is inside a wrapper that scrolls horizontally (`overflow-x: auto`).

**A23: No-break spaces as thousands separators** (R2)
Given amounts typed as "1\u00A0250\u00A0000" (no-break spaces) and "1\u202F250\u202F000" (narrow no-break spaces),
When they are parsed and validated as LBP paid,
Then both read as 1250000 with no error, a bill paid with such an amount splits successfully, and "1\u00A02\u00A03" and "1,250\u00A0000" are still not a number.
