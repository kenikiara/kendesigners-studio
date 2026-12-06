import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupTrades, maxDrawdown, profitFactor, weekdayOf, type TradeLite } from './insights.ts';

const t = (o: Partial<TradeLite>): TradeLite => ({ date: '2026-12-07', setup: 'OB', symbol: 'XAUUSD', outcome: 'win', pnl_cents: 100, r_mult: '1', feeling: 3, followed_plan: 1, ...o });

test('groups closed trades by key, best first, skipping open ones', () => {
  const g = groupTrades([t({}), t({ outcome: 'loss', pnl_cents: -50, r_mult: '-1' }), t({ setup: 'BO', pnl_cents: 500 }), t({ outcome: 'open' })], (x) => x.setup);
  assert.equal(g[0].key, 'BO');
  assert.equal(g[1].trades, 2);
  assert.equal(g[1].winRate, 0.5);
  assert.equal(g[1].avgR, 0);
});

test('drawdown, profit factor, weekday', () => {
  assert.equal(maxDrawdown([0, 100, 40, 120, 20]), 100);
  assert.equal(profitFactor([t({ pnl_cents: 300 }), t({ pnl_cents: -100 })]), 3);
  assert.equal(weekdayOf('2026-12-07'), 'Mon');
});
