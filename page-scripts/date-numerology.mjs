// Pure date sums for the gematria news calculator.
//
// These are the five ways of adding up a calendar date that news-gematria
// readers most often quote, plus the date's place in its year. Every one is
// plain arithmetic on the digits of the date as written month/day/year; none
// of them says anything about what a date means. Used by
// gematria-news-calculator.html (in the browser and at build time) and by
// tests/gematria-news-calculator-page.test.mjs.

const sumDigits = (value) => String(Math.abs(Math.trunc(value))).split('').reduce((total, digit) => total + Number(digit), 0);

export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

const DAYS_BEFORE_MONTH = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];

// "2026-12-29" -> { year: 2026, month: 12, day: 29 }, or null for anything
// that is not a real calendar date. Parsed by hand rather than through Date,
// which reads a bare ISO date as UTC midnight and can land on the day before
// in the visitor's time zone.
export function parseIsoDate(value) {
  const match = String(value ?? '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  if (year < 1 || month < 1 || month > 12 || day < 1) return null;
  const monthLength = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  if (day > monthLength) return null;
  return { year, month, day };
}

export function toIsoDate({ year, month, day }) {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function dayOfYear({ year, month, day }) {
  return DAYS_BEFORE_MONTH[month - 1] + day + (month > 2 && isLeapYear(year) ? 1 : 0);
}

export function daysInYear(year) {
  return isLeapYear(year) ? 366 : 365;
}

// Each sum names its method and shows its working, so a visitor can check it
// and quote the method alongside the number.
export function calculateDateSums(date) {
  const { year, month, day } = date;
  const century = Math.floor(year / 100);
  const yy = year % 100;
  const yearDigits = String(year).split('').map(Number);
  const monthDay = `${month} + ${day}`;
  const sums = [
    {
      id: 'full',
      name: 'Month + day + both halves of the year',
      working: `${monthDay} + ${century} + ${yy}`,
      total: month + day + century + yy,
    },
    {
      id: 'month-day-year-digits',
      name: 'Month + day + digits of the year',
      working: `${monthDay} + ${yearDigits.join(' + ')}`,
      total: month + day + sumDigits(year),
    },
    {
      id: 'short',
      name: 'Month + day + two-digit year',
      working: `${monthDay} + ${yy}`,
      total: month + day + yy,
    },
    {
      id: 'all-digits',
      name: 'Every digit of the date',
      working: [...String(month), ...String(day), ...String(year)].join(' + '),
      total: sumDigits(month) + sumDigits(day) + sumDigits(year),
    },
    {
      id: 'short-digits',
      name: 'Digits of month, day and two-digit year',
      working: [...String(month), ...String(day), ...String(yy)].join(' + '),
      total: sumDigits(month) + sumDigits(day) + sumDigits(yy),
    },
  ];
  const position = dayOfYear(date);
  return {
    sums,
    dayOfYear: position,
    daysLeft: daysInYear(year) - position,
  };
}

// The numbers a headline and a date have in common: every cipher total that
// equals one of the date sums or the day's position. Reported so the visitor
// doesn't have to scan two tables, with no claim that a match means anything.
export function sharedNumbers(cipherResults, dateResult) {
  const dateNumbers = [
    ...dateResult.sums.map((sum) => ({ label: sum.name, value: sum.total })),
    { label: 'Day of the year', value: dateResult.dayOfYear },
    { label: 'Days left in the year', value: dateResult.daysLeft },
  ];
  const matches = [];
  for (const cipher of cipherResults) {
    for (const entry of dateNumbers) {
      if (cipher.total > 0 && cipher.total === entry.value) {
        matches.push({ value: cipher.total, cipherName: cipher.cipherName, dateLabel: entry.label });
      }
    }
  }
  return matches;
}
