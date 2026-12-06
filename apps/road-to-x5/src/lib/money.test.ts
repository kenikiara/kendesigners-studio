import { test } from 'node:test';
import assert from 'node:assert/strict';
import { netCash, onPaper, newlyReached, challengeProgress, drawdownPct, parseCents, dailyPaceNeeded, fmtUsd } from './money.ts';
import { dailyScore, isSuccess, streak, type DayFacts } from './score.ts';
import { addDays } from './dates.ts';

test('net cash counts only withdrawn money minus spending and reinvestment', () => {
  assert.equal(
    netCash([
      { type: 'income', amount_cents: 300_000 },
      { type: 'expense', amount_cents: 40_000 },
      { type: 'reinvest', amount_cents: 54_000 },
      { type: 'adjust', amount_cents: -1_000 },
    ]),
    205_000,
  );
});

test('on paper ignores challenges and losses, applies split to funded profit', () => {
  assert.equal(
    onPaper([
      { type: 'challenge', status: 'active', start_cents: 10_000_000, latest_cents: 10_500_000, split_pct: null },
      { type: 'funded', status: 'active', start_cents: 5_000_000, latest_cents: 5_100_000, split_pct: 80 },
      { type: 'funded', status: 'active', start_cents: 5_000_000, latest_cents: 4_900_000, split_pct: 80 },
      { type: 'personal', status: 'active', start_cents: 100_000, latest_cents: 120_000, split_pct: null },
    ]),
    80_000 + 120_000,
  );
});

test('milestones crossed once', () => {
  const ms = [100_000, 1_000_000, 2_000_000];
  assert.deepEqual(newlyReached(1_500_000, ms, []), [100_000, 1_000_000]);
  assert.deepEqual(newlyReached(1_500_000, ms, [100_000, 1_000_000]), []);
});

test('challenge maths', () => {
  assert.equal(challengeProgress(10_000_000, 10_500_000, 10), 0.5);
  assert.equal(drawdownPct(10_000_000, 10_000_000, 9_700_000), 3);
  assert.equal(drawdownPct(10_000_000, 10_000_000, 10_100_000), 0);
});

test('parse and format', () => {
  assert.equal(parseCents('1,250.50'), 125_050);
  assert.equal(parseCents('abc'), null);
  assert.equal(fmtUsd(-125_050), '−$1,251');
  assert.equal(dailyPaceNeeded(0, 10_000_000, 100), 100_000);
});

const full: DayFacts = {
  morningSelfie: true, eveningSelfie: true, waterMl: 1500, waterTargetMl: 1500, workoutLogged: true,
  tradingCheckedIn: true, tradesTotal: 2, tradesFollowedPlan: 2, mind: true, spirit: true,
};

test('success requires the selfie', () => {
  assert.equal(isSuccess(full), true);
  assert.equal(dailyScore(full), 100);
  assert.equal(isSuccess({ ...full, eveningSelfie: false }), false);
});

test('streak counts back from today or yesterday', () => {
  const m = new Map([['2026-12-04', true], ['2026-12-05', true], ['2026-12-06', false]]);
  assert.equal(streak(m, '2026-12-06', (d) => addDays(d, -1)), 2);
});
