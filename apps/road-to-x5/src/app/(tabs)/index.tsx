import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useSQLiteContext } from 'expo-sqlite';
import { Image, Pressable, Text, View } from 'react-native';
import { clearHabit, setHabit, type Selfie } from '@/lib/db';
import { daysBetween, prettyDate, ymd } from '@/lib/dates';
import { fmtKes, fmtUsd, newlyReached, nextMilestone, progress } from '@/lib/money';
import { dailyScore, requirements } from '@/lib/score';
import { loadDayFacts, loadGoal, loadStreak } from '@/lib/summary';
import { useData } from '@/lib/useData';
import { Bar, Btn, Card, H2, Row, Screen, T } from '@/ui/kit';
import { C } from '@/ui/theme';

async function loadToday(db: ReturnType<typeof useSQLiteContext>) {
  const today = ymd();
  const goal = await loadGoal(db);

  // Celebrate any milestone crossed since the last check.
  const fresh = newlyReached(goal.netCents, goal.milestones, goal.reached.map((r) => r.amount_cents));
  for (const m of fresh) {
    await db.runAsync('INSERT OR IGNORE INTO milestone(amount_cents, reached_at) VALUES (?, ?)', m, today);
  }

  const facts = (await loadDayFacts(db, today, today)).get(today)!;
  const { streak } = await loadStreak(db, goal.settings.start_date);
  const selfies = await db.getAllAsync<Selfie>("SELECT * FROM selfie WHERE date = ? AND slot != 'milestone'", today);
  const workout = await db.getFirstAsync<{ value: number; note: string }>("SELECT value, note FROM habit_log WHERE date = ? AND habit = 'workout'", today);
  return { today, goal, facts, streak, selfies, workout, celebrate: fresh.length ? fresh[fresh.length - 1] : null };
}

export default function TodayScreen() {
  const db = useSQLiteContext();
  const { data, reload } = useData(async (d) => {
    const r = await loadToday(d);
    if (r.celebrate) setTimeout(() => router.push({ pathname: '/celebrate', params: { amount: String(r.celebrate) } }), 300);
    return r;
  });
  if (!data) return <Screen>{null}</Screen>;

  const { goal, facts, today, streak, selfies, workout } = data;
  const bottle = Number(goal.settings.bottle_ml) || 500;
  const pct = progress(goal.netCents, goal.goalCents);
  const next = nextMilestone(goal.netCents, goal.milestones);
  const prevMs = [...goal.milestones].filter((m) => m <= goal.netCents).pop() ?? 0;
  const reqs = requirements(facts);
  const score = dailyScore(facts);
  const morning = selfies.find((s) => s.slot === 'morning');
  const evening = selfies.find((s) => s.slot === 'evening');
  const lastBackup = goal.settings.last_backup;
  const backupDue = goal.dayNumber > 3 && (!lastBackup || daysBetween(lastBackup, today) >= 7);

  const addWater = async (delta: number) => {
    const v = Math.max(0, facts.waterMl + delta);
    await setHabit(db, today, 'water', v);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    reload();
  };
  const logWorkout = async (minutes: number, note: string) => {
    if (workout && workout.note === note) await clearHabit(db, today, 'workout');
    else await setHabit(db, today, 'workout', minutes, note);
    reload();
  };
  const toggleNoTrade = async () => {
    const r = await db.getFirstAsync<{ n: number }>("SELECT COUNT(*) AS n FROM habit_log WHERE date = ? AND habit = 'notrade'", today);
    if (r?.n) await clearHabit(db, today, 'notrade');
    else await setHabit(db, today, 'notrade', 1);
    reload();
  };
  const toggleBonus = async (habit: 'mind' | 'spirit', on: boolean) => {
    await setHabit(db, today, habit, on ? 0 : 1);
    reload();
  };

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <View>
          <T muted size={13}>{prettyDate(today)} · Day {goal.dayNumber} of {goal.totalDays}</T>
          <T size={24} bold>Road to {goal.settings.goal_title}</T>
        </View>
        <View style={{ alignItems: 'center' }}>
          <T size={22} bold color={C.gold}>🔥 {streak}</T>
          <T muted size={11}>streak</T>
        </View>
      </Row>

      <Pressable onPress={() => router.push('/progress')}>
        <Card style={{ borderColor: C.accent }}>
          <T muted size={12} bold>NET CASH (REDEEMABLE TODAY)</T>
          <T size={38} bold style={{ marginVertical: 4 }}>{fmtUsd(goal.netCents)}</T>
          <T muted>of {fmtUsd(goal.goalCents)} · {fmtKes(goal.netCents, goal.kesRate)}</T>
          <View style={{ marginVertical: 12 }}><Bar value={pct} height={12} /></View>
          <Row style={{ justifyContent: 'space-between' }}>
            <T muted size={13}>{(pct * 100).toFixed(1)}% done</T>
            <T muted size={13}>{goal.daysLeft} days left</T>
          </Row>
          <View style={{ height: 1, backgroundColor: C.border, marginVertical: 12 }} />
          <Row style={{ justifyContent: 'space-between' }}>
            <View>
              <T muted size={12}>On paper (not counted)</T>
              <T color={C.faint} bold>{fmtUsd(goal.onPaperCents)}</T>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <T muted size={12}>Needed per day</T>
              <T color={C.gold} bold>{fmtUsd(goal.paceCents)}</T>
            </View>
          </Row>
        </Card>
      </Pressable>

      {next ? (
        <Card>
          <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}>
            <T muted size={13}>Next milestone</T>
            <T bold color={C.gold}>{fmtUsd(next)}</T>
          </Row>
          <Bar value={(goal.netCents - prevMs) / (next - prevMs)} color={C.gold} />
        </Card>
      ) : null}

      <H2 right={<T bold color={score >= 80 ? C.green : score >= 50 ? C.amber : C.muted}>Score {score}/100</T>}>Today</H2>

      <Card style={{ gap: 14 }}>
        {/* selfies */}
        <Row>
          <SelfieSlot label="Morning lock-in" uri={morning?.uri} onPress={() => router.push({ pathname: '/selfie', params: { slot: 'morning' } })} />
          <SelfieSlot label="Evening smile" uri={evening?.uri} onPress={() => router.push({ pathname: '/selfie', params: { slot: 'evening' } })} />
        </Row>

        {/* water */}
        <View>
          <Row style={{ justifyContent: 'space-between' }}>
            <T bold>💧 Water</T>
            <T muted>{(facts.waterMl / 1000).toFixed(2)} / {(facts.waterTargetMl / 1000).toFixed(1)} L</T>
          </Row>
          <View style={{ marginVertical: 8 }}><Bar value={facts.waterMl / facts.waterTargetMl} color="#38BDF8" /></View>
          <Row>
            <Btn small kind="ghost" title="−" onPress={() => addWater(-250)} />
            <Btn small kind="ghost" title="+250 ml" onPress={() => addWater(250)} style={{ flex: 1 }} />
            <Btn small title={`+ bottle (${bottle} ml)`} onPress={() => addWater(bottle)} style={{ flex: 1.4 }} />
          </Row>
        </View>

        {/* workout */}
        <View>
          <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}>
            <T bold>🏋️ Body</T>
            <T muted>{workout ? `${workout.note}${workout.value ? ` · ${workout.value} min` : ''}` : 'not logged'}</T>
          </Row>
          <Row>
            {[['Gym', 60], ['Home', 30], ['Walk/run', 30], ['Rest day', 0]].map(([label, min]) => (
              <Btn key={label} small kind={workout?.note === label ? 'primary' : 'ghost'} title={String(label)} onPress={() => logWorkout(Number(min), String(label))} style={{ flex: 1, paddingHorizontal: 4 }} />
            ))}
          </Row>
        </View>

        {/* trading */}
        <View>
          <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}>
            <T bold>📈 Trading</T>
            <T muted>{facts.tradesTotal} trade{facts.tradesTotal === 1 ? '' : 's'} · {facts.tradingCheckedIn ? 'checked in' : 'not checked in'}</T>
          </Row>
          <Row>
            <Btn small title="+ Journal trade" onPress={() => router.push('/trade/new')} style={{ flex: 1 }} />
            <Btn small kind="ghost" title="Update balances" onPress={() => router.push('/trading')} style={{ flex: 1 }} />
          </Row>
          <Pressable onPress={toggleNoTrade} style={{ marginTop: 8 }}>
            <T muted size={13}>{facts.tradingCheckedIn && facts.tradesTotal === 0 ? '☑' : '☐'} No trading today (rest / no setup)</T>
          </Pressable>
        </View>

        {/* bonus */}
        <Row>
          <Btn small kind={facts.mind ? 'primary' : 'ghost'} title="🧠 Mind: read/learn" onPress={() => toggleBonus('mind', facts.mind)} style={{ flex: 1 }} />
          <Btn small kind={facts.spirit ? 'primary' : 'ghost'} title="🙏 Spirit: pray/gratitude" onPress={() => toggleBonus('spirit', facts.spirit)} style={{ flex: 1 }} />
        </Row>
      </Card>

      <Card>
        <T muted size={12} bold style={{ marginBottom: 8 }}>SUCCESS DAY CHECKLIST</T>
        {reqs.map((r) => (
          <T key={r.key} color={r.done ? C.green : C.muted} style={{ paddingVertical: 3 }}>{r.done ? '✓' : '○'}  {r.label}</T>
        ))}
      </Card>

      <H2>Accounts</H2>
      <Card>
        {goal.accounts.filter((a) => a.status === 'active').length === 0 ? (
          <Btn kind="ghost" title="+ Add your first trading account" onPress={() => router.push('/account/new')} />
        ) : (
          goal.accounts.filter((a) => a.status === 'active').map((a) => {
            const pnl = a.latest_cents != null && a.latest_date === today ? a.latest_cents - (a.prev_cents ?? a.start_cents) : null;
            return (
              <Pressable key={a.id} onPress={() => router.push(`/account/${a.id}`)}>
                <Row style={{ justifyContent: 'space-between', paddingVertical: 8 }}>
                  <T>{a.name}</T>
                  <T bold color={pnl == null ? C.faint : pnl > 0 ? C.green : pnl < 0 ? C.red : C.muted}>
                    {pnl == null ? 'update →' : `${fmtUsd(pnl, { sign: true })} ${pnl > 0 ? '▲' : pnl < 0 ? '▼' : ''}`}
                  </T>
                </Row>
              </Pressable>
            );
          })
        )}
      </Card>

      {backupDue ? (
        <Pressable onPress={() => router.push('/settings')}>
          <Card style={{ borderColor: C.amber }}>
            <T bold color={C.amber}>💾 Back up your data</T>
            <T muted size={13}>{lastBackup ? `Last backup ${prettyDate(lastBackup)}.` : 'No backup yet.'} Everything is only on this phone. Tap to export.</T>
          </Card>
        </Pressable>
      ) : null}

      <Row>
        <Btn title="+ Payout" kind="gold" onPress={() => router.push('/payout/new')} style={{ flex: 1 }} />
        <Btn title="+ Expense" kind="ghost" onPress={() => router.push({ pathname: '/ledger/new', params: { type: 'expense' } })} style={{ flex: 1 }} />
      </Row>
    </Screen>
  );
}

function SelfieSlot({ label, uri, onPress }: { label: string; uri?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1 }}>
      <View style={{ aspectRatio: 1, borderRadius: 12, backgroundColor: C.cardAlt, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: uri ? C.green : C.border }}>
        {uri ? <Image source={{ uri }} style={{ width: '100%', height: '100%' }} /> : <Text style={{ fontSize: 34 }}>📷</Text>}
      </View>
      <T size={13} muted style={{ textAlign: 'center', marginTop: 6 }}>{uri ? '✓ ' : ''}{label}</T>
    </Pressable>
  );
}
