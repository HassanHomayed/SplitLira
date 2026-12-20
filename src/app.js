// SplitLira UI: reads the form, calls the core logic, renders the result.
import {
  splitBill,
  summaryText,
  formatUsd,
  formatLbp,
  gapNote,
  parseSavedState,
  copyWithFallback,
  MAX_PEOPLE,
} from './splitlira.js';

const STORAGE_KEY = 'splitlira-v1';
const $ = (id) => document.getElementById(id);
const peopleEl = $('people');

function personRow(p = {}) {
  const row = document.createElement('div');
  row.className = 'person';
  row.innerHTML = `
    <label class="name-field">Name
      <input class="name" autocomplete="off" maxlength="30" placeholder="e.g. Rami">
    </label>
    <label>Paid $
      <input class="usd" inputmode="decimal" autocomplete="off" placeholder="0">
    </label>
    <label class="lbp-field">Paid LBP
      <input class="lbp" inputmode="numeric" autocomplete="off" placeholder="0">
    </label>
    <button type="button" class="remove" aria-label="Remove person">×</button>`;
  row.querySelector('.name').value = p.name || '';
  row.querySelector('.usd').value = p.paidUsd || '';
  row.querySelector('.lbp').value = p.paidLbp || '';
  row.querySelector('.remove').addEventListener('click', () => {
    row.remove();
    update();
  });
  return row;
}

function readInput() {
  return {
    total: $('total').value,
    currency: $('currency').value,
    rate: $('rate').value,
    people: [...peopleEl.querySelectorAll('.person')].map((r) => ({
      name: r.querySelector('.name').value,
      paidUsd: r.querySelector('.usd').value,
      paidLbp: r.querySelector('.lbp').value,
    })),
  };
}

function esc(s) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

let lastResult = null;

function render(input) {
  const errorsEl = $('errors');
  const resultEl = $('result');
  const started = input.total.trim() !== '' || input.people.some((p) => p.name.trim());
  $('add').disabled = input.people.length >= MAX_PEOPLE;
  $('copy-failed').hidden = true;

  if (!started) {
    errorsEl.innerHTML = '';
    resultEl.innerHTML = '<p class="hint">Fill in the bill and who paid to see the result.</p>';
    $('copy').disabled = true;
    lastResult = null;
    return;
  }

  const result = splitBill(input);
  lastResult = result;
  if (!result.ok) {
    errorsEl.innerHTML = '<ul>' + result.errors.map((e) => `<li>${esc(e)}</li>`).join('') + '</ul>';
    resultEl.innerHTML = '';
    $('copy').disabled = true;
    return;
  }

  errorsEl.innerHTML = '';
  const rows = result.rows
    .map((r) => {
      const cls = r.balanceCents > 0 ? 'pos' : r.balanceCents < 0 ? 'neg' : '';
      return `<tr><td>${esc(r.name)}</td>
        <td class="num">${formatUsd(r.paidCents)}</td>
        <td class="num">${formatUsd(r.shareCents)}<span class="alt">${formatLbp(r.shareLbp)}</span></td>
        <td class="num ${cls}">${r.balanceCents > 0 ? '+' : ''}${formatUsd(r.balanceCents)}</td></tr>`;
    })
    .join('');
  const payments = result.payments.length
    ? '<ul class="payments">' +
      result.payments
        .map(
          (p) => `<li><b>${esc(p.from)}</b> pays <b>${esc(p.to)}</b> ${formatUsd(p.cents)}
          <span class="alt">or ${formatLbp(p.lbp)}</span></li>`
        )
        .join('') +
      '</ul>'
    : '<p class="settled">Everyone is settled up. Nobody owes anything.</p>';

  resultEl.innerHTML = `
    <p class="hint">Split equally. Each person's share is in the table.</p>
    <div class="table-wrap"><table>
      <thead><tr><th>Name</th><th class="num">Paid</th><th class="num">Share</th><th class="num">Balance</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
    ${result.gap ? `<p class="hint">${esc(gapNote(result.gap))}</p>` : ''}
    ${payments}`;
  $('copy').disabled = false;
}

function save(input) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(input));
  } catch {
    /* storage unavailable: ignore */
  }
}

function load() {
  try {
    return parseSavedState(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function update() {
  const input = readInput();
  render(input);
  save(input);
}

function init(state) {
  peopleEl.innerHTML = '';
  $('total').value = state?.total || '';
  $('currency').value = state?.currency === 'LBP' ? 'LBP' : 'USD';
  $('rate').value = state?.rate || '89,500';
  const people = state?.people?.length ? state.people : [{}, {}, {}];
  people.forEach((p) => peopleEl.appendChild(personRow(p)));
  update();
}

document.querySelector('main').addEventListener('input', update);
$('add').addEventListener('click', () => {
  const row = personRow();
  peopleEl.appendChild(row);
  row.querySelector('.name').focus();
  update();
});
$('reset').addEventListener('click', () => init(null));
$('copy').addEventListener('click', async () => {
  if (!lastResult || !lastResult.ok) return;
  const text = summaryText(lastResult);
  const copied = await copyWithFallback(text, {
    clipboardWrite: navigator.clipboard?.writeText ? (t) => navigator.clipboard.writeText(t) : null,
    fallbackCopy: (t) => {
      const ta = document.createElement('textarea');
      ta.value = t;
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    },
  });
  if (copied) {
    $('copy-failed').hidden = true;
    $('copied').hidden = false;
    setTimeout(() => ($('copied').hidden = true), 1500);
  } else {
    $('copied').hidden = true;
    $('copy-failed').hidden = false;
    $('manual-copy').value = text;
    $('manual-copy').select();
  }
});

init(load());
