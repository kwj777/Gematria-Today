// Generated /w/ pages that have earned impressions in Google Search.
//
// The words sitemap lists a word page only when the page has something a
// search engine can't get from the letter sum alone (the featured words, with
// their written notes) or when Google has already shown it to searchers. This
// file is the second half: copy each /w/ URL from Search Console's Pages
// report (Performance > Pages, filter "URL contains /w/", impressions > 0)
// and add the word exactly as the URL spells it, decoded, so "/w/dull-pated"
// is 'dull-pated' and "/w/A%20per%20se" is 'A per se'. The casing matters:
// the page's canonical and the sitemap entry both use this spelling, which is
// the one Google already holds.
//
// A word listed here is also treated as indexable on its /w/ page whatever
// the search-count gate in _words.mjs says, so the sitemap never lists a page
// that tells Google not to index it. Featured words don't need to be repeated
// here; they are always in the sitemap.
//
// After editing, run `npm run sync:words-sitemap` (the build does it too) and
// commit the regenerated sitemap-words.xml.
//
// Empty as of 2026-12-29: December's only Search Console queries were
// "gematria effect calculator" and "gematria effect news calculator", neither
// on a /w/ page, and no earlier export named the word pages it counted.
export const SEARCH_EARNED_WORDS = Object.freeze([]);

const BY_KEY = new Map(SEARCH_EARNED_WORDS.map((word) => [String(word).trim().toLowerCase(), String(word).trim()]));

// The listed spelling of a word, or null when it isn't on the list.
export function getSearchEarnedWord(word) {
  return BY_KEY.get(String(word ?? '').trim().toLowerCase()) || null;
}

export function searchEarnedWordPath(word) {
  return `/w/${encodeURIComponent(String(word).trim())}`;
}
