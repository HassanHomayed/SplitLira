# Manual tests

- **Date:** 2026-12-20
- **Tested by:** Hassan
- **Live link:** https://nabihharb.github.io/SplitLira/
- **Devices:** iPhone (Safari) and MacBook Air (Safari)

Each test was run on both devices with the same result.

| Test | Device | Input | Expected | Actual | Pass/fail |
|------|--------|-------|----------|--------|-----------|
| T1 Simple USD split (A1) | iPhone, Safari | $30 USD bill, rate 89,500. Rami paid $30, Lea 0, Karim 0 | Each share $10.00. Lea pays Rami $10.00 and Karim pays Rami $10.00 | Each share $10.00. Lea pays Rami $10.00 and Karim pays Rami $10.00 | Pass |
| T1 Simple USD split (A1) | MacBook Air, Safari | Same as above | Same as above | Same as on iPhone | Pass |
| T2 Mixed USD and LBP (A2) | iPhone, Safari | $40 USD bill, rate 90,000. Rami paid $20, Lea 1,800,000 LBP, Karim 0 | Karim pays $6.67 to Lea and $6.67 to Rami (or the LBP equivalents) | Karim pays about $6.67 to Lea and $6.67 to Rami | Pass |
| T2 Mixed USD and LBP (A2) | MacBook Air, Safari | Same as above | Same as above | Same as on iPhone | Pass |
| T3 Bill total in LBP (A4) | iPhone, Safari | 2,700,000 LBP bill, rate 90,000. Rami paid 2,700,000 LBP, Lea 0 | Each share $15.00. Lea pays Rami $15.00 | Each share $15.00. Lea pays Rami $15.00 | Pass |
| T3 Bill total in LBP (A4) | MacBook Air, Safari | Same as above | Same as above | Same as on iPhone | Pass |
| T4 Payments must match the bill (A7) | iPhone, Safari | $50 USD bill, rate 90,000. Rami paid $40, Lea 0 | Error that $10.00 is still unpaid, and no settle-up list | Error that $10.00 is still unpaid, and no payment list | Pass |
| T4 Payments must match the bill (A7) | MacBook Air, Safari | Same as above | Same as above | Same as on iPhone | Pass |
| T5 Copy summary for WhatsApp (A13, R8) | iPhone, Safari | Tap "Copy summary" after T1, then paste into WhatsApp | The pasted text shows the shares, the payments and the rate | The summary text with the shares and payments appeared | Pass |
| T5 Copy summary for WhatsApp (A13, R8) | MacBook Air, Safari | Same as above | Same as above | Same as on iPhone | Pass |

Layout: nothing was cut off on the phone screen.

## Problems found

None.
