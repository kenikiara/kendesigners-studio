# X5 Goal Tracker — Mind Map, Flows & Wireframes

> Mermaid diagrams render on GitHub.

## 1. Mind map

```mermaid
mindmap
  root((Road to X5<br/>$100K cash in 90 days))
    Money
      Net Cash meter
      On-paper balance
      Ledger
        Income
        Expenses / bills
        Reinvestment
      Milestones
        $1K
        $10K
        $20K
        $50K
        $100K
    Trading
      Accounts
        1-phase Challenge 10%
        Funded
        Personal / Live
      Daily P&L
      Journal
        Before / after chart
        Setup
        Thoughts & feelings
        Lesson
        Where are we now
      Payouts
        Certificates
        Income reports
    Body · Mind · Spirit
      Workout gym / home
      Water bottle + reminders
      Reading / learning
      Prayer / gratitude
    Discipline
      Smile selfie live camera
      Daily score
      Streak & calendar
    Safety
      Offline on phone
      PIN / fingerprint
      Backup zip
    Future
      Web dashboard
      MT5 / broker sync
      Business income
      Other users
```

## 2. Daily flow

```mermaid
flowchart TD
  A[07:00 Reminder] --> B[Morning selfie - lock in]
  B --> C[Today screen checklist]
  C --> D{Trading today?}
  D -- yes --> E[Take trade -> Before screenshot]
  E --> F[Close / review -> After screenshot + journal]
  F --> G[Update account balances -> P&L green/red]
  D -- no --> H[Mark no trading]
  C --> I[Water taps through the day]
  C --> J[Workout log]
  G --> K[21:00 Evening review]
  H --> K
  I --> K
  J --> K
  K --> L[Evening smile selfie]
  L --> M{All required done?}
  M -- yes --> N[Success Day + streak +1]
  M -- no --> O[Day missed - note why]
```

## 3. Money flow

```mermaid
flowchart LR
  CH[Challenge fee] -->|reinvest -| NC
  CH --> P{Pass 10%?}
  P -- yes --> FU[Funded account]
  P -- no --> CH
  FU --> PO[Payout + certificate]
  PO -->|income +| NC[(NET CASH)]
  NC -->|expenses -| EX[Bills / life]
  NC -->|reinvest -| PE[Personal account]
  PE -->|withdrawal +| NC
  NC --> MS{Milestone crossed?}
  MS -- yes --> CE[🎉 Celebrate]
  NC --> X5[🚙 $100,000 → BMW X5]
```

## 4. Navigation

```mermaid
flowchart TB
  Lock[PIN / Fingerprint] --> Tabs
  subgraph Tabs[Bottom tabs]
    T1[Today]
    T2[Trading]
    T3[Money]
    T4[Progress]
    T5[Settings]
  end
  T1 --> Selfie & QuickAdd[Quick add +]
  T2 --> AccountDetail --> TradeNew & TradeDetail
  T3 --> Ledger & Payouts --> Certificates
  T4 --> Milestones & SmileTimeline & Stats
  T5 --> Habits & Reminders & Backup
```

## 5. Wireframes (low-fi)

### Today (home)
```
┌─────────────────────────────┐
│ Sat 6 Dec · Day 12 of 90  🔥8│
│ ┌─────────────────────────┐ │
│ │   ◯  NET CASH            │ │
│ │  ◜   $8,420 / $100,000  ◝│ │
│ │   8.4%  · KES 1.09M      │ │
│ │ On paper: +$3,100 (grey) │ │
│ │ Need $1,170/day · 78 left│ │
│ └─────────────────────────┘ │
│ Next milestone $10K ▓▓▓▓▓░ 84%│
│                             │
│ TODAY  Score 65/100         │
│ [✓] Morning selfie 😀       │
│ [ ] Trading check-in   →    │
│ [◐] Water  ▢▢▣ 1/1.5L  [+]  │
│ [✓] Workout – gym 45m       │
│ [ ] Evening selfie     📷   │
│                             │
│ ACCOUNTS TODAY              │
│ FTMO 100K chal  +$620 ▲ 6.2%│
│ Funded 50K      −$140 ▼     │
│                             │
│            ( + )            │
├─────────────────────────────┤
│ Today Trading Money Prog ⚙  │
└─────────────────────────────┘
```

### Trading → Account detail
```
┌─────────────────────────────┐
│ ← 1-Phase Challenge 100K    │
│ Target 10%  ▓▓▓▓▓▓░░░░ 62%  │
│ Daily DD  1.2% / 3%  ok     │
│ Max DD    2.0% / 6%  ok     │
│ [ Update balance: ______ ]  │
│ Equity curve  ╱╲_╱‾‾╱       │
│ TRADES                      │
│ ▲ XAUUSD  +2.1R  OB retest  │
│ ▼ US30    −1R    Breakout   │
│ [+ New trade]  [Mark passed]│
└─────────────────────────────┘
```

### New trade (journal)
```
┌─────────────────────────────┐
│ ← New trade                 │
│ Account [Challenge 100K ▾]  │
│ XAUUSD   ( Long | Short )   │
│ ┌──────────┐ ┌──────────┐   │
│ │ BEFORE 📷│ │ AFTER  📷│   │
│ └──────────┘ └──────────┘   │
│ Setup [Order-block retest▾] │
│ Entry __ SL __ TP __ Risk 1%│
│ Result  (Win|Loss|BE|Open)  │
│ P&L $____   R ____          │
│ Why I took it: ____________ │
│ Feeling  😰 😐 🙂 😎        │
│ Lesson: ___________________ │
│ End of move? (Yes|No|Unsure)│
│ Expecting next: ___________ │
│ Followed my plan? [Yes][No] │
│ [ Save ]                    │
└─────────────────────────────┘
```

### Money
```
┌─────────────────────────────┐
│ Money · December            │
│ In  $5,200  Out $1,300      │
│ Reinvested $600             │
│ [Payouts] [Ledger] [Certs]  │
│ 05 Dec  Payout FundedNext +3k│
│ 05 Dec  Rent            −400│
│ 03 Dec  Challenge fee   −540│
│ [+ Income] [+ Expense]      │
└─────────────────────────────┘
```

### Progress
```
┌─────────────────────────────┐
│ $0 ●──$1K ●──$10K ○──$20K ○ │
│      ──$50K ○──$100K 🚙     │
│ Calendar  ■■■□■■■■□■■■      │
│ Smile timeline  [😀][😀][🙂]│
│ Win rate 58% · avg 1.6R     │
│ Workout days → win rate 64% │
└─────────────────────────────┘
```

### Milestone celebration
```
┌─────────────────────────────┐
│        🎉  🎉  🎉            │
│     $10,000 REACHED         │
│    Day 23 · 10% of the X5   │
│   [ Take a celebration 📷 ] │
│   [ Write how it feels ]    │
└─────────────────────────────┘
```
