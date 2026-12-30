import { calculateAllCiphers } from '/page-scripts/multi-cipher-engine.mjs';
import { calculateDateSums, parseIsoDate, sharedNumbers, toIsoDate } from '/page-scripts/date-numerology.mjs';

const form = document.getElementById('news-form');
const headlineInput = document.getElementById('news-headline');
const dateInput = document.getElementById('news-date');
const errorLine = document.getElementById('news-error');
const status = document.getElementById('news-status');
const results = document.getElementById('news-results');
const clearButton = document.getElementById('news-clear');

const MAX_HEADLINE_LENGTH = 300;

function todayIso() {
  const now = new Date();
  return toIsoDate({ year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() });
}

function element(tag, { className = '', text = '' } = {}, children = []) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== '') node.textContent = String(text);
  for (const child of children) node.appendChild(child);
  return node;
}

function table(headers, rows) {
  const headRow = element('tr', {}, headers.map(({ label, end }) => {
    const th = element('th', { className: end ? 'text-end' : '', text: label });
    th.scope = 'col';
    return th;
  }));
  const body = element('tbody', {}, rows.map((cells) => element('tr', {}, cells.map(({ text, end, header, code }, index) => {
    const cell = element(header || index === 0 ? 'th' : 'td', { className: [end ? 'text-end fw-semibold' : '', header || index === 0 ? 'fw-normal' : ''].filter(Boolean).join(' ') });
    if (cell.tagName === 'TH') cell.scope = 'row';
    if (code) cell.appendChild(element('code', { text }));
    else cell.textContent = String(text);
    return cell;
  }))));
  return element('div', { className: 'table-responsive' }, [
    element('table', { className: 'table table-sm align-middle mb-0' }, [element('thead', {}, [headRow]), body]),
  ]);
}

function showError(message) {
  errorLine.textContent = message;
  errorLine.hidden = !message;
}

function render(headline, date) {
  results.replaceChildren();
  const ciphers = headline ? calculateAllCiphers(headline) : [];
  const dateResult = date ? calculateDateSums(date) : null;
  const letterCount = ciphers[0]?.letterCount || 0;

  if (headline && letterCount > 0) {
    results.appendChild(element('div', { className: 'col-lg-6' }, [
      element('h3', { className: 'h6', text: `The headline in each cipher (${letterCount} letters)` }),
      table(
        [{ label: 'Cipher' }, { label: 'Total', end: true }, { label: 'Root', end: true }],
        ciphers.map((cipher) => [{ text: cipher.cipherName }, { text: cipher.total, end: true }, { text: cipher.digitalRoot, end: true }]),
      ),
    ]));
  }

  if (dateResult) {
    const label = new Date(date.year, date.month - 1, date.day).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    results.appendChild(element('div', { className: 'col-lg-6' }, [
      element('h3', { className: 'h6', text: `${label}, five ways` }),
      table(
        [{ label: 'Method' }, { label: 'Working' }, { label: 'Total', end: true }],
        dateResult.sums.map((sum) => [{ text: sum.name }, { text: sum.working, code: true }, { text: sum.total, end: true }]),
      ),
      element('p', { className: 'small mt-2 mb-0', text: `Day ${dateResult.dayOfYear} of the year, with ${dateResult.daysLeft} day${dateResult.daysLeft === 1 ? '' : 's'} left.` }),
    ]));
  }

  if (letterCount > 0 && dateResult) {
    const matches = sharedNumbers(ciphers, dateResult);
    const text = matches.length
      ? `Numbers the two share: ${matches.map((match) => `${match.value} (${match.cipherName} and ${match.dateLabel.toLowerCase()})`).join(', ')}. With this many ciphers and sums a match is common by arithmetic alone; decide which cipher and sum you are testing before you look.`
      : 'The headline and the date share no number in these ciphers and sums.';
    results.appendChild(element('div', { className: 'col-12' }, [element('p', { className: 'mb-0', text })]));
  }
}

function syncUrl(headline, isoDate) {
  const url = new URL(window.location.href);
  if (headline) url.searchParams.set('headline', headline); else url.searchParams.delete('headline');
  if (isoDate) url.searchParams.set('date', isoDate); else url.searchParams.delete('date');
  window.history.replaceState(null, '', url);
}

function calculate({ updateUrl = true } = {}) {
  const headline = headlineInput.value.trim().slice(0, MAX_HEADLINE_LENGTH);
  const isoDate = dateInput.value;
  const date = isoDate ? parseIsoDate(isoDate) : null;
  showError('');

  if (!headline && !isoDate) {
    results.replaceChildren();
    status.textContent = '';
    showError('Enter a headline, a date, or both.');
    return;
  }
  if (isoDate && !date) {
    showError('That date could not be read. Pick it from the date field.');
    return;
  }
  if (headline && !/[A-Za-z]/.test(headline.normalize('NFKC'))) {
    showError('The headline has no letters A to Z to count.');
  }

  render(headline, date);
  status.textContent = 'Results updated.';
  if (updateUrl) syncUrl(headline, date ? isoDate : '');
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  calculate();
});

clearButton.addEventListener('click', () => {
  headlineInput.value = '';
  dateInput.value = todayIso();
  results.replaceChildren();
  status.textContent = '';
  showError('');
  syncUrl('', '');
  headlineInput.focus();
});

// A shared link (?headline=...&date=YYYY-MM-DD) opens with its result shown.
const params = new URLSearchParams(window.location.search);
const sharedHeadline = (params.get('headline') || '').slice(0, MAX_HEADLINE_LENGTH);
const sharedDate = params.get('date') || '';
headlineInput.value = sharedHeadline;
dateInput.value = parseIsoDate(sharedDate) ? sharedDate : todayIso();
if (sharedHeadline || parseIsoDate(sharedDate)) calculate({ updateUrl: false });
