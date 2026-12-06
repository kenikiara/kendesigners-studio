import type { SQLiteDatabase } from 'expo-sqlite';
import { DEFAULT_MILESTONES, type AccountType, type LedgerType } from './money';
import { addDays, ymd } from './dates';

export const DB_NAME = 'road-to-x5.db';

const SCHEMA_V1 = `
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS account (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,             -- challenge | funded | personal
  name TEXT NOT NULL,
  firm TEXT NOT NULL DEFAULT '',
  size_cents INTEGER NOT NULL DEFAULT 0,
  fee_cents INTEGER NOT NULL DEFAULT 0,
  target_pct REAL NOT NULL DEFAULT 10,
  daily_dd_pct REAL NOT NULL DEFAULT 3,
  max_dd_pct REAL NOT NULL DEFAULT 6,
  split_pct REAL NOT NULL DEFAULT 80,
  start_cents INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'active', -- active | passed | failed | closed
  parent_id INTEGER,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS balance (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER NOT NULL REFERENCES account(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  balance_cents INTEGER NOT NULL,
  UNIQUE(account_id, date)
);
CREATE TABLE IF NOT EXISTS trade (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER REFERENCES account(id) ON DELETE SET NULL,
  date TEXT NOT NULL,
  symbol TEXT NOT NULL,
  side TEXT NOT NULL,             -- long | short
  setup TEXT NOT NULL DEFAULT '',
  entry TEXT NOT NULL DEFAULT '', sl TEXT NOT NULL DEFAULT '', tp TEXT NOT NULL DEFAULT '',
  risk_pct TEXT NOT NULL DEFAULT '',
  outcome TEXT NOT NULL DEFAULT 'open', -- win | loss | be | open
  pnl_cents INTEGER NOT NULL DEFAULT 0,
  r_mult TEXT NOT NULL DEFAULT '',
  followed_plan INTEGER NOT NULL DEFAULT 1,
  feeling INTEGER NOT NULL DEFAULT 3,   -- 1..5
  why TEXT NOT NULL DEFAULT '',
  lesson TEXT NOT NULL DEFAULT '',
  end_of_move TEXT NOT NULL DEFAULT 'unsure', -- yes | no | unsure
  expectation TEXT NOT NULL DEFAULT '',
  before_uri TEXT, after_uri TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS ledger (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  type TEXT NOT NULL,             -- income | expense | reinvest | adjust
  category TEXT NOT NULL DEFAULT '',
  amount_cents INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  payout_id INTEGER
);
CREATE TABLE IF NOT EXISTS payout (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER REFERENCES account(id) ON DELETE SET NULL,
  date TEXT NOT NULL,
  amount_cents INTEGER NOT NULL,
  method TEXT NOT NULL DEFAULT '',
  cert_uri TEXT,
  note TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS habit_log (
  date TEXT NOT NULL,
  habit TEXT NOT NULL,            -- water | workout | mind | spirit | notrade
  value INTEGER NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (date, habit)
);
CREATE TABLE IF NOT EXISTS selfie (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  slot TEXT NOT NULL,             -- morning | evening | milestone
  uri TEXT NOT NULL,
  mood INTEGER NOT NULL DEFAULT 3,
  taken_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS selfie_day_slot ON selfie(date, slot) WHERE slot != 'milestone';
CREATE TABLE IF NOT EXISTS milestone (
  amount_cents INTEGER PRIMARY KEY NOT NULL,
  reached_at TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS trade_date ON trade(date);
CREATE INDEX IF NOT EXISTS ledger_date ON ledger(date);
`;

export async function migrate(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version < 1) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(SCHEMA_V1);
      const today = ymd();
      const defaults: Record<string, string> = {
        goal_title: 'BMW X5',
        goal_cents: String(100_000 * 100),
        start_date: today,
        deadline: addDays(today, 90),
        kes_rate: '129',
        water_target_ml: '1500',
        bottle_ml: '500',
        milestones: DEFAULT_MILESTONES.join(','),
        split_income_pct: '50',
        split_bills_pct: '30',
        split_reinvest_pct: '20',
      };
      for (const [k, v] of Object.entries(defaults)) {
        await db.runAsync('INSERT OR IGNORE INTO settings(key, value) VALUES (?, ?)', k, v);
      }
    });
    await db.execAsync('PRAGMA user_version = 1');
  }
}

// ---------- settings ----------
export type Settings = Record<string, string>;

export async function getSettings(db: SQLiteDatabase): Promise<Settings> {
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings');
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export async function setSetting(db: SQLiteDatabase, key: string, value: string): Promise<void> {
  await db.runAsync('INSERT INTO settings(key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value);
}

// ---------- row types ----------
export interface Account {
  id: number;
  type: AccountType;
  name: string;
  firm: string;
  size_cents: number;
  fee_cents: number;
  target_pct: number;
  daily_dd_pct: number;
  max_dd_pct: number;
  split_pct: number;
  start_cents: number;
  status: string;
  parent_id: number | null;
  created_at: string;
}

export interface AccountWithBalances extends Account {
  latest_cents: number | null;
  latest_date: string | null;
  prev_cents: number | null; // balance before the latest entry (or start)
}

export interface Trade {
  id: number;
  account_id: number | null;
  date: string;
  symbol: string;
  side: 'long' | 'short';
  setup: string;
  entry: string;
  sl: string;
  tp: string;
  risk_pct: string;
  outcome: 'win' | 'loss' | 'be' | 'open';
  pnl_cents: number;
  r_mult: string;
  followed_plan: number;
  feeling: number;
  why: string;
  lesson: string;
  end_of_move: 'yes' | 'no' | 'unsure';
  expectation: string;
  before_uri: string | null;
  after_uri: string | null;
  created_at: string;
}

export interface LedgerEntry {
  id: number;
  date: string;
  type: LedgerType;
  category: string;
  amount_cents: number;
  note: string;
  payout_id: number | null;
}

export interface Payout {
  id: number;
  account_id: number | null;
  date: string;
  amount_cents: number;
  method: string;
  cert_uri: string | null;
  note: string;
  account_name?: string | null;
}

export interface Selfie {
  id: number;
  date: string;
  slot: 'morning' | 'evening' | 'milestone';
  uri: string;
  mood: number;
  taken_at: string;
}

// ---------- queries ----------
export async function listAccounts(db: SQLiteDatabase, onlyActive = false): Promise<AccountWithBalances[]> {
  return db.getAllAsync<AccountWithBalances>(
    `SELECT a.*,
       (SELECT balance_cents FROM balance b WHERE b.account_id = a.id ORDER BY date DESC LIMIT 1) AS latest_cents,
       (SELECT date FROM balance b WHERE b.account_id = a.id ORDER BY date DESC LIMIT 1) AS latest_date,
       COALESCE((SELECT balance_cents FROM balance b WHERE b.account_id = a.id ORDER BY date DESC LIMIT 1 OFFSET 1), a.start_cents) AS prev_cents
     FROM account a ${onlyActive ? "WHERE a.status = 'active'" : ''}
     ORDER BY CASE a.status WHEN 'active' THEN 0 ELSE 1 END, a.id DESC`,
  );
}

export async function getAccount(db: SQLiteDatabase, id: number): Promise<AccountWithBalances | null> {
  const all = await listAccounts(db);
  return all.find((a) => a.id === id) ?? null;
}

export async function addLedger(
  db: SQLiteDatabase,
  e: { date: string; type: LedgerType; category: string; amount_cents: number; note?: string; payout_id?: number | null },
): Promise<number> {
  const r = await db.runAsync(
    'INSERT INTO ledger(date, type, category, amount_cents, note, payout_id) VALUES (?, ?, ?, ?, ?, ?)',
    e.date, e.type, e.category, e.amount_cents, e.note ?? '', e.payout_id ?? null,
  );
  return r.lastInsertRowId;
}

export async function getHabit(db: SQLiteDatabase, date: string, habit: string): Promise<number> {
  const r = await db.getFirstAsync<{ value: number }>('SELECT value FROM habit_log WHERE date = ? AND habit = ?', date, habit);
  return r?.value ?? 0;
}

export async function hasHabit(db: SQLiteDatabase, date: string, habit: string): Promise<boolean> {
  const r = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM habit_log WHERE date = ? AND habit = ?', date, habit);
  return (r?.n ?? 0) > 0;
}

export async function setHabit(db: SQLiteDatabase, date: string, habit: string, value: number, note = ''): Promise<void> {
  await db.runAsync(
    'INSERT INTO habit_log(date, habit, value, note) VALUES (?, ?, ?, ?) ON CONFLICT(date, habit) DO UPDATE SET value = excluded.value, note = excluded.note',
    date, habit, value, note,
  );
}

export async function clearHabit(db: SQLiteDatabase, date: string, habit: string): Promise<void> {
  await db.runAsync('DELETE FROM habit_log WHERE date = ? AND habit = ?', date, habit);
}
