// seasons.json (which prepared lists exist, the default-season schedule) and the rules in seasons.js that read it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { scheduledSeason, startSeason, hasList, FALLBACK } from './seasons.js';

const here = new URL('./', import.meta.url);
const doc = JSON.parse(readFileSync(new URL('./seasons.json', import.meta.url), 'utf8'));

test('seasons.json lists exactly the prepared-list files there are, and each file is the season and mode its name says', () => {
  const files = readdirSync(here).filter((n) => /^premade_s\d+_(sc|hc)\.json$/.test(n)).sort();
  const listed = Object.entries(doc.lists).flatMap(([mode, seasons]) => seasons.map((s) => `premade_s${s}_${mode}.json`)).sort();
  assert.deepEqual(listed, files);
  for (const f of files) {
    const [, s, mode] = /^premade_s(\d+)_(sc|hc)\.json$/.exec(f);
    const d = JSON.parse(readFileSync(new URL('./' + f, import.meta.url), 'utf8'));
    assert.equal(d.season, +s, f + ': season');
    assert.equal(d.hardcore, mode === 'hc', f + ': mode');
  }
  assert.deepEqual(readdirSync(here).filter((n) => /^premade_(sc|hc)\.json$/.test(n)), [], 'no unseasoned list files');
});

test('every schedule entry names a season and a start the browser can read', () => {
  assert.ok(doc.schedule.length > 0);
  for (const e of doc.schedule) {
    assert.ok(Number.isInteger(e.season) && e.season > 0, JSON.stringify(e));
    if (e.from !== null) {
      assert.ok(Number.isFinite(Date.parse(e.from)), 'unreadable start: ' + e.from);
      assert.match(e.from, /(Z|[+-]\d\d:\d\d)$/, 'a start needs a time zone: ' + e.from);
    }
  }
});

test('the schedule picks the latest start that has passed', () => {
  const d = { schedule: [{ season: 40, from: null }, { season: 42, from: '2027-03-01T00:00:00Z' }, { season: 41, from: '2026-12-14T00:00:00Z' }] };
  assert.equal(scheduledSeason(d, Date.parse('2026-12-13T23:59:59Z')), 40);
  assert.equal(scheduledSeason(d, Date.parse('2026-12-14T00:00:00Z')), 41);
  assert.equal(scheduledSeason(d, Date.parse('2027-06-01T00:00:00Z')), 42);
  assert.equal(scheduledSeason({ schedule: [{ season: 41, from: 'not a date' }] }), FALLBACK);
  assert.equal(scheduledSeason(null), FALLBACK);
});

test('a visitor on the default moves with the schedule; one who picked a season keeps it', () => {
  assert.equal(startSeason(null, null, 41), 41);                 // first visit
  assert.equal(startSeason('40', null, 41), 41);                 // saved by the page before the schedule: 40 was its default
  assert.equal(startSeason('37', null, 41), 37);
  assert.equal(startSeason('40', '40', 41), 41);
  assert.equal(startSeason('38', '40', 41), 38);
  assert.equal(startSeason('41', '41', 41), 41);
  assert.equal(startSeason('junk', '40', 41), 41);
});

test('hasList reads the lists per mode', () => {
  const d = { lists: { sc: [40, 41], hc: [40] } };
  assert.equal(hasList(d, 41, 'sc'), true);
  assert.equal(hasList(d, 41, 'hc'), false);
  assert.equal(hasList({}, 40, 'sc'), false);
});
