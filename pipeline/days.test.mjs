// Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { dayWindow, lastFinished, unscored } from './days.mjs';

const at = (s) => Date.parse(s);
const scored = (date, generated) => ({ date, generated });

test('a service day is 3 am to 3 am in Victoria', () => {
  assert.deepEqual(dayWindow('2026-12-21'), [1797847200, 1797933600]);
});

test('the last finished day does not depend on how late the run starts', () => {
  assert.equal(lastFinished(at('2026-12-01T11:40:00Z')), '2026-11-30'); // on time, 4:40 am
  assert.equal(lastFinished(at('2026-12-02T09:21:24Z')), '2026-11-30'); // the run that skipped it, 2:21 am
  assert.equal(lastFinished(at('2026-12-15T08:53:47Z')), '2026-12-13'); // the other one, 1:53 am
  assert.equal(lastFinished(at('2026-12-15T09:59:59Z')), '2026-12-13');
  assert.equal(lastFinished(at('2026-12-15T10:00:00Z')), '2026-12-14');
});

test('skipped days and days scored early are due, oldest first', () => {
  const days = [
    scored('2026-12-02', '2026-12-03T13:49:00Z'),
    scored('2026-12-01', '2026-12-02T09:23:00Z'), // 37 minutes before it was over
    scored('2026-11-29', '2026-12-01T00:21:00Z'),
  ];
  assert.deepEqual(unscored(days, at('2026-12-04T19:52:00Z')), ['2026-11-30', '2026-12-01', '2026-12-03']);
});

test('nothing is due when every day is scored, or from before the first', () => {
  const days = [scored('2026-12-02', '2026-12-03T13:49:00Z'), scored('2026-12-01', '2026-12-02T13:49:00Z')];
  assert.deepEqual(unscored(days, at('2026-12-04T09:00:00Z')), []);
});

test('days whose recordings are gone are left alone', () => {
  const days = [scored('2026-12-21', '2026-12-22T18:15:00Z'), scored('2026-10-31', '2026-11-01T23:20:00Z')];
  assert.equal(unscored(days, at('2026-12-22T19:00:00Z'))[0], '2026-11-24');
});
