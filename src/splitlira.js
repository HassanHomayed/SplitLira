// SplitLira core logic: split a bill paid in mixed USD and LBP.
// Pure functions only (no DOM), so they can be tested with `node --test`.
// All money math is done in integer US cents to avoid floating-point drift.

export const LBP_ROUNDING = 1000; // LBP amounts are shown rounded to the nearest 1,000
export const MIN_PEOPLE = 2;
export const MAX_PEOPLE = 20;
// Payments may differ from the bill by up to this many cents (covers LBP rounding).
export const TOLERANCE_CENTS = 2;

/** Parse a user-typed amount such as "1,250,000" or "12.5". Empty means 0. */
export function parseAmount(value) {
  if (value === undefined || value === null) return 0;
  if (typeof value === 'number') return value;
  const cleaned = String(value).replace(/[,\s]/g, '');
  if (cleaned === '') return 0;
  if (!/^-?\d*\.?\d+$/.test(cleaned)) return NaN;
  return Number(cleaned);
}

/** Convert USD + LBP to integer cents at the given rate (LBP per 1 USD). */
export function toCents(usd, lbp, rate) {
  return Math.round((usd + lbp / rate) * 100);
}

/** Round an LBP amount to the nearest 1,000 LBP. */
export function roundLbp(lbp) {
  return Math.round(lbp / LBP_ROUNDING) * LBP_ROUNDING;
}

/** Cents -> LBP, rounded to the nearest 1,000. */
export function centsToLbp(cents, rate) {
  return roundLbp((cents / 100) * rate);
}

export function formatUsd(cents) {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const dollars = Math.floor(abs / 100);
  const rest = String(abs % 100).padStart(2, '0');
  return `${sign}$${dollars.toLocaleString('en-US')}.${rest}`;
}

export function formatLbp(lbp) {
  return `${Math.round(lbp).toLocaleString('en-US')} LBP`;
}

/**
 * Validate the input. Returns a list of human-readable error strings (empty if valid).
 * input = { total, currency: 'USD'|'LBP', rate, people: [{ name, paidUsd, paidLbp }] }
 */
export function validate(input) {
  const errors = [];
  const rate = parseAmount(input.rate);
  const total = parseAmount(input.total);
  const people = input.people || [];

  if (!Number.isFinite(rate) || rate <= 0) {
    errors.push('Exchange rate must be a number greater than 0.');
  }
  if (!Number.isFinite(total) || total <= 0) {
    errors.push('Bill total must be a number greater than 0.');
  }
  if (input.currency !== 'USD' && input.currency !== 'LBP') {
    errors.push('Bill currency must be USD or LBP.');
  }
  if (people.length < MIN_PEOPLE) {
    errors.push(`Add at least ${MIN_PEOPLE} people.`);
  }
  if (people.length > MAX_PEOPLE) {
    errors.push(`At most ${MAX_PEOPLE} people can share one bill.`);
  }

  const seen = new Set();
  people.forEach((p, i) => {
    const label = p.name && p.name.trim() ? p.name.trim() : `Person ${i + 1}`;
    if (!p.name || !p.name.trim()) {
      errors.push(`Person ${i + 1} needs a name.`);
    } else {
      const key = p.name.trim().toLowerCase();
      if (seen.has(key)) errors.push(`The name "${p.name.trim()}" is used twice.`);
      seen.add(key);
    }
    const usd = parseAmount(p.paidUsd);
    const lbp = parseAmount(p.paidLbp);
    if (!Number.isFinite(usd) || usd < 0) errors.push(`${label}: USD paid must be 0 or more.`);
    if (!Number.isFinite(lbp) || lbp < 0) errors.push(`${label}: LBP paid must be 0 or more.`);
  });

  if (errors.length === 0) {
    const billCents = billToCents(total, input.currency, rate);
    const paidCents = people.reduce(
      (sum, p) => sum + toCents(parseAmount(p.paidUsd), parseAmount(p.paidLbp), rate),
      0
    );
    const diff = paidCents - billCents;
    if (Math.abs(diff) > TOLERANCE_CENTS) {
      const what = diff < 0 ? 'still unpaid' : 'overpaid';
      errors.push(
        `Payments add up to ${formatUsd(paidCents)} but the bill is ${formatUsd(billCents)}: ` +
          `${formatUsd(Math.abs(diff))} (${formatLbp(centsToLbp(Math.abs(diff), rate))}) ${what}.`
      );
    }
  }
  return errors;
}

export function billToCents(total, currency, rate) {
  return currency === 'LBP' ? toCents(0, total, rate) : toCents(total, 0, rate);
}

/**
 * Split equally. Returns per-person share and balance in cents, plus each
 * share converted to LBP (shareLbp, rounded to the nearest 1,000).
 * Leftover cents from uneven division go one each to the first people in the list.
 * The balances always sum to exactly 0 (any tolerance difference is absorbed
 * by the person with the largest payment).
 */
export function computeShares(input) {
  const rate = parseAmount(input.rate);
  const billCents = billToCents(parseAmount(input.total), input.currency, rate);
  const n = input.people.length;
  const base = Math.floor(billCents / n);
  const remainder = billCents - base * n;

  const rows = input.people.map((p, i) => {
    const paidCents = toCents(parseAmount(p.paidUsd), parseAmount(p.paidLbp), rate);
    const shareCents = base + (i < remainder ? 1 : 0);
    return {
      name: p.name.trim(),
      paidCents,
      shareCents,
      shareLbp: centsToLbp(shareCents, rate),
      balanceCents: paidCents - shareCents,
    };
  });

  // Absorb the small (<= tolerance) rounding gap so that everything settles to zero.
  const gap = rows.reduce((s, r) => s + r.balanceCents, 0);
  if (gap !== 0) {
    let idx = 0;
    rows.forEach((r, i) => {
      if (r.paidCents > rows[idx].paidCents) idx = i;
    });
    rows[idx].balanceCents -= gap;
  }
  return rows;
}

/**
 * Shortest settle-up list (greedy: largest debtor pays largest creditor).
 * Produces at most n-1 payments. Each payment: { from, to, cents, lbp }.
 */
export function settle(rows, rate) {
  const debtors = rows
    .filter((r) => r.balanceCents < 0)
    .map((r) => ({ name: r.name, amt: -r.balanceCents }));
  const creditors = rows
    .filter((r) => r.balanceCents > 0)
    .map((r) => ({ name: r.name, amt: r.balanceCents }));
  const payments = [];

  while (debtors.length && creditors.length) {
    debtors.sort((a, b) => b.amt - a.amt);
    creditors.sort((a, b) => b.amt - a.amt);
    const d = debtors[0];
    const c = creditors[0];
    const cents = Math.min(d.amt, c.amt);
    payments.push({ from: d.name, to: c.name, cents, lbp: centsToLbp(cents, rate) });
    d.amt -= cents;
    c.amt -= cents;
    if (d.amt === 0) debtors.shift();
    if (c.amt === 0) creditors.shift();
  }
  return payments;
}

/** Full pipeline: validate, split, settle. */
export function splitBill(input) {
  const errors = validate(input);
  if (errors.length) return { ok: false, errors };
  const rate = parseAmount(input.rate);
  const rows = computeShares(input);
  const payments = settle(rows, rate);
  return { ok: true, rows, payments, rate };
}

/** Plain-text summary for pasting into WhatsApp. */
export function summaryText(result) {
  if (!result.ok) return '';
  const lines = ['SplitLira summary'];
  lines.push('Shares:');
  result.rows.forEach((r) => {
    lines.push(`${r.name}: ${formatUsd(r.shareCents)} (${formatLbp(r.shareLbp)})`);
  });
  if (result.payments.length === 0) {
    lines.push('Everyone is settled up.');
  } else {
    result.payments.forEach((p) => {
      lines.push(`${p.from} pays ${p.to} ${formatUsd(p.cents)} or ${formatLbp(p.lbp)}`);
    });
  }
  lines.push(`Rate: ${formatLbp(result.rate)} per $1`);
  return lines.join('\n');
}
