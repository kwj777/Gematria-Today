import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Answer-ready pages (AEO Phase 2, December 2026). AI assistants quote the
// first plain answer on a page, its FAQ structured data and its byline, so
// those three things have to be short, true to the visible page, and dated
// consistently. Runs against src/ so it needs no build.
const SRC = new URL('../src/', import.meta.url).pathname;
const read = (page) => readFileSync(join(SRC, page), 'utf8');
const PAGES = readdirSync(SRC).filter((name) => name.endsWith('.html'));

const ENTITIES = { '&nbsp;': ' ', '&rsquo;': '\u2019', '&lsquo;': '\u2018', '&ldquo;': '\u201c', '&rdquo;': '\u201d', '&mdash;': '\u2014', '&ndash;': '\u2013', '&hellip;': '\u2026', '&middot;': '\u00b7', '&rarr;': '\u2192', '&amp;': '&', '&quot;': '"' };
function textOf(html) {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z]+;/g, (entity) => ENTITIES[entity] ?? entity)
    .replace(/\s+/g, ' ')
    .trim();
}

function jsonLdNodes(html) {
  const nodes = [];
  for (const [, raw] of html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    const parsed = JSON.parse(raw);
    nodes.push(...(parsed['@graph'] || (Array.isArray(parsed) ? parsed : [parsed])));
  }
  return nodes;
}

// Pages whose opening paragraph is the direct answer to the question the page
// targets. The comparison page is built from template values, so its lead is
// checked in its own test below.
const DIRECT_ANSWER_PAGES = ['index.html', 'calculator.html', 'multi-cipher-calculator.html', 'name-calculator.html', 'about.html', 'gematria-calculators-compared.html'];

for (const page of DIRECT_ANSWER_PAGES) {
  test(`${page} opens with a 40 to 60 word direct answer`, () => {
    const html = read(page);
    const main = html.slice(html.indexOf('<main'));
    const lead = main.match(/<p\b[^>]*class="lead[^"]*"[^>]*>([\s\S]*?)<\/p>/);
    assert.ok(lead, `${page} has no lead paragraph`);
    const words = textOf(lead[1]).split(' ').length;
    assert.ok(words >= 40 && words <= 60, `${page} lead is ${words} words`);
  });
}

// Pages with a visible #faq list. Not all of them open on a direct answer.
for (const page of [...DIRECT_ANSWER_PAGES, 'how-to-use-gematria.html', 'faq.html']) {
  test(`${page} FAQ structured data matches its visible questions and answers word for word`, () => {
    const html = read(page);
    const faq = jsonLdNodes(html).find((node) => node['@type'] === 'FAQPage');
    assert.ok(faq, `${page} has no FAQPage`);
    const section = html.slice(html.indexOf('<section id="faq"'));
    const visible = [...section.slice(0, section.indexOf('</section>')).matchAll(/<dt class="h6 mt-3">([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)]
      .map(([, question, answer]) => [textOf(question), textOf(answer)]);
    const marked = faq.mainEntity.map((entry) => [entry.name, entry.acceptedAnswer.text]);
    assert.ok(visible.length >= 4, `${page} shows ${visible.length} questions`);
    assert.deepEqual(marked, visible);
  });
}

test('a visible "updated" date always matches the dateModified the page declares', () => {
  let checked = 0;
  for (const page of PAGES) {
    const html = read(page);
    const declared = new Set(jsonLdNodes(html).map((node) => node.dateModified).filter(Boolean));
    if (declared.size === 0) continue;
    const shown = [...html.matchAll(/[Uu]pdated:? <time datetime="(\d{4}-\d{2}-\d{2})">/g)].map(([, date]) => date);
    if (shown.length === 0) continue;
    checked += 1;
    assert.equal(declared.size, 1, `${page} declares more than one dateModified: ${[...declared]}`);
    for (const date of shown) assert.equal(date, [...declared][0], `${page} shows updated ${date} but declares ${[...declared][0]}`);
  }
  assert.ok(checked >= 8, `only ${checked} pages checked`);
});

test('every Person byline in structured data is Kevin, linked to the About page that describes him', () => {
  const about = jsonLdNodes(read('about.html'));
  const person = about.find((node) => node['@type'] === 'Person');
  assert.equal(person['@id'], 'https://gematria.today/about.html#kevin');
  assert.deepEqual(person.sameAs, ['https://lunarwebstudio.com/about.html']);

  let authors = 0;
  for (const page of PAGES) {
    for (const node of jsonLdNodes(read(page))) {
      const author = node.author;
      if (!author || author['@type'] !== 'Person') continue;
      authors += 1;
      assert.equal(author['@id'], person['@id'], `${page}`);
      assert.equal(author.name, person.name, `${page}`);
      assert.equal(author.url, 'https://gematria.today/about.html', `${page}`);
    }
    // The blog index and its posts still carry the editorial-team byline until
    // each post's real author is recorded; every other page names Kevin.
    const meta = page === 'blog.html' ? null : read(page).match(/<meta name="author" content="([^"]*)"/);
    if (meta) assert.equal(meta[1], 'Kevin, Lunar Web Studio', `${page} meta author`);
  }
  assert.ok(authors >= 8, `only ${authors} Person authors found`);
});

test('the English Ordinal vs English Gematria page is built from the engines, not typed by hand', async () => {
  const { default: data } = await import('../src/_data/ordinalVsGematria.js');
  assert.equal(data.letters.length, 26);
  for (const row of data.letters) assert.equal(row.gematria, row.ordinal * 6);
  assert.equal(data.example.ordinal, 74);
  assert.equal(data.example.gematria, 444);
  const html = read('english-ordinal-vs-english-gematria.html');
  assert.doesNotMatch(html.slice(html.indexOf('<main')), /<td>\d+<\/td>/, 'table cells must come from the data file');
  // `d` is set inside the body, so in the head it renders as nothing.
  assert.doesNotMatch(html.slice(0, html.indexOf('set d =')), /\{\{\s*d\./, 'the head must use ordinalVsGematria, not d');
  assert.match(html, /<link rel="canonical" href="https:\/\/gematria\.today\/english-ordinal-vs-english-gematria\.html" \/>/);
});

test('the calculator comparison quotes this site\'s own values correctly', async () => {
  // Gematrix.org's numbers (LIGHT = 336 English, 56 Simple, 144 Jewish with
  // T = 100) were read off its public result page on December 21, 2026 and
  // cannot be recomputed here; this site's side of every claim can.
  const { calculateCipher } = await import('../page-scripts/multi-cipher-engine.mjs');
  const html = read('gematria-calculators-compared.html');
  assert.equal(calculateCipher('LIGHT', 'sumerian').total, 336);
  assert.equal(calculateCipher('LIGHT', 'english-ordinal').total, 56);
  assert.equal(calculateCipher('LIGHT', 'jewish-latin').total, 254);
  assert.equal(calculateCipher('T', 'jewish-latin').total, 200);
  // Omni Calculator's own worked examples, which the page says come out the same here.
  assert.equal(calculateCipher('Omni Calculator', 'sumerian').total, 942);
  assert.equal(calculateCipher('Gematria', 'english-ordinal').total, 74);
  for (const claim of ['254 in Gematria.Today&rsquo;s Jewish / Latin cipher, which counts T as 200']) {
    assert.ok(html.includes(claim), `page no longer says: ${claim}`);
  }
});
