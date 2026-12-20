// One test per acceptance criterion in SPEC.md (A1 to A23).
// Run with: npm test   (uses Node's built-in test runner, no installs needed)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  splitBill,
  computeShares,
  settle,
  centsToLbp,
  parseAmount,
  summaryText,
  formatLbp,
  checkAmount,
  gapNote,
  parseSavedState,
  copyWithFallback,
} from '../src/splitlira.js';

const person = (name, paidUsd = '', paidLbp = '') => ({ name, paidUsd, paidLbp });
const line = (p) => `${p.from} -> ${p.to} ${p.cents}`;
const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');

test('A1_simple_usd_split', () => {
  const r = splitBill({
    total: '30', currency: 'USD', rate: '89,500',
    people: [person('Rami', '30'), person('Lea'), person('Karim')],
  });
  assert.equal(r.ok, true);
  assert.deepEqual(r.rows.map((x) => x.shareCents), [1000, 1000, 1000]);
  assert.deepEqual(r.payments.map(line).sort(), ['Karim -> Rami 1000', 'Lea -> Rami 1000']);
});

test('A2_mixed_usd_and_lbp_payments', () => {
  const r = splitBill({
    total: '40', currency: 'USD', rate: '90000',
    people: [person('Rami', '20'), person('Lea', '', '1,800,000'), person('Karim')],
  });
  assert.equal(r.ok, true);
  assert.equal(r.rows[0].paidCents, 2000);
  assert.equal(r.rows[1].paidCents, 2000);
  const fromKarim = r.payments.filter((p) => p.from === 'Karim');
  assert.equal(fromKarim.length, 2);
  assert.equal(fromKarim.reduce((s, p) => s + p.cents, 0), r.rows[2].shareCents);
  fromKarim.forEach((p) => assert.ok(p.cents === 666 || p.cents === 667));
});

test('A3_lbp_equivalent_on_every_payment', () => {
  const r = splitBill({
    total: '36', currency: 'USD', rate: '90000',
    people: [person('Lea', '36'), person('Rami')],
  });
  assert.equal(r.payments.length, 1);
  assert.deepEqual(r.payments[0], { from: 'Rami', to: 'Lea', cents: 1800, lbp: 1620000 });
});

test('A4_bill_total_in_lbp', () => {
  const r = splitBill({
    total: '2,700,000', currency: 'LBP', rate: '90000',
    people: [person('Rami', '', '2700000'), person('Lea')],
  });
  assert.equal(r.ok, true);
  assert.deepEqual(r.rows.map((x) => x.shareCents), [1500, 1500]);
  assert.deepEqual(r.payments.map(line), ['Lea -> Rami 1500']);
});

test('A5_uneven_division', () => {
  const rows = computeShares({
    total: '10', currency: 'USD', rate: '90000',
    people: [person('A', '10'), person('B'), person('C')],
  });
  assert.deepEqual(rows.map((x) => x.shareCents), [334, 333, 333]);
  assert.equal(rows.reduce((s, x) => s + x.shareCents, 0), 1000);
});

test('A6_lbp_rounding_nearest_1000', () => {
  assert.equal(centsToLbp(100, 89750), 90000);
  assert.equal(centsToLbp(100, 89400), 89000);
  assert.equal(formatLbp(centsToLbp(100, 89750)), '90,000 LBP');
});

test('A7_payments_must_match_bill', () => {
  const under = splitBill({
    total: '50', currency: 'USD', rate: '90000',
    people: [person('Rami', '40'), person('Lea')],
  });
  assert.equal(under.ok, false);
  assert.equal(under.payments, undefined);
  assert.match(under.errors.join(' '), /\$10\.00 .*still unpaid/);

  const over = splitBill({
    total: '50', currency: 'USD', rate: '90000',
    people: [person('Rami', '60'), person('Lea')],
  });
  assert.equal(over.ok, false);
  assert.equal(over.payments, undefined);
  assert.match(over.errors.join(' '), /\$10\.00 .*overpaid/);
});

test('A8_invalid_input_rejected', () => {
  const r = splitBill({
    total: '20', currency: 'USD', rate: '0',
    people: [person('Rami', '-5'), person(''), person('rami'), person('Lea', '12abc')],
  });
  assert.equal(r.ok, false);
  assert.equal(r.payments, undefined);
  const msg = r.errors.join('\n');
  assert.match(msg, /Exchange rate must be/);
  assert.match(msg, /Person 2 needs a name/);
  assert.match(msg, /used twice/);
  assert.match(msg, /cannot be negative/);
  assert.match(msg, /is not a number/);

  for (const total of ['', '0']) {
    const t = splitBill({
      total, currency: 'USD', rate: '90000',
      people: [person('Rami'), person('Lea')],
    });
    assert.equal(t.ok, false, `total ${JSON.stringify(total)} should be rejected`);
    assert.match(t.errors.join('\n'), /Bill total must be a number greater than 0/);
  }
});

test('A9_group_size_limits', () => {
  const one = splitBill({ total: '10', currency: 'USD', rate: '90000', people: [person('A', '10')] });
  assert.match(one.errors.join(' '), /at least 2 people/);
  const many = Array.from({ length: 21 }, (_, i) => person(`P${i + 1}`, i === 0 ? '21' : ''));
  const big = splitBill({ total: '21', currency: 'USD', rate: '90000', people: many });
  assert.match(big.errors.join(' '), /At most 20 people/);
});

test('A10_shortest_settle_list_balances_to_zero', () => {
  const rate = 89500;
  const input = {
    total: '125.36', currency: 'USD', rate: String(rate),
    people: [
      person('Ali', '50'),
      person('Bea', '', '2,000,000'),
      person('Cyr', '20', '500,000'),
      person('Dina', '0'),
      person('Elie', '5', '895,000'),
      person('Fadi', '', '1,112,000'),
    ],
  };
  const r = splitBill(input);
  assert.equal(r.ok, true, r.errors && r.errors.join('; '));
  assert.ok(r.payments.length <= 5);
  const bal = Object.fromEntries(r.rows.map((x) => [x.name, x.balanceCents]));
  for (const p of r.payments) {
    bal[p.from] += p.cents;
    bal[p.to] -= p.cents;
  }
  Object.values(bal).forEach((b) => assert.equal(b, 0));
  // settle() on its own also never exceeds n-1 payments
  assert.ok(settle(r.rows, rate).length <= r.rows.length - 1);
});

test('A11_thousands_separators_and_blanks', () => {
  assert.equal(parseAmount('1,250,000'), 1250000);
  assert.equal(parseAmount(''), 0);
  assert.equal(parseAmount(' 12.5 '), 12.5);
  assert.ok(Number.isNaN(parseAmount('12abc')));
});

test('A12_everyone_already_settled', () => {
  const r = splitBill({
    total: '20', currency: 'USD', rate: '90000',
    people: [person('Rami', '10'), person('Lea', '10')],
  });
  assert.equal(r.ok, true);
  assert.equal(r.payments.length, 0);
  assert.match(summaryText(r), /Everyone is settled up\./);
});

test('A13_whatsapp_summary', () => {
  const r = splitBill({
    total: '36', currency: 'USD', rate: '90000',
    people: [person('Lea', '36'), person('Rami')],
  });
  const text = summaryText(r);
  assert.ok(text.includes('Lea: $18.00 (1,620,000 LBP)'), text);
  assert.ok(text.includes('Rami: $18.00 (1,620,000 LBP)'), text);
  assert.match(text, /Rami pays Lea \$18\.00 or 1,620,000 LBP/);
  assert.match(text, /Rate: 90,000 LBP per \$1/);
});

test('A14_works_without_a_server', () => {
  const html = read('../index.html');
  const css = read('../style.css');
  const app = read('../src/app.js');
  const core = read('../src/splitlira.js');
  assert.match(html, /<meta name="viewport" content="width=device-width/);
  // No external script, image, font or stylesheet.
  assert.doesNotMatch(html, /\bsrc\s*=\s*["']?\s*https?:/i);
  assert.doesNotMatch(html, /<link\b[^>]*https?:/i);
  assert.doesNotMatch(css, /url\(\s*["']?\s*https?:/i);
  assert.doesNotMatch(css, /@import/i);
  // No network calls from the app.
  for (const src of [app, core]) {
    assert.doesNotMatch(src, /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket/);
  }
  // Data only in localStorage.
  assert.match(app, /localStorage/);
  for (const src of [app, core]) {
    assert.doesNotMatch(src, /sessionStorage|indexedDB|document\.cookie/);
  }
});

test('A15_uneven_shares_per_person', () => {
  const r = splitBill({
    total: '10', currency: 'USD', rate: '90000',
    people: [person('Rami', '10'), person('Lea', '0'), person('Karim', '0')],
  });
  assert.equal(r.ok, true, r.errors && r.errors.join('; '));
  const text = summaryText(r);
  const lines = text.split('\n').map((l) => l.trim());
  assert.ok(lines.includes('Rami: $3.34 (301,000 LBP)'), text);
  assert.ok(lines.includes('Lea: $3.33 (300,000 LBP)'), text);
  assert.ok(lines.includes('Karim: $3.33 (300,000 LBP)'), text);
  assert.doesNotMatch(text, /Each share/);
  assert.deepEqual(r.rows.map((x) => x.shareLbp), [301000, 300000, 300000]);
});

test('A16_feedback_link', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const core = readFileSync(new URL('../src/splitlira.js', import.meta.url), 'utf8');
  const m = html.match(/<a\b[^>]*>\s*Give feedback\s*<\/a>/);
  assert.ok(m, 'no "Give feedback" link found in index.html');
  const tag = m[0];
  assert.match(tag, /href="https:\/\/docs\.google\.com\/forms\//);
  assert.match(tag, /target="_blank"/);
  assert.match(tag, /rel="[^"]*\bnoopener\b[^"]*"/);
  for (const src of [app, core]) {
    assert.doesNotMatch(src, /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket/);
  }
});

test('A17_absorbed_rounding_gap_is_explained', () => {
  const r = splitBill({
    total: '10', currency: 'USD', rate: '90000',
    people: [person('Rami', '', '901,000'), person('Lea', '0')],
  });
  assert.equal(r.ok, true, r.errors && r.errors.join('; '));
  assert.deepEqual(r.gap, { cents: 1, name: 'Rami' });
  assert.deepEqual(r.payments.map(line), ['Lea -> Rami 500']);
  const rami = r.rows.find((x) => x.name === 'Rami');
  assert.equal(rami.paidCents - rami.shareCents - r.gap.cents, rami.balanceCents);
  const note = gapNote(r.gap);
  assert.match(note, /\$0\.01/);
  assert.match(note, /Rami/);

  const exact = splitBill({
    total: '30', currency: 'USD', rate: '89,500',
    people: [person('Rami', '30'), person('Lea'), person('Karim')],
  });
  assert.equal(exact.ok, true);
  assert.equal(exact.gap, null);
});

test('A18_rate_range_and_amount_limits', () => {
  const two = (a = '', b = '') => [person('Rami', a), person('Lea', b)];
  const bad = [
    [{ total: '10', currency: 'USD', rate: '89.5', people: two('10') }, /between 1,000 and 1,000,000/],
    [{ total: '10', currency: 'USD', rate: '2,000,000', people: two('10') }, /between 1,000 and 1,000,000/],
    [{ total: '1000001', currency: 'USD', rate: '90000', people: two('1000001') }, /worth more than \$1,000,000/],
    [{ total: '10', currency: 'USD', rate: '90000', people: two('2,000,000') }, /paid more than \$1,000,000/],
  ];
  for (const [input, re] of bad) {
    const r = splitBill(input);
    assert.equal(r.ok, false, `${JSON.stringify(input)} should be rejected`);
    assert.equal(r.payments, undefined);
    assert.match(r.errors.join('\n'), re);
  }
  const lowRate = splitBill({ total: '10', currency: 'USD', rate: '1,000', people: two('10') });
  assert.equal(lowRate.ok, true, lowRate.errors && lowRate.errors.join('; '));
  const maxTotal = splitBill({
    total: '1,000,000', currency: 'USD', rate: '90000', people: two('500,000', '500,000'),
  });
  assert.equal(maxTotal.ok, true, maxTotal.errors && maxTotal.errors.join('; '));
});

test('A19_strict_amount_parsing', () => {
  assert.ok(Number.isNaN(parseAmount('1,2,3')));
  assert.equal(parseAmount('5.'), 5);
  assert.equal(parseAmount('1 250 000'), 1250000);
  assert.match(checkAmount('10.005', 'usd', 'Rami: USD paid').error, /at most 2 decimals/);
  assert.match(checkAmount('1,000.5', 'lbp', 'Rami: LBP paid').error, /whole number/);
  const r = splitBill({
    total: '10', currency: 'USD', rate: '90000',
    people: [person('Rami', '1,2,3'), person('Lea', '10')],
  });
  assert.equal(r.ok, false);
  assert.match(r.errors.join('\n'), /is not a number/);
});

test('A20_bad_saved_data_is_ignored', () => {
  const tooMany = { people: Array.from({ length: 21 }, (_, i) => ({ name: `P${i + 1}` })) };
  const badInputs = [
    '{bad', '5', '[]', 'null',
    JSON.stringify({ people: 'x' }),
    JSON.stringify({ people: [null] }),
    JSON.stringify({ people: [{ name: 5 }] }),
    JSON.stringify({ rate: 89500 }),
    JSON.stringify(tooMany),
    null,
  ];
  for (const json of badInputs) {
    let out;
    assert.doesNotThrow(() => { out = parseSavedState(json); }, `threw on ${json}`);
    assert.equal(out, null, `expected null for ${json}`);
  }
  const valid = {
    total: '48', currency: 'USD', rate: '89,500',
    people: [person('Rami', '20', ''), person('Lea', '', '2,506,000')],
  };
  assert.deepEqual(parseSavedState(JSON.stringify(valid)), valid);
});

test('A21_copy_reports_failure_honestly', async () => {
  const fail = () => { throw new Error('blocked'); };
  assert.equal(await copyWithFallback('x', { clipboardWrite: fail, fallbackCopy: () => false }), false);
  assert.equal(await copyWithFallback('x', { clipboardWrite: async () => { throw new Error('no'); }, fallbackCopy: fail }), false);
  assert.equal(await copyWithFallback('x', { clipboardWrite: async () => {}, fallbackCopy: () => false }), true);
  assert.equal(await copyWithFallback('x', { clipboardWrite: null, fallbackCopy: () => true }), true);

  const html = read('../index.html');
  const app = read('../src/app.js');
  assert.match(html, /id="copy-failed"/);
  assert.match(html, /<textarea\b[^>]*\breadonly\b/);
  assert.match(app, /copyWithFallback\(/);
  // "Copied!" is shown only in the success branch.
  const shows = app.match(/\$\('copied'\)\.hidden\s*=\s*false/g) || [];
  assert.equal(shows.length, 1);
  assert.match(app, /if\s*\(\s*copied\s*\)\s*\{[^}]*\$\('copied'\)\.hidden\s*=\s*false/);
});

// Minimal CSS parser: returns [{ selectors: [...], body }] including rules inside @media.
function cssRules(css) {
  const rules = [];
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const walk = (src) => {
    let i = 0;
    while (i < src.length) {
      const open = src.indexOf('{', i);
      if (open === -1) break;
      const head = src.slice(i, open).trim();
      let depth = 1;
      let j = open + 1;
      while (j < src.length && depth > 0) {
        if (src[j] === '{') depth++;
        else if (src[j] === '}') depth--;
        j++;
      }
      const body = src.slice(open + 1, j - 1);
      if (head.startsWith('@')) walk(body);
      else rules.push({ selectors: head.split(',').map((x) => x.trim().replace(/\s+/g, ' ')), body });
      i = j;
    }
  };
  walk(text);
  return rules;
}

test('A22_mobile_tap_targets_and_narrow_screens', () => {
  const rules = cssRules(read('../style.css'));
  const maxMinHeight = (sel) => {
    let best = 0;
    for (const r of rules) {
      if (!r.selectors.includes(sel)) continue;
      const m = r.body.match(/(?:^|[;\s])min-height\s*:\s*(\d+(?:\.\d+)?)px/);
      if (m) best = Math.max(best, Number(m[1]));
    }
    return best;
  };
  for (const sel of ['input', 'select', 'button', 'a.button', 'footer a']) {
    assert.ok(maxMinHeight(sel) >= 44, `${sel} min-height is ${maxMinHeight(sel)}px, expected >= 44px`);
  }
  const wrap = rules.find((r) => r.selectors.includes('.table-wrap') && /overflow-x\s*:\s*auto/.test(r.body));
  assert.ok(wrap, '.table-wrap with overflow-x: auto not found in style.css');
  assert.match(read('../src/app.js'), /class="table-wrap"[^>]*>\s*<table/);
});

test('A23_no_break_space_separators', () => {
  const label = 'Rami: LBP paid';
  assert.deepEqual(checkAmount('1\u00A0250\u00A0000', 'lbp', label), { value: 1250000, error: null });
  assert.deepEqual(checkAmount('1\u202F250\u202F000', 'lbp', label), { value: 1250000, error: null });
  assert.match(checkAmount('1\u00A02\u00A03', 'lbp', label).error, /is not a number/);
  assert.match(checkAmount('1,250\u00A0000', 'lbp', label).error, /is not a number/);
  const r = splitBill({
    total: '2,500,000', currency: 'LBP', rate: '100,000',
    people: [person('Rami', '', '2\u00A0500\u00A0000'), person('Lea')],
  });
  assert.equal(r.ok, true);
});
