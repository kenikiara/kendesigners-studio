// Daily score and Success Day rules. Pure functions.

export interface DayFacts {
  morningSelfie: boolean;
  eveningSelfie: boolean;
  waterMl: number;
  waterTargetMl: number;
  workoutLogged: boolean; // any workout entry, including an explicit rest day
  tradingCheckedIn: boolean; // balances updated or "no trading today"
  tradesTotal: number;
  tradesFollowedPlan: number;
  mind: boolean;
  spirit: boolean;
}

export interface Requirement {
  key: string;
  label: string;
  done: boolean;
}

export function requirements(f: DayFacts): Requirement[] {
  return [
    { key: 'morning', label: 'Morning lock-in selfie', done: f.morningSelfie },
    { key: 'trading', label: 'Trading check-in', done: f.tradingCheckedIn },
    { key: 'water', label: 'Water target', done: f.waterMl >= f.waterTargetMl },
    { key: 'workout', label: 'Workout (or rest day)', done: f.workoutLogged },
    { key: 'evening', label: 'Evening smile selfie', done: f.eveningSelfie },
  ];
}

/** Success Day = every required item done, which always includes the smile selfies. */
export function isSuccess(f: DayFacts): boolean {
  return requirements(f).every((r) => r.done);
}

/** 0..100: required items 70, discipline 20, bonus 10. */
export function dailyScore(f: DayFacts): number {
  const req = requirements(f);
  const reqPts = (req.filter((r) => r.done).length / req.length) * 70;
  const discipline = f.tradesTotal === 0 ? 20 : (f.tradesFollowedPlan / f.tradesTotal) * 20;
  const bonus = (f.mind ? 5 : 0) + (f.spirit ? 5 : 0);
  return Math.round(reqPts + discipline + bonus);
}

/** Consecutive success days ending today (or yesterday if today is not done yet). */
export function streak(successByDate: Map<string, boolean>, today: string, prev: (d: string) => string): number {
  let d = successByDate.get(today) ? today : prev(today);
  let n = 0;
  while (successByDate.get(d)) {
    n++;
    d = prev(d);
  }
  return n;
}
