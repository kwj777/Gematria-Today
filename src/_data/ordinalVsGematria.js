// Numbers for english-ordinal-vs-english-gematria.html, generated at build time
// from the multi-cipher engine (English Ordinal and Sumerian columns) and the
// main calculator's englishGematria(). No value on that page is typed by hand,
// and the build fails if the two engines ever stop agreeing that English
// Gematria is English Ordinal times six -- the claim the whole page rests on.
import { calculateCipher, digitalRoot } from '../../page-scripts/multi-cipher-engine.mjs';
import { englishGematria } from '../../netlify/edge-functions/lib/og-meta.mjs';

const FACTOR = 6;
const EXAMPLE_WORD = 'GEMATRIA';
const PAIR = ['ENGLISH', 'JESUS'];

function fail(message) {
  throw new Error(`ordinalVsGematria: ${message}`);
}

const ordinal = (text) => calculateCipher(text, 'english-ordinal');
const sumerian = (text) => calculateCipher(text, 'sumerian');

function checked(text) {
  const o = ordinal(text);
  const s = sumerian(text);
  const g = englishGematria(text);
  if (s.total !== g) fail(`${text}: Sumerian ${s.total} but the calculator gives ${g}`);
  if (g !== o.total * FACTOR) fail(`${text}: ${g} is not ${FACTOR} x ${o.total}`);
  return {
    word: text,
    ordinal: o.total,
    gematria: g,
    ordinalRoot: o.digitalRoot,
    gematriaRoot: digitalRoot(g),
    letters: o.perLetter.map(({ letter, value }) => ({ letter, ordinal: value, gematria: value * FACTOR })),
  };
}

const letters = Array.from({ length: 26 }, (_, index) => {
  const letter = String.fromCharCode(65 + index);
  const row = checked(letter);
  return { letter, ordinal: row.ordinal, gematria: row.gematria };
});

const example = checked(EXAMPLE_WORD);
const pair = PAIR.map(checked);
if (pair[0].ordinal !== pair[1].ordinal) fail(`${PAIR.join(' and ')} no longer share an English Ordinal total`);

// Every English Gematria total is a multiple of six, so its digital root can
// only be 3, 6 or 9. The page says so; check it over every possible root.
const gematriaRoots = [...new Set(Array.from({ length: 200 }, (_, n) => digitalRoot((n + 1) * FACTOR)))].sort();
if (gematriaRoots.join(',') !== '3,6,9') fail(`multiples of six have digital roots ${gematriaRoots}`);

export default {
  factor: FACTOR,
  letters,
  first: letters[0],
  last: letters[25],
  example,
  pair,
  exampleSum: example.letters.map((l) => `${l.letter}&nbsp;${l.ordinal}`).join(' + '),
  exampleSumGematria: example.letters.map((l) => `${l.letter}&nbsp;${l.gematria}`).join(' + '),
};
