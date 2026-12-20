// SplitLira core logic: split a bill paid in mixed USD and LBP.
// Pure functions only (no DOM), so they can be tested with `node --test`.
// All money math is done in integer US cents to avoid floating-point drift.

export const LBP_ROUNDING = 1000; // LBP amounts are shown rounded to the nearest 1,000
export const MIN_PEOPLE = 2;
export const MAX_PEOPLE = 20;
// Payments may differ from the bill by up to this many cents (covers LBP rounding).
export const TOLERANCE_CENTS = 2;
// Sanity range for the exchange rate (LBP per 1 USD). Catches "89.5" typed for "89,500".
export const MIN_RATE = 1000;
export const MAX_RATE = 1000000;
// Largest bill total or single payment, in cents ($1,000,000). Keeps all math in safe integers.
export const MAX_CENTS = 100000000;

// Digits with optional thousands separators in groups of 3: commas, or spaces (a normal
// space, U+00A0 no-break space or U+202F narrow no-break space); commas and spaces not mixed,
// an optional decimal part (a trailing dot is allowed), or a bare ".5".
const AMOUNT_RE = /^-?(?:(?:\d{1,3}(?:,\d{3})+|\d{1,3}(?:[ \u00A0\u202F]\d{3})+|\d+)(?:\.\d*)?|\.\d+)$/;

/**
 * Parse a user-typed amount such as "1,250,000", "1 250 000", "12.5" or "5.".
 * Empty means 0. Anything else (e.g. "12abc", "1,2,3") is NaN.
 */
export function parseAmount(value) {
  if (value === undefined || value === null) return 0;
  if (typeof value === 'number') return value;
  const text = String(value).trim();
  if (text === '') return 0;
  if (!AMOUNT_RE.test(text)) return NaN;
  return Number(text.replace(/[, \u00A0\u202F]/g, ''));
}

/**
 * Parse and check one amount. kind is 'usd' (at most 2 decimals), 'lbp' (whole
 * number) or 'rate' (decimals allowed). Returns { value, error } where error is
 * a message starting with label, or null.
 */
export function checkAmount(value, kind, label) {
  const n = parseAmount(value);
  if (!Number.isFinite(n)) return { value: n, error: `${label} is not a number.` };
  if (n < 0) return { value: n, error: `${label} cannot be negative.` };
  const text = value === undefined || value === null ? '' : String(value).trim();
  const dot = text.indexOf('.');
  const decimals = dot === -1 ? 0 : text.length - dot - 1;
  if (kind === 'usd' && decimals > 2) {
    return { value: n, error: `${label} can have at most 2 decimals.` };
  }
  if (kind === 'lbp' && decimals > 0) {
    return { value: n, error: `${label} must be a whole number of LBP.` };
  }
  return { value: n, error: null };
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
  const people = input.people || [];

  const rateCheck = checkAmount(input.rate, 'rate', 'Exchange rate');
  const rate = rateCheck.value;
  let rateOk = false;
  if (rateCheck.error) {
    errors.push(rateCheck.error);
  } else if (rate <= 0) {
    errors.push('Exchange rate must be a number greater than 0.');
  } else if (rate < MIN_RATE || rate > MAX_RATE) {
    errors.push('Exchange rate must be between 1,000 and 1,000,000 LBP per $1.');
  } else {
    rateOk = true;
  }

  const totalCheck = checkAmount(input.total, input.currency === 'LBP' ? 'lbp' : 'usd', 'Bill total');
  const total = totalCheck.value;
  if (totalCheck.error) {
    errors.push(totalCheck.error);
  } else if (total <= 0) {
    errors.push('Bill total must be a number greater than 0.');
  } else if (rateOk && billToCents(total, input.currency, rate) > MAX_CENTS) {
    errors.push('Bill total is worth more than $1,000,000.');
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
    const usd = checkAmount(p.paidUsd, 'usd', `${label}: USD paid`);
    const lbp = checkAmount(p.paidLbp, 'lbp', `${label}: LBP paid`);
    if (usd.error) errors.push(usd.error);
    if (lbp.error) errors.push(lbp.error);
    if (!usd.error && !lbp.error && rateOk && toCents(usd.value, lbp.value, rate) > MAX_CENTS) {
      errors.push(`${label} paid more than $1,000,000.`);
    }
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
 * by the person with the largest payment). That row gets gapCents = paid total
 * minus bill, so for it Paid - Share - gapCents = Balance; every other row has 0.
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
      gapCents: 0,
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
    rows[idx].gapCents = gap;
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
  const gapRow = rows.find((r) => r.gapCents !== 0);
  const gap = gapRow ? { cents: gapRow.gapCents, name: gapRow.name } : null;
  return { ok: true, rows, payments, rate, gap };
}

/** One-line explanation of an absorbed rounding gap (R6), or '' if there is none. */
export function gapNote(gap) {
  if (!gap || !gap.cents) return '';
  if (gap.cents > 0) {
    return `Rounding: payments were ${formatUsd(gap.cents)} over the bill; this was taken from ${gap.name}'s balance.`;
  }
  return `Rounding: payments were ${formatUsd(-gap.cents)} under the bill; this was added to ${gap.name}'s balance.`;
}

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isOptionalString = (v) => v === undefined || typeof v === 'string';

/**
 * Parse the JSON saved in localStorage. Returns the state object, or null if it
 * is missing or not in the expected shape (R7). Never throws.
 */
export function parseSavedState(json) {
  try {
    if (typeof json !== 'string') return null;
    const state = JSON.parse(json);
    if (!isPlainObject(state)) return null;
    if (!['total', 'currency', 'rate'].every((k) => isOptionalString(state[k]))) return null;
    if (state.people !== undefined) {
      if (!Array.isArray(state.people) || state.people.length > MAX_PEOPLE) return null;
      const okPerson = (p) =>
        isPlainObject(p) && ['name', 'paidUsd', 'paidLbp'].every((k) => isOptionalString(p[k]));
      if (!state.people.every(okPerson)) return null;
    }
    return state;
  } catch {
    return null;
  }
}

/**
 * Copy text with the clipboard API, then a fallback. Both are passed in so this
 * stays DOM-free and testable. Resolves true only if one of them worked (R8).
 */
export async function copyWithFallback(text, { clipboardWrite, fallbackCopy } = {}) {
  try {
    if (clipboardWrite) {
      await clipboardWrite(text);
      return true;
    }
  } catch {
    /* fall through to the fallback */
  }
  try {
    return fallbackCopy ? fallbackCopy(text) === true : false;
  } catch {
    return false;
  }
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
