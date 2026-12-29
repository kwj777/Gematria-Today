import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import Eleventy from '@11ty/eleventy';

import { CIPHERS, calculateAllCiphers } from '../page-scripts/multi-cipher-engine.mjs';
import { calculateDateSums, dayOfYear, daysInYear, isLeapYear, parseIsoDate, sharedNumbers, toIsoDate } from '../page-scripts/date-numerology.mjs';
import { STATIC_PATHS } from '../netlify/functions/sitemap-xml.mjs';

// gematria-news-calculator.html: a headline in every English cipher beside a
// date's usual sums. The worked example is computed at build time
// (src/_data/newsCalculator.js); this test renders the page and checks every
// number in it against the engines directly, and checks the date sums
// themselves against hand-worked dates.
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PAGE = 'gematria-news-calculator.html';
const read = (path) => readFileSync(join(ROOT, path), 'utf8');

process.chdir(ROOT);

async function renderPage() {
  const eleventy = new Eleventy(join('src', PAGE), join(tmpdir(), 'gematria-news-calculator-test'), {
    quietMode: true,
    configPath: 'eleventy.config.mjs',
  });
  const results = await eleventy.toJSON();
  const page = results.find((result) => result.inputPath.endsWith(PAGE));
  assert.ok(page, 'page rendered');
  return page.content;
}

test('date sums for a hand-worked date', () => {
  const result = calculateDateSums({ year: 2026, month: 12, day: 29 });
  const byId = Object.fromEntries(result.sums.map((sum) => [sum.id, sum]));
  assert.equal(byId.full.total, 12 + 29 + 20 + 26);
  assert.equal(byId.full.working, '12 + 29 + 20 + 26');
  assert.equal(byId['month-day-year-digits'].total, 12 + 29 + 2 + 0 + 2 + 6);
  assert.equal(byId.short.total, 12 + 29 + 26);
  assert.equal(byId['all-digits'].total, 1 + 2 + 2 + 9 + 2 + 0 + 2 + 6);
  assert.equal(byId['all-digits'].working, '1 + 2 + 2 + 9 + 2 + 0 + 2 + 6');
  assert.equal(byId['short-digits'].total, 1 + 2 + 2 + 9 + 2 + 6);
  assert.equal(result.dayOfYear, 363);
  assert.equal(result.daysLeft, 2);
});

test('every working line adds up to its total', () => {
  for (const iso of ['2024-04-08', '2000-02-29', '1999-12-31', '2026-01-01', '2101-07-04']) {
    for (const sum of calculateDateSums(parseIsoDate(iso)).sums) {
      const added = sum.working.split(' + ').reduce((total, part) => total + Number(part), 0);
      assert.equal(added, sum.total, `${iso} ${sum.id}`);
    }
  }
});

test('day of the year and days left handle leap years and the ends of the year', () => {
  assert.equal(isLeapYear(2024), true);
  assert.equal(isLeapYear(1900), false);
  assert.equal(isLeapYear(2000), true);
  assert.equal(dayOfYear({ year: 2026, month: 1, day: 1 }), 1);
  assert.equal(dayOfYear({ year: 2024, month: 12, day: 31 }), 366);
  assert.equal(dayOfYear({ year: 2024, month: 3, day: 1 }), 61);
  assert.equal(dayOfYear({ year: 2025, month: 3, day: 1 }), 60);
  assert.equal(calculateDateSums({ year: 2025, month: 12, day: 31 }).daysLeft, 0);
  assert.equal(daysInYear(2024), 366);
});

test('only real calendar dates parse, and they round-trip', () => {
  assert.deepEqual(parseIsoDate('2024-02-29'), { year: 2024, month: 2, day: 29 });
  for (const bad of ['2025-02-29', '2026-13-01', '2026-04-31', '2026-4-1', '', 'today', null]) {
    assert.equal(parseIsoDate(bad), null, String(bad));
  }
  assert.equal(toIsoDate(parseIsoDate('2024-04-08')), '2024-04-08');
});

test('shared numbers pair a cipher total with the date number it equals', () => {
  const date = calculateDateSums({ year: 2026, month: 12, day: 29 });
  const matches = sharedNumbers([{ cipherName: 'X', total: 67 }, { cipherName: 'Y', total: 0 }, { cipherName: 'Z', total: 363 }], date);
  assert.deepEqual(matches.map((match) => [match.value, match.cipherName]), [[67, 'X'], [363, 'Z']]);
});

test('the rendered worked example matches the engines', async () => {
  const html = await renderPage();
  const headline = html.match(/The headline <q>([^<]+)<\/q>/)[1];
  const iso = html.match(/headline=[^&"]+&amp;date=(\d{4}-\d{2}-\d{2})/)[1];
  for (const cipher of calculateAllCiphers(headline)) {
    assert.match(html, new RegExp(`data-cipher="${cipher.cipherId}">${cipher.total}<`), cipher.cipherId);
  }
  const date = calculateDateSums(parseIsoDate(iso));
  for (const sum of date.sums) {
    assert.match(html, new RegExp(`data-sum="${sum.id}">${sum.total}<`), sum.id);
  }
  assert.match(html, new RegExp(`data-example="day-of-year">${date.dayOfYear}<`));
  assert.match(html, new RegExp(`data-example="days-left">${date.daysLeft}<`));

  // "Seven ciphers against seven date numbers give forty-nine chances".
  assert.equal(CIPHERS.length, 7);
  assert.equal(date.sums.length + 2, 7);
  assert.match(html, /Seven ciphers against seven date numbers give forty-nine chances/);
});

test('the page is indexable, canonical, in the sitemap, and its FAQ matches its JSON-LD', async () => {
  const html = await renderPage();
  assert.match(html, /<link rel="canonical" href="https:\/\/gematria\.today\/gematria-news-calculator\.html" \/>/);
  assert.match(html, /<meta name="robots" content="index,follow/);
  assert.match(html, /<h1[^>]*>Gematria News Calculator<\/h1>/);
  assert.ok(STATIC_PATHS.includes('/gematria-news-calculator.html'));
  assert.ok(read('sitemap.xml').includes('<loc>https://gematria.today/gematria-news-calculator.html</loc>'));

  const faq = JSON.parse(html.match(/<script type="application\/ld\+json">\s*(\{\s*"@context": "https:\/\/schema\.org",\s*"@type": "FAQPage"[\s\S]*?)\s*<\/script>/)[1]);
  const visible = [...html.matchAll(/<dt class="h6 mt-3">([^<]+)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)]
    .map(([, question, answer]) => ({ question, answer: answer.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ') }));
  assert.equal(faq.mainEntity.length, visible.length);
  faq.mainEntity.forEach((entry, index) => {
    assert.equal(entry.name, visible[index].question);
    assert.equal(entry.acceptedAnswer.text, visible[index].answer);
  });
});

test('the calculator and the cipher chart link to the news calculator', () => {
  for (const page of ['src/calculator.html', 'src/gematria-cipher-chart.html', 'src/multi-cipher-calculator.html', 'src/tools.html']) {
    assert.ok(read(page).includes('href="/gematria-news-calculator.html"'), page);
  }
});

test('the browser script renders user text as text, never as HTML', () => {
  const source = read('page-scripts/gematria-news-calculator-1.js');
  assert.ok(!/innerHTML/.test(source), 'headline text must not reach innerHTML');
  assert.match(source, /from '\/page-scripts\/multi-cipher-engine\.mjs'/);
  assert.match(source, /from '\/page-scripts\/date-numerology\.mjs'/);
});
