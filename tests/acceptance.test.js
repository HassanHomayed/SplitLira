// One test per acceptance criterion in SPEC.md (A1 to A16).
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
} from '../src/splitlira.js';

const person = (name, paidUsd = '', paidLbp = '') => ({ name, paidUsd, paidLbp });
const line = (p) => `${p.from} -> ${p.to} ${p.cents}`;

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
  const r = splitBill({
    total: '50', currency: 'USD', rate: '90000',
    people: [person('Rami', '40'), person('Lea')],
  });
  assert.equal(r.ok, false);
  assert.equal(r.payments, undefined);
  assert.match(r.errors.join(' '), /\$10\.00 .*still unpaid/);
});

test('A8_invalid_input_rejected', () => {
  const r = splitBill({
    total: '20', currency: 'USD', rate: '0',
    people: [person('Rami', '-5'), person(''), person('rami')],
  });
  assert.equal(r.ok, false);
  const msg = r.errors.join('\n');
  assert.match(msg, /Exchange rate must be/);
  assert.match(msg, /Person 2 needs a name/);
  assert.match(msg, /used twice/);
  assert.match(msg, /USD paid must be 0 or more/);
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
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const core = readFileSync(new URL('../src/splitlira.js', import.meta.url), 'utf8');
  assert.match(html, /<meta name="viewport" content="width=device-width/);
  assert.doesNotMatch(html, /<script[^>]+src="https?:/);
  for (const src of [app, core]) {
    assert.doesNotMatch(src, /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket/);
  }
  assert.match(app, /localStorage/);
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
