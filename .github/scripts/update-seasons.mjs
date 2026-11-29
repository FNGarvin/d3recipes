// Rewrites web/seasons.json: "lists" from the premade_s<season>_<sc|hc>.json files in web/, and, with --start SEASON WHEN, a schedule
// entry making SEASON the site's default season from WHEN on (an ISO time with a zone, e.g. 2026-12-13T19:00:00-05:00; it replaces
// an earlier entry for that season). Run from the repository root: node .github/scripts/update-seasons.mjs [--start 41 2026-12-13T19:00:00-05:00]
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const FILE = 'web/seasons.json';
const doc = JSON.parse(readFileSync(FILE, 'utf8'));

const lists = { sc: [], hc: [] };
for (const n of readdirSync('web')) {
  const m = /^premade_s(\d+)_(sc|hc)\.json$/.exec(n);
  if (m) lists[m[2]].push(+m[1]);
}
for (const k of Object.keys(lists)) lists[k].sort((a, b) => a - b);
doc.lists = lists;

const at = process.argv.indexOf('--start');
if (at >= 0) {
  const season = +process.argv[at + 1], from = process.argv[at + 2];
  if (!(Number.isInteger(season) && season > 0)) throw new Error('--start needs a season number');
  if (!from || !/(Z|[+-]\d\d:\d\d)$/.test(from) || !Number.isFinite(Date.parse(from))) {
    throw new Error(`--start ${season} needs a time with a zone, e.g. 2026-12-13T19:00:00-05:00 (got "${from}")`);
  }
  doc.schedule = (doc.schedule || []).filter((e) => e.season !== season).concat([{ season, from }]);
}
// oldest first; the entry without a start (always in force) leads
const t = (e) => (e.from ? Date.parse(e.from) : -Infinity);
doc.schedule = (doc.schedule || []).sort((a, b) => t(a) - t(b));

// one schedule entry per line, so a hand edit or a diff stays readable
const flat = (v) => JSON.stringify(v).replace(/":/g, '": ').replace(/,"/g, ', "');
writeFileSync(FILE, '{\n "schedule": [\n' + doc.schedule.map((e) => '  ' + flat({ season: e.season, from: e.from ?? null })).join(',\n') +
  '\n ],\n "lists": ' + flat(doc.lists) + '\n}\n');
console.log(`seasons.json: lists ${JSON.stringify(doc.lists)}, schedule ${doc.schedule.map((e) => `${e.season}${e.from ? ' from ' + e.from : ''}`).join(', ')}`);
