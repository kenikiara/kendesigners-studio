// Pure money/goal maths. No React Native imports so it can be unit-tested with node.

export type LedgerType = 'income' | 'expense' | 'reinvest' | 'adjust';
export type AccountType = 'challenge' | 'funded' | 'personal';

export interface LedgerRow {
  type: LedgerType;
  amount_cents: number; // positive for income/expense/reinvest; signed for adjust
}

export interface AccountSnapshot {
  type: AccountType;
  status: string;
  start_cents: number;
  latest_cents: number | null;
  split_pct: number | null;
}

export const DEFAULT_MILESTONES = [1_000, 10_000, 20_000, 50_000, 100_000];

/** Cash you could withdraw and hold today. */
export function netCash(rows: LedgerRow[]): number {
  let total = 0;
  for (const r of rows) {
    if (r.type === 'income') total += r.amount_cents;
    else if (r.type === 'expense' || r.type === 'reinvest') total -= r.amount_cents;
    else total += r.amount_cents;
  }
  return total;
}

/** Money sitting in accounts that is not yet withdrawn. Never counted toward the goal. */
export function onPaper(accounts: AccountSnapshot[]): number {
  let total = 0;
  for (const a of accounts) {
    if (a.status !== 'active' || a.latest_cents == null) continue;
    if (a.type === 'funded') {
      const profit = a.latest_cents - a.start_cents;
      if (profit > 0) total += Math.round((profit * (a.split_pct ?? 80)) / 100);
    } else if (a.type === 'personal') {
      total += Math.max(0, a.latest_cents);
    }
  }
  return total;
}

export function progress(net: number, goal: number): number {
  if (goal <= 0) return 0;
  return Math.max(0, Math.min(1, net / goal));
}

export function dailyPaceNeeded(net: number, goal: number, daysLeft: number): number {
  const remaining = Math.max(0, goal - net);
  return daysLeft > 0 ? Math.ceil(remaining / daysLeft) : remaining;
}

/** Milestones (in cents) newly crossed: reached by `net` but not in `alreadyReached`. */
export function newlyReached(net: number, milestonesCents: number[], alreadyReached: number[]): number[] {
  const done = new Set(alreadyReached);
  return milestonesCents.filter((m) => net >= m && !done.has(m)).sort((a, b) => a - b);
}

export function nextMilestone(net: number, milestonesCents: number[]): number | null {
  const sorted = [...milestonesCents].sort((a, b) => a - b);
  return sorted.find((m) => m > net) ?? null;
}

/** Challenge progress toward its profit target, 0..1 (can be negative when in drawdown). */
export function challengeProgress(start: number, balance: number, targetPct: number): number {
  const target = (start * targetPct) / 100;
  if (target <= 0) return 0;
  return (balance - start) / target;
}

/** Percent of start balance lost from `from` to `balance` (0 if in profit). */
export function drawdownPct(start: number, from: number, balance: number): number {
  if (start <= 0) return 0;
  return Math.max(0, ((from - balance) / start) * 100);
}

export function fmtUsd(cents: number, opts: { sign?: boolean; decimals?: boolean } = {}): string {
  const v = cents / 100;
  const abs = Math.abs(v);
  const s = abs.toLocaleString('en-US', {
    minimumFractionDigits: opts.decimals ? 2 : 0,
    maximumFractionDigits: opts.decimals ? 2 : 0,
  });
  const sign = v < 0 ? '−' : opts.sign && v > 0 ? '+' : '';
  return `${sign}$${s}`;
}

export function fmtKes(cents: number, rate: number): string {
  const kes = (cents / 100) * rate;
  const abs = Math.abs(kes);
  let s: string;
  if (abs >= 1_000_000) s = `${(abs / 1_000_000).toFixed(2)}M`;
  else if (abs >= 1_000) s = `${(abs / 1_000).toFixed(1)}K`;
  else s = abs.toFixed(0);
  return `${kes < 0 ? '−' : ''}KES ${s}`;
}

/** Parse user-typed money ("1,250.50") into cents. Returns null if invalid. */
export function parseCents(input: string): number | null {
  const cleaned = input.replace(/[,\s$]/g, '');
  if (cleaned === '' || !/^-?\d*\.?\d*$/.test(cleaned)) return null;
  const n = Number(cleaned);
  if (!Number.isFinite(n)) return null;
  return Math.round(n * 100);
}
