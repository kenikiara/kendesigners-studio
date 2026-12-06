# X5 Goal Tracker — Implementation Plan & MVP

## 1. MVP definition (build in ~2 weeks, use for 90 days)

The MVP is the smallest app you'll open **every day**:

| In MVP (v0.1) | Next (v0.2–0.3) |
|---------------|-----------------|
| Goal + Net Cash meter + milestones w/ celebration | Insights & correlations |
| Accounts (Challenge / Funded / Personal) + daily balance → P&L | Setup playbook stats |
| Trade journal with before/after screenshots | Voice notes, trade timeline updates |
| Payouts + certificate upload | Income reports by firm/period |
| Money ledger (income / expense / reinvest) | Budget split on payout |
| Habits: water, workout, selfie (live camera) | Mind/spirit, custom habits |
| Local reminders | Smile time-lapse export |
| Backup/restore zip, PIN lock | Web dashboard / sync |

## 2. Project structure

```
road-to-x5/                      # separate repo, e.g. kenikiara/road-to-x5
├── app/                         # Expo Router screens
│   ├── _layout.tsx              # theme, lock screen gate, notifications setup
│   ├── (tabs)/
│   │   ├── index.tsx            # Today (home)
│   │   ├── trading.tsx          # accounts + journal list
│   │   ├── money.tsx            # ledger + payouts + certificates
│   │   ├── progress.tsx         # goal, milestones, smile timeline, stats
│   │   └── settings.tsx
│   ├── account/[id].tsx
│   ├── trade/new.tsx  trade/[id].tsx
│   ├── payout/new.tsx
│   ├── selfie.tsx               # live camera only
│   └── celebrate/[milestone].tsx
├── src/
│   ├── db/schema.ts  db/client.ts  db/migrations/
│   ├── features/{goal,accounts,trades,money,habits,selfie}/  # queries + hooks + components
│   ├── lib/{money.ts,score.ts,notifications.ts,backup.ts,files.ts}
│   └── ui/                      # Button, Card, ProgressRing, Stat...
├── assets/lottie/confetti.json
└── app.json / eas.json
```

## 3. Data model (SQLite via Drizzle)

```mermaid
erDiagram
  GOAL ||--o{ MILESTONE : has
  ACCOUNT ||--o{ BALANCE_SNAPSHOT : "daily"
  ACCOUNT ||--o{ TRADE : has
  ACCOUNT ||--o{ PAYOUT : pays
  PAYOUT ||--o| LEDGER_ENTRY : creates
  PAYOUT ||--o{ ATTACHMENT : certificate
  TRADE ||--o{ ATTACHMENT : "before/after"
  TRADE }o--|| SETUP : uses
  DAY ||--o{ HABIT_LOG : contains
  DAY ||--o{ SELFIE : contains
  HABIT ||--o{ HABIT_LOG : logged
```

Key tables (money stored as **integer cents** in USD; KES shown via rate):

- `goal(id, title, target_cents, deadline, kes_rate)`
- `milestone(id, amount_cents, reached_at, note, photo_path)`
- `account(id, type[challenge|funded|personal], firm, size_cents, fee_cents, target_pct, max_daily_dd_pct, max_dd_pct, split_pct, start_balance_cents, status, parent_account_id, created_at)`
- `balance_snapshot(id, account_id, date, balance_cents, equity_cents)` → P&L = diff from previous
- `setup(id, name, description)`
- `trade(id, account_id, setup_id, symbol, side, opened_at, closed_at, entry, sl, tp, size, risk_pct, pnl_cents, r_multiple, outcome, followed_plan, why, feelings, lesson, where_now, expectation, emotion_before, emotion_after)`
- `attachment(id, owner_type, owner_id, kind[before|after|certificate|photo], path, created_at)`
- `payout(id, account_id, amount_cents, requested_at, received_at, method, status)`
- `ledger_entry(id, date, type[income|expense|reinvest|adjust], category, amount_cents, note, payout_id)`
- `habit(id, name, kind, target, required, reminder_times)`
- `habit_log(id, habit_id, date, value, note)`
- `selfie(id, date, slot[morning|evening], path, mood, taken_at)`
- `day(date PK, score, success)` (cached, recomputed on change)

### Core formulas
```ts
netCash = sum(income) - sum(expense) - sum(reinvest) + sum(adjust)
onPaper = sum(latest balance - start balance of active funded/personal accounts, if > 0)
progress = netCash / target
dailyPaceNeeded = (target - netCash) / daysLeft
challengeProgress = (balance - start) / (start * targetPct)
success(day) = requiredHabitsDone && selfieTaken(day)
```

## 4. Build phases

| Phase | Days | Deliverable |
|-------|------|-------------|
| 0. Setup | 1 | `npx create-expo-app road-to-x5 -t tabs`, TS, Drizzle + expo-sqlite, theme, lock screen |
| 1. Money core | 2 | Goal, ledger, Net Cash meter, milestones + celebration |
| 2. Accounts | 2 | Account CRUD, daily balance, P&L colours, challenge progress & drawdown warnings, pass→funded |
| 3. Journal | 3 | Trade form, before/after images, list/filter, detail view |
| 4. Payouts | 1 | Payout flow → ledger, certificate gallery |
| 5. Habits & selfie | 2 | Water counter, workout log, live selfie camera, Today checklist, score, streak |
| 6. Reminders & backup | 1 | Local notifications, zip export/import |
| 7. Ship | 1 | EAS build APK, upload to website, QR page, OTA updates channel |

## 5. Install without Google Play

1. `eas build -p android --profile preview` (profile with `"buildType": "apk"`).
2. Upload the APK to the website: `public/apps/x5/road-to-x5.apk` + a page `/apps/x5` with a QR code and "Download" button (can be password-protected or unlisted).
3. On the phone: open link → download → allow "Install unknown apps" for the browser → install.
4. Updates: `eas update --branch production` pushes JS/UI changes over-the-air; only native changes need a new APK.
5. Sign with your own keystore and **back it up** — losing it means you can't update in place.

## 6. Testing
- Unit tests (Jest) for `money.ts`, `score.ts`, challenge drawdown logic.
- Manual daily-use checklist on a real phone during week 1 (dogfooding *is* the test).

## 7. Risks
| Risk | Mitigation |
|------|-----------|
| Phone lost → data lost | Weekly backup reminder, export to Drive |
| Journaling feels slow → skipped | Quick trade mode (screenshot + result + 1 line), finish details later |
| Counting "on paper" as real money | Strict Net Cash definition; on-paper shown separately |
| Storage bloat from screenshots | Compress to 1280px JPEG 70% |
