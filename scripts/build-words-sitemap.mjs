#!/usr/bin/env node
// Writes sitemap-words.xml from the rule in netlify/functions/_sitemap-words.mjs.
//
//   node scripts/build-words-sitemap.mjs           write the file (npm run build does this)
//   node scripts/build-words-sitemap.mjs --check   fail if the tracked file is out of date (lint)
//
// The file is tracked at the repository root, like sitemap.xml, and Eleventy
// copies it into _site. Each <lastmod> is the last commit date of the source
// files that make up the page (see FEATURED_SOURCES / EARNED_SOURCES). When
// git history can't answer -- a clone too shallow to reach the change, or no
// git at all -- the date already in the tracked file is kept rather than
// guessed, and an entry with no recorded date gets no <lastmod> at all.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

import { SITE_ORIGIN, buildWordsSitemapXml, wordSitemapEntries } from '../netlify/functions/_sitemap-words.mjs';

const mode = process.argv.includes('--check') ? 'check' : 'write';
const rootDir = process.cwd();
const outputPath = join(rootDir, 'sitemap-words.xml');

function git(args) {
  return execFileSync('git', args, { cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
}

// In a shallow clone the oldest commit present lists every file as new, so a
// file whose last change is older than the clone would be dated by that
// boundary commit. Those dates are refused (null) and the tracked one is kept.
function shallowBoundaries() {
  try {
    const path = git(['rev-parse', '--git-path', 'shallow']);
    const file = join(rootDir, path);
    return new Set(existsSync(file) ? readFileSync(file, 'utf8').split(/\s+/).filter(Boolean) : []);
  } catch {
    return null;
  }
}

const boundaries = shallowBoundaries();
const dateCache = new Map();
function lastCommitDate(file) {
  if (boundaries === null) return null;
  if (!dateCache.has(file)) {
    const [hash, seconds] = git(['log', '-1', '--format=%H %ct', 'HEAD', '--', file]).split(' ');
    const valid = hash && !boundaries.has(hash) && Number(seconds) > 0;
    dateCache.set(file, valid ? new Date(Number(seconds) * 1000).toISOString().slice(0, 10) : null);
  }
  return dateCache.get(file);
}

function trackedLastmods() {
  const lastmods = new Map();
  if (!existsSync(outputPath)) return lastmods;
  for (const [, inner] of readFileSync(outputPath, 'utf8').matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = inner.match(/<loc>\s*([^<]+?)\s*<\/loc>/)?.[1];
    const lastmod = inner.match(/<lastmod>\s*([^<]+?)\s*<\/lastmod>/)?.[1];
    if (loc && lastmod) lastmods.set(loc.replace(/&amp;/g, '&'), lastmod);
  }
  return lastmods;
}

const tracked = trackedLastmods();
let fellBack = 0;
const entries = wordSitemapEntries().map(({ path, sources }) => {
  const dates = sources.map(lastCommitDate);
  if (dates.every(Boolean)) return { path, lastmod: dates.sort().at(-1) };
  fellBack += 1;
  return { path, lastmod: tracked.get(`${SITE_ORIGIN}${path}`) || '' };
});
const xml = buildWordsSitemapXml(entries);
const current = existsSync(outputPath) ? readFileSync(outputPath, 'utf8') : '';

if (mode === 'check') {
  if (current !== xml) {
    console.error('sitemap-words.xml is out of date with netlify/functions/_sitemap-words.mjs.');
    console.error('Run `npm run sync:words-sitemap` and commit the result.');
    process.exit(1);
  }
  console.log(`sitemap-words.xml is up to date (${entries.length} URLs).`);
} else if (current === xml) {
  console.log(`sitemap-words.xml already up to date (${entries.length} URLs).`);
} else {
  writeFileSync(outputPath, xml);
  console.log(`Wrote sitemap-words.xml (${entries.length} URLs${fellBack ? `, ${fellBack} lastmod kept from the tracked file: not in git history` : ''}).`);
}
