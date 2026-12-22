// The nightly run: scores every finished service day that has no score yet,
// oldest first, because each day uses settings learned on the days before it.
//
// It asks the site what is missing instead of assuming "yesterday". GitHub can
// start a scheduled run most of a day late, and two runs that slipped past
// midnight skipped 2026-11-30 and 2026-12-13.
//
// Usage: node pipeline/nightly.mjs [--list]    Env: as score.mjs
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { unscored } from './days.mjs';

const URL_BASE = process.env.BIDE_URL || 'https://bide.tgoyal.me';
// A day takes about 3 minutes and the workflow stops at 30; any more wait
// for the next night.
const MAX_DAYS = 6;

const res = await fetch(`${URL_BASE}/api/scores`);
if (!res.ok) throw new Error(`scores: ${res.status}`);
const due = unscored(await res.json());
console.log(due.length ? `to score: ${due.join(', ')}` : 'every finished day is scored');
if (process.argv.includes('--list')) process.exit(0);

const failed = [];
for (const date of due.slice(0, MAX_DAYS)) {
  const run = spawnSync(process.execPath, [fileURLToPath(new URL('./score.mjs', import.meta.url)), '--date', date], { stdio: 'inherit' });
  if (run.status !== 0) failed.push(date);
}
if (failed.length) {
  console.error(`failed: ${failed.join(', ')}`);
  process.exit(1);
}
