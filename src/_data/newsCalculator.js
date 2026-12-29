// The worked example on gematria-news-calculator.html, computed at build time
// from the same engines the page's calculator runs in the browser
// (page-scripts/multi-cipher-engine.mjs and page-scripts/date-numerology.mjs).
// No number in the example is typed by hand;
// tests/gematria-news-calculator-page.test.mjs renders the page and checks
// each one again.
import { calculateAllCiphers } from '../../page-scripts/multi-cipher-engine.mjs';
import { calculateDateSums, parseIsoDate, sharedNumbers } from '../../page-scripts/date-numerology.mjs';

// A real headline-shaped sentence about a well-dated public event, chosen for
// being neutral rather than for any match it makes.
const EXAMPLE_HEADLINE = 'Total solar eclipse crosses North America';
const EXAMPLE_DATE = '2024-04-08';
const EXAMPLE_DATE_LABEL = 'April 8, 2024';

const date = parseIsoDate(EXAMPLE_DATE);
if (!date) throw new Error(`newsCalculator: ${EXAMPLE_DATE} is not a date`);
const ciphers = calculateAllCiphers(EXAMPLE_HEADLINE);
const dateResult = calculateDateSums(date);

export default {
  example: {
    headline: EXAMPLE_HEADLINE,
    isoDate: EXAMPLE_DATE,
    dateLabel: EXAMPLE_DATE_LABEL,
    letterCount: ciphers[0].letterCount,
    ciphers,
    sums: dateResult.sums,
    dayOfYear: dateResult.dayOfYear,
    daysLeft: dateResult.daysLeft,
    shared: sharedNumbers(ciphers, dateResult),
    href: `/gematria-news-calculator.html?headline=${encodeURIComponent(EXAMPLE_HEADLINE)}&date=${EXAMPLE_DATE}`,
  },
  cipherCount: ciphers.length,
};
