// Pure aggregation helpers for the insights screen.

export interface TradeLite {
  date: string;
  setup: string;
  symbol: string;
  outcome: 'win' | 'loss' | 'be' | 'open';
  pnl_cents: number;
  r_mult: string;
  feeling: number;
  followed_plan: number;
}

export interface Group {
  key: string;
  trades: number;
  wins: number;
  winRate: number; // 0..1 over closed trades
  pnl: number;
  avgR: number | null;
}

export function groupTrades(trades: TradeLite[], keyOf: (t: TradeLite) => string): Group[] {
  const map = new Map<string, TradeLite[]>();
  for (const t of trades) {
    if (t.outcome === 'open') continue;
    const k = keyOf(t) || '—';
    (map.get(k) ?? map.set(k, []).get(k)!).push(t);
  }
  return [...map.entries()]
    .map(([key, ts]) => {
      const wins = ts.filter((t) => t.outcome === 'win').length;
      const rs = ts.map((t) => Number(t.r_mult)).filter((r) => t_isNum(r));
      return {
        key,
        trades: ts.length,
        wins,
        winRate: ts.length ? wins / ts.length : 0,
        pnl: ts.reduce((s, t) => s + t.pnl_cents, 0),
        avgR: rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : null,
      };
    })
    .sort((a, b) => b.pnl - a.pnl);
}

function t_isNum(n: number): boolean {
  return Number.isFinite(n) && n !== 0;
}

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function weekdayOf(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return WEEKDAYS[new Date(y, m - 1, d).getDay()];
}

/** Max drawdown (in cents) of a cumulative P&L series. */
export function maxDrawdown(points: number[]): number {
  let peak = -Infinity;
  let dd = 0;
  for (const p of points) {
    peak = Math.max(peak, p);
    dd = Math.max(dd, peak - p);
  }
  return dd;
}

/** Profit factor = gross profit / gross loss (null if no losses). */
export function profitFactor(trades: TradeLite[]): number | null {
  let gp = 0;
  let gl = 0;
  for (const t of trades) {
    if (t.pnl_cents > 0) gp += t.pnl_cents;
    else gl -= t.pnl_cents;
  }
  return gl > 0 ? gp / gl : null;
}
