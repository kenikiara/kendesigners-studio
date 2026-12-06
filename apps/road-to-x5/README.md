# Road to X5 (Android app)

Personal goal tracker: $100K cash in hand → BMW X5. Expo SDK 58 + React Native, data stored on the phone (SQLite), no server, no Play Store.

Specs and wireframes: [`docs/x5-goal-tracker`](../../docs/x5-goal-tracker/README.md).

## What's in v0.1
- **Today**: Net Cash meter (USD + KES), on-paper balance, daily pace, next milestone, morning/evening live selfies, water counter, workout, trading check-in, mind/spirit, daily score, Success Day checklist, streak.
- **Trading**: challenge / funded / personal accounts, daily balance → P&L, 10% target bar, daily & max drawdown warnings, pass → funded in one tap, personal withdrawals. Trade journal with before/after charts, setup, R, feelings, plan-followed, lesson, "end of the move?", what's next. Edit a trade later to add a new after chart.
- **Money**: ledger (income / expense / reinvest / adjust), payouts with certificate (image or PDF), payout reports (7/30/60/90 days), certificate wall, suggested payout split. Challenge fees and personal deposits automatically count as reinvestment.
- **Progress**: milestones timeline ($1K → $10K → $20K → $50K → $100K) with a confetti celebration screen when one is crossed, calendar heat-map, smile timeline, win rate on workout vs non-workout days.
- **Insights** (Trading → 📊): cumulative P&L chart, account balance curve, profit factor, max drawdown, results by setup, plan followed vs broken, feeling, weekday and instrument.
- **Settings**: goal, dates, KES rate, water target, milestones, payout split, daily reminders, fingerprint/PIN app lock, full backup (records + all photos in one .zip) and restore. Today nudges you when the last backup is over a week old.

**The rule:** a day is a Success Day only when the morning selfie, trading check-in, water target, workout (or rest day) and evening selfie are all done. Selfies use the live front camera only; there is no gallery option.

**Net Cash** = income − expenses − reinvestment ± adjustments. Money still inside a trading account is shown as "on paper" and never counted.

## Get the APK on your phone
**Option A: GitHub Actions (no setup).** Every push touching `apps/road-to-x5` runs the *Build Road to X5 APK* workflow. Open the run → *Artifacts* → download `road-to-x5-apk`, unzip, send the `.apk` to your phone, open it and allow "Install unknown apps". You can also start it manually from the Actions tab (*Run workflow*).

**Option B: EAS (Expo cloud).**
```bash
cd apps/road-to-x5
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview   # gives a download link + QR code
```

**From your website:** after this is merged to `main`, every build also uploads the APK to the GitHub release `road-to-x5-latest`, and the unlisted page **kendesigners.com/apps/road-to-x5/** (kept out of Google and the sitemap) links straight to it. Open that page on your phone and tap *Download APK*. Deploy the site as usual (`npm run deploy`).

Updating: install the new APK over the old one. Your data stays. The CI build is signed with Expo's default debug key, which is fine for your own phone. Before sharing with other people, create your own keystore (see EAS credentials) and keep it backed up.

## Develop
```bash
cd apps/road-to-x5
npm install
npx expo run:android      # needs Android Studio / SDK; builds a dev client on a phone or emulator
npm run typecheck
npm test                  # money, score and streak logic
```
Expo Go will not work fully because the app uses native modules (camera, SQLite, notifications); use a development build.

## Not yet (next)
Smile time-lapse video export, voice notes on trades, smart water reminders that stop once the target is met, optional cloud sync.
