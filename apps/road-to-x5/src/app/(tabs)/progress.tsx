import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, View } from 'react-native';
import type { Selfie } from '@/lib/db';
import { addDays, parseYmd, prettyDate, ymd } from '@/lib/dates';
import { fmtUsd, progress } from '@/lib/money';
import { loadGoal, loadStreak } from '@/lib/summary';
import { useData } from '@/lib/useData';
import { Bar, Card, Empty, H1, H2, Row, Screen, T } from '@/ui/kit';
import { C } from '@/ui/theme';

const MOODS = ['😞', '😐', '🙂', '😀', '🤩'];

export default function ProgressScreen() {
  const [zoom, setZoom] = useState<Selfie | null>(null);
  const { data } = useData(async (db) => {
    const goal = await loadGoal(db);
    const st = await loadStreak(db, goal.settings.start_date);
    const selfies = await db.getAllAsync<Selfie>('SELECT * FROM selfie ORDER BY taken_at DESC');
    // Does the body affect the trading? Win rate on workout days vs other days.
    const rows = await db.getAllAsync<{ worked: number; wins: number; closed: number }>(
      `SELECT (SELECT COUNT(*) FROM habit_log h WHERE h.date = t.date AND h.habit = 'workout' AND h.value > 0) > 0 AS worked,
              SUM(t.outcome = 'win') AS wins, SUM(t.outcome IN ('win','loss','be')) AS closed
       FROM trade t GROUP BY worked`,
    );
    const wr = (w: number) => {
      const r = rows.find((x) => x.worked === w);
      return r && r.closed ? Math.round((r.wins / r.closed) * 100) : null;
    };
    return { goal, st, selfies, wrWorkout: wr(1), wrNoWorkout: wr(0) };
  });
  if (!data) return <Screen>{null}</Screen>;
  const { goal, st } = data;
  const reachedMap = new Map(goal.reached.map((r) => [r.amount_cents, r.reached_at]));
  const scores = [...st.days.values()];
  const avg = scores.length ? Math.round(scores.reduce((s, d) => s + d.score, 0) / scores.length) : 0;

  // Calendar from start date to deadline, weeks as rows.
  const start = goal.settings.start_date;
  const cells: { date: string; state: 'success' | 'partial' | 'miss' | 'future' }[] = [];
  const today = ymd();
  for (let d = start; d <= goal.settings.deadline; d = addDays(d, 1)) {
    const s = st.days.get(d);
    cells.push({ date: d, state: d > today ? 'future' : s?.success ? 'success' : s && s.score >= 40 ? 'partial' : 'miss' });
  }
  const pad = (parseYmd(start).getDay() + 6) % 7; // Monday-first
  const cellColor = { success: C.green, partial: C.amber, miss: '#3a1f24', future: C.cardAlt };

  return (
    <Screen>
      <H1>Progress</H1>

      <Card>
        <T muted size={12} bold>THE X5</T>
        <T size={28} bold>{fmtUsd(goal.netCents)} <T muted size={16}>/ {fmtUsd(goal.goalCents)}</T></T>
        <View style={{ marginVertical: 10 }}><Bar value={progress(goal.netCents, goal.goalCents)} height={14} /></View>
        <T muted size={13}>Day {goal.dayNumber} of {goal.totalDays} · {goal.daysLeft} days left · needs {fmtUsd(goal.paceCents)}/day</T>
      </Card>

      <H2>Milestones</H2>
      <Card>
        {[0, ...goal.milestones].map((m, i, arr) => {
          const reached = m === 0 || reachedMap.has(m);
          const isLast = i === arr.length - 1;
          return (
            <Row key={m} style={{ alignItems: 'flex-start' }}>
              <View style={{ alignItems: 'center', width: 22 }}>
                <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: reached ? C.gold : C.cardAlt, borderWidth: 2, borderColor: reached ? C.gold : C.border }} />
                {!isLast ? <View style={{ width: 2, height: 30, backgroundColor: reached ? C.gold : C.border }} /> : null}
              </View>
              <View style={{ flex: 1 }}>
                <T bold color={reached ? C.text : C.muted}>{m === 0 ? 'Start · $0' : fmtUsd(m)}{isLast ? '  🚙' : ''}</T>
                <T muted size={12}>{m === 0 ? prettyDate(start) : reachedMap.get(m) ? `Reached ${prettyDate(reachedMap.get(m)!)}` : `${fmtUsd(Math.max(0, m - goal.netCents))} to go`}</T>
              </View>
            </Row>
          );
        })}
      </Card>

      <H2>Discipline</H2>
      <Card>
        <Row style={{ justifyContent: 'space-around', marginBottom: 14 }}>
          <Stat label="Streak" v={`🔥 ${st.streak}`} />
          <Stat label="Success days" v={`${st.successDays}`} />
          <Stat label="Avg score" v={`${avg}`} />
        </Row>
        <Row style={{ flexWrap: 'wrap', gap: 4 }}>
          {Array.from({ length: pad }).map((_, i) => <View key={`p${i}`} style={{ width: 36, height: 18 }} />)}
          {cells.map((c) => (
            <View key={c.date} style={{ width: 36, height: 18, borderRadius: 4, backgroundColor: cellColor[c.state], borderWidth: c.date === today ? 1 : 0, borderColor: C.text }} />
          ))}
        </Row>
        <T muted size={11} style={{ marginTop: 8 }}>Green = Success Day · Amber = partial · Dark = missed</T>
      </Card>

      {data.wrWorkout != null || data.wrNoWorkout != null ? (
        <Card>
          <T muted size={12} bold style={{ marginBottom: 6 }}>BODY ↔ TRADING</T>
          <T>Win rate on workout days: <T bold color={C.green}>{data.wrWorkout ?? '–'}%</T></T>
          <T>Win rate on other days: <T bold>{data.wrNoWorkout ?? '–'}%</T></T>
        </Card>
      ) : null}

      <H2>Smile timeline</H2>
      {data.selfies.length === 0 ? (
        <Card><Empty>Your daily smiles will build a 90-day time-lapse here.</Empty></Card>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {data.selfies.map((s) => (
            <Pressable key={s.id} onPress={() => setZoom(s)}>
              <Image source={{ uri: s.uri }} style={{ width: 90, height: 120, borderRadius: 10, backgroundColor: C.card }} />
              <T size={11} muted style={{ textAlign: 'center', marginTop: 2 }}>{s.date.slice(5)} {s.slot === 'morning' ? '☀️' : s.slot === 'evening' ? '🌙' : '🎉'}{MOODS[s.mood - 1]}</T>
            </Pressable>
          ))}
        </ScrollView>
      )}

      <Modal visible={!!zoom} transparent animationType="fade" onRequestClose={() => setZoom(null)}>
        <Pressable onPress={() => setZoom(null)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', justifyContent: 'center', alignItems: 'center' }}>
          {zoom ? (
            <>
              <Image source={{ uri: zoom.uri }} style={{ width: '90%', height: '70%', borderRadius: 16 }} resizeMode="contain" />
              <T style={{ marginTop: 12 }}>{prettyDate(zoom.date)} · {zoom.slot} · {MOODS[zoom.mood - 1]}</T>
            </>
          ) : null}
        </Pressable>
      </Modal>
    </Screen>
  );
}

function Stat({ label, v }: { label: string; v: string }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <T size={20} bold>{v}</T>
      <T muted size={11}>{label}</T>
    </View>
  );
}
