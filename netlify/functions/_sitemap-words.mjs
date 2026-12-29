// What goes in /sitemap-words.xml, in one place.
//
// THE RULE. A /w/ page is listed when, and only when, it is one of:
//   1. a featured word (_featured-words.mjs): it carries a written note on who
//      or what the word refers to and links to the Bible names hub, so it is
//      more than the values any calculator would compute; or
//   2. a search-earned word (_search-earned-words.mjs): Google has already
//      shown its page to searchers, which is the evidence that it is wanted.
// Nothing else. A generated word page with only its letter sum, digital root
// and list of words sharing the value has nothing a search engine can't
// compute for itself, and the 10,022 of them the old database-driven sitemap
// listed are what left 3,088 pages "Crawled - currently not indexed" and took
// the indexed count from 471 to 217 in December 2026. The /v/ value pages
// are left out for the same reason: a list of words sharing a number, with no
// writing of their own.
//
// Pages left out of the sitemap are not hidden: every /w/ and /v/ page still
// renders, keeps the robots tag word-page.mjs gives it, and stays linked from
// the calculator and from its neighbours. Only the sitemap changed.
//
// The list comes from code, not the words table, so the sitemap is a static
// file the build writes (scripts/build-words-sitemap.mjs) and lint checks.
import { FEATURED_WORDS, featuredWordPath, getFeaturedWord } from './_featured-words.mjs';
import { SEARCH_EARNED_WORDS, searchEarnedWordPath } from './_search-earned-words.mjs';
import { isPublishableWord } from './_words.mjs';

export const SITE_ORIGIN = 'https://gematria.today';

// Source files whose last commit dates a page's <lastmod>. A featured page
// changes when its note or the page template does; a search-earned page has
// no note, so only the template dates it.
export const FEATURED_SOURCES = Object.freeze(['netlify/functions/_featured-words.mjs', 'netlify/functions/word-page.mjs']);
export const EARNED_SOURCES = Object.freeze(['netlify/functions/word-page.mjs']);

export function escapeXml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Every listed page once, featured first, each under the URL its own page
// declares canonical. A search-earned word that is also featured is listed
// once, at the featured path; one that fails the publishing rule (a slur, a
// phrase storage would refuse) is never listed.
export function wordSitemapEntries({ featured = FEATURED_WORDS, earned = SEARCH_EARNED_WORDS } = {}) {
  const seen = new Set();
  const entries = [];
  const add = (path, sources) => {
    if (seen.has(path.toLowerCase())) return;
    seen.add(path.toLowerCase());
    entries.push({ path, sources });
  };
  for (const entry of featured) {
    if (isPublishableWord(entry.word)) add(featuredWordPath(entry.word), FEATURED_SOURCES);
  }
  for (const word of earned) {
    if (!isPublishableWord(word)) continue;
    const isFeatured = getFeaturedWord(word);
    add(isFeatured ? featuredWordPath(isFeatured.word) : searchEarnedWordPath(word), isFeatured ? FEATURED_SOURCES : EARNED_SOURCES);
  }
  return entries;
}

export function buildWordsSitemapXml(entries, origin = SITE_ORIGIN) {
  const body = entries
    .map(({ path, lastmod }) => {
      const lastmodLine = lastmod ? `\n    <lastmod>${escapeXml(lastmod)}</lastmod>` : '';
      return `  <url>\n    <loc>${escapeXml(`${origin}${path}`)}</loc>${lastmodLine}\n  </url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}
