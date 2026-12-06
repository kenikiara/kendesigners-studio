import type { SQLiteDatabase } from 'expo-sqlite';
import { getSettings, listAccounts, type AccountWithBalances, type Settings } from './db';
import { addDays, daysBetween, ymd } from './dates';
import { dailyPaceNeeded, netCash, onPaper, type LedgerRow } from './money';
import { dailyScore, isSuccess, streak, type DayFacts } from './score';

export interface GoalSummary {
  settings: Settings;
  goalCents: number;
  netCents: number;
  onPaperCents: number;
  kesRate: number;
  daysLeft: number;
  dayNumber: number;
  totalDays: number;
  paceCents: number;
  milestones: number[]; // cents
  reached: { amount_cents: number; reached_at: string }[];
  accounts: AccountWithBalances[];
}

export async function loadGoal(db: SQLiteDatabase): Promise<GoalSummary> {
  const settings = await getSettings(db);
  const ledger = await db.getAllAsync<LedgerRow>('SELECT type, amount_cents FROM ledger');
  const accounts = await listAccounts(db);
  const reached = await db.getAllAsync<{ amount_cents: number; reached_at: string }>('SELECT amount_cents, reached_at FROM milestone ORDER BY amount_cents');
  const goalCents = Number(settings.goal_cents);
  const net = netCash(ledger);
  const today = ymd();
  const daysLeft = Math.max(0, daysBetween(today, settings.deadline));
  const totalDays = Math.max(1, daysBetween(settings.start_date, settings.deadline));
  return {
    settings,
    goalCents,
    netCents: net,
    onPaperCents: onPaper(accounts),
    kesRate: Number(settings.kes_rate) || 129,
    daysLeft,
    dayNumber: Math.min(totalDays, daysBetween(settings.start_date, today) + 1),
    totalDays,
    paceCents: dailyPaceNeeded(net, goalCents, daysLeft),
    milestones: settings.milestones.split(',').map((x) => Number(x) * 100).filter((x) => x > 0),
    reached,
    accounts,
  };
}

/** Facts for every date in [from, to], computed with a handful of grouped queries. */
export async function loadDayFacts(db: SQLiteDatabase, from: string, to: string): Promise<Map<string, DayFacts>> {
  const settings = await getSettings(db);
  const waterTarget = Number(settings.water_target_ml) || 1500;
  const selfies = await db.getAllAsync<{ date: string; slot: string }>('SELECT date, slot FROM selfie WHERE date BETWEEN ? AND ?', from, to);
  const habits = await db.getAllAsync<{ date: string; habit: string; value: number }>('SELECT date, habit, value FROM habit_log WHERE date BETWEEN ? AND ?', from, to);
  const balances = await db.getAllAsync<{ date: string }>('SELECT DISTINCT date FROM balance WHERE date BETWEEN ? AND ?', from, to);
  const trades = await db.getAllAsync<{ date: string; n: number; ok: number }>(
    'SELECT date, COUNT(*) AS n, SUM(followed_plan) AS ok FROM trade WHERE date BETWEEN ? AND ? GROUP BY date', from, to,
  );

  const map = new Map<string, DayFacts>();
  for (let d = from; d <= to; d = addDays(d, 1)) {
    map.set(d, {
      morningSelfie: false, eveningSelfie: false, waterMl: 0, waterTargetMl: waterTarget, workoutLogged: false,
      tradingCheckedIn: false, tradesTotal: 0, tradesFollowedPlan: 0, mind: false, spirit: false,
    });
  }
  for (const s of selfies) {
    const f = map.get(s.date);
    if (!f) continue;
    if (s.slot === 'morning') f.morningSelfie = true;
    if (s.slot === 'evening') f.eveningSelfie = true;
  }
  for (const h of habits) {
    const f = map.get(h.date);
    if (!f) continue;
    if (h.habit === 'water') f.waterMl = h.value;
    if (h.habit === 'workout') f.workoutLogged = true;
    if (h.habit === 'notrade') f.tradingCheckedIn = true;
    if (h.habit === 'mind') f.mind = h.value > 0;
    if (h.habit === 'spirit') f.spirit = h.value > 0;
  }
  for (const b of balances) {
    const f = map.get(b.date);
    if (f) f.tradingCheckedIn = true;
  }
  for (const t of trades) {
    const f = map.get(t.date);
    if (!f) continue;
    f.tradesTotal = t.n;
    f.tradesFollowedPlan = t.ok ?? 0;
    f.tradingCheckedIn = true;
  }
  return map;
}

export interface DayStats {
  facts: DayFacts;
  score: number;
  success: boolean;
}

export async function loadStreak(db: SQLiteDatabase, startDate: string): Promise<{ streak: number; days: Map<string, DayStats>; successDays: number }> {
  const today = ymd();
  const from = startDate < today ? startDate : today;
  const facts = await loadDayFacts(db, from, today);
  const days = new Map<string, DayStats>();
  const success = new Map<string, boolean>();
  let successDays = 0;
  for (const [d, f] of facts) {
    const ok = isSuccess(f);
    if (ok) successDays++;
    success.set(d, ok);
    days.set(d, { facts: f, score: dailyScore(f), success: ok });
  }
  return { streak: streak(success, today, (d) => addDays(d, -1)), days, successDays };
}
