# X5 Goal Tracker — Product Specification

> Working name: **"Road to X5"**. Personal, phone-first app that tracks every habit, trade and shilling between today and a cash-in-hand **$100,000 (≈ KES 10,000,000)** for a BMW X5, within **90 days**.

---

## 1. The one rule of the app

> **A day counts as a "Success Day" only when the day's required check-ins are done — and the last one is a live smiling selfie taken from the in-app camera.**

Everything else in the app supports that rule and the money goal.

---

## 2. Goals

| # | Goal | How the app measures it |
|---|------|-------------------------|
| G1 | Reach **$100,000 net cash** (redeemable today) | Net Worth Meter = cash withdrawn − expenses + cash held. Account balances that are *not* withdrawable are shown separately, never counted. |
| G2 | Trade with discipline | Every trade journaled with before/after charts, setup, emotions, lessons. |
| G3 | Daily body / mind / spirit growth | Workout, water, mind & spirit check-ins. |
| G4 | Show up every day, smiling | Daily selfie streak (morning "lock in" + evening "end of day"). |

Secondary (later): software-engineering business income as a second income stream.

---

## 3. Users

v1: **one user — you.** No login, no server, no ads. Data lives on the phone.

---

## 4. Functional requirements

### 4.1 Goal & Net Cash meter (Home)
- Goal amount ($100,000), currency display USD + KES (manual exchange rate, editable; default 130).
- Deadline date and days remaining.
- **Net Cash** = Σ payouts received + Σ other income − Σ expenses − Σ reinvestments (money sent back into challenge fees or personal accounts) + manual cash adjustments.
- **"On paper" balance** (funded/personal account equity not yet withdrawn) shown as a secondary, greyed number — motivating but not counted.
- Required daily pace: `(goal − net cash) / days left`.

### 4.2 Milestones & celebrations
- Milestones: **$1,000 → $10,000 → $20,000 → $50,000 → $100,000** (editable).
- When Net Cash crosses a milestone: full-screen celebration (confetti + haptics + sound), milestone badge with date reached, optional photo/note "how I felt".
- Milestone timeline screen.

### 4.3 Trading accounts
Three account types:

| Type | Purpose | Key fields |
|------|---------|-----------|
| **Challenge (1-phase eval)** | Pass 10% target to get funded | Firm, account size, fee paid, profit target (10%), max daily loss, max total drawdown, start balance, status (Active / Passed / Failed) |
| **Funded** | Earn payouts | Firm, size, profit split %, payout cycle, status |
| **Personal / Live** | Reinvested own capital | Broker, starting capital, deposits/withdrawals |

- Daily balance entry per active account → app computes **daily P&L**, **% to target**, **drawdown used**, colour (green / red / flat).
- Challenge progress bar: `(balance − start) / (start × 10%)`. Warning when within 1% of daily or max drawdown limit.
- "Passed" challenge can be converted into a Funded account in one tap (keeps history).
- Account lifecycle history: fees paid vs payouts earned → **ROI per prop firm**.

### 4.4 Trade journal
Each trade entry:
- Account, instrument, direction (long/short), date/time, session.
- **Before screenshot** (chart at entry) and **after screenshot** (chart at exit / now) — camera or gallery.
- Setup used (pick from your own *Setup Playbook* list, e.g. "London breakout", "Order-block retest").
- Entry, SL, TP, size, risk %, R:R planned.
- Result: P&L $, R multiple, Win / Loss / BE / Still open.
- Thought process (why I took it), feelings before/during/after (emoji scale + text), what I learned.
- **"Where are we now?"** — was the exit the end of the move? Distance to final TP, what I expect next. Trade can be revisited and updated with a new "after" screenshot (timeline of the trade).
- Rule check: "Did I follow my plan?" Yes/No → feeds Discipline Score.
- Voice-note option for thoughts (faster than typing).

### 4.5 Payouts & certificates
- Log payout: account, amount, date, method (bank/M-Pesa/crypto), status (Requested → Received).
- Attach **payout certificate** (image/PDF).
- Certificate wall (gallery) + income reports: total by week / month / 2 months / 3 months, by firm.
- Receiving a payout auto-creates an income entry in the money ledger.

### 4.6 Money ledger (expense tracker)
- Entry types: Income (payout, business, other), Expense (bills, rent, food, transport, family…), Reinvestment (challenge fee, personal account deposit), Savings transfer.
- Quick-add from Home (3 taps).
- Monthly view: income vs expenses vs reinvested; "how far still" after spending.
- Budget split suggestion when a payout lands (e.g. 50% X5 fund / 30% bills / 20% reinvest — editable).

### 4.7 Daily habits
| Habit | Input | Target |
|-------|-------|--------|
| Workout | Gym / home / walk / rest; minutes; optional photo | ≥ 1 session (5×/week) |
| Water | Tap +1 bottle (or +250 ml) | ≥ 1 full bottle (set size, e.g. 1.5 L) |
| Mind | Reading / learning minutes, chart study | optional |
| Spirit | Prayer / meditation / gratitude (3 things) | optional |
| Smile selfie | Live in-app camera only (morning & evening) | required |
| Trading check-in | Balances updated or "no trading today" | required on trading days |

- Customisable habit list; each habit marked *required* or *bonus*.

### 4.8 Selfie rule
- Selfie must be taken through the in-app camera (gallery disabled for this habit). Timestamp + day stored with the photo.
- Morning "Lock-in" selfie and Evening "End of day" selfie; optional mood score (1–5) with each.
- **Smile Timeline**: scroll/flip through every day — a time-lapse of your 90 days. Exportable as a video/GIF later.

### 4.9 Reminders (local notifications)
- Water: every 2 h from 08:00–20:00 until target met (stops once done).
- Morning selfie 07:00, Evening review 21:00, Workout reminder (custom), Journal reminder 30 min after market close of your session.
- All times editable; works offline.

### 4.10 Daily Score & streaks
- Daily Score (0–100): required habits (60) + discipline (trades followed plan, 20) + bonus habits (20).
- Success Day = all required habits done + selfie. Streak counter, calendar heat-map.

### 4.11 Insights
- Equity curve per account, win rate, avg R, best setup, P&L by weekday/session, emotion vs result.
- Correlations: "On days you worked out, your win rate was X%".

### 4.12 Data safety
- All data stored on device.
- **One-tap backup**: export a single `.zip` (database + photos) to phone storage / Google Drive / email yourself. Weekly backup reminder.
- Restore from backup.
- App lock with PIN / fingerprint (screenshots of accounts & money are private).

---

## 5. Non-functional requirements
- **Offline-first**: works with zero internet.
- Open-to-log in **< 2 seconds**; any daily check-in in **≤ 3 taps**.
- Dark theme default (trading-friendly), large tap targets, one-hand use.
- Photos compressed (~300–500 KB each) → 90 days ≈ 1 GB max with heavy use.
- No Google Play: installed via **APK from your website** (Android) or as a **home-screen web app** (iPhone fallback).

---

## 6. Recommended stack

### Decision: **Expo (React Native) + TypeScript, distributed as an APK from kendesigners website**

| Concern | Choice | Why |
|---------|--------|-----|
| Framework | **Expo SDK (React Native) + TypeScript** | Real native app, one codebase for Android/iOS later, you already write TS/React (Next.js site). |
| Navigation | Expo Router | File-based routing like Next.js — familiar. |
| Database | **expo-sqlite + Drizzle ORM** | Fast, relational (accounts ↔ trades ↔ payouts), easy migrations, easy to sync to a server later. |
| Photos/files | expo-file-system (app sandbox) + expo-image-manipulator (compression) | Images stay private, not in public gallery. |
| Camera | expo-camera (front cam, live only) | Enforces "selfie taken now". |
| Gallery/PDF picker | expo-image-picker, expo-document-picker | Chart screenshots, certificates. |
| Reminders | expo-notifications (local scheduled) | Reliable offline reminders — the main reason not to go PWA-only. |
| Charts | victory-native or react-native-gifted-charts | Equity curves, progress. |
| Celebration | lottie-react-native + expo-haptics | Milestone confetti. |
| State | Zustand (UI) + Drizzle queries | Simple. |
| Security | expo-local-authentication + expo-secure-store | Fingerprint / PIN lock. |
| Backup | expo-sharing + JSZip | Export/restore one file. |
| Build | **EAS Build → `.apk`** (or local `npx expo run:android --variant release`) | No Play Store needed. |
| Distribution | Host `x5.apk` on kendesigners site at `/apps/x5` with QR code; **expo-updates** for over-the-air JS updates | Install once, update silently. |

### Why not the alternatives
- **PWA only**: installable from your website and great on iPhone, but scheduled local notifications (water reminders) are unreliable and storage can be evicted. Kept as the **iPhone fallback / future web app**.
- **Flutter / Kotlin**: excellent, but a new language; Expo keeps one language across your website, app, and future web dashboard.

### If your phone is an iPhone
Sideloading iOS apps without the App Store is painful (7-day re-signing or a $99/yr developer account + TestFlight). Options: (a) TestFlight with a paid Apple dev account, or (b) the **Expo web build as a PWA** on your website (same codebase via `react-native-web`). Android = straight APK.

---

## 7. Out of scope for v1
Broker/MT5 auto-sync, cloud accounts, multiple users, social sharing, AI trade review. (All in roadmap — see `04-PRODUCT-ROADMAP.md`.)
