import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { getSettings, setSetting } from '@/lib/db';
import { ymd } from '@/lib/dates';
import { parseCents } from '@/lib/money';
import { disableReminders, enableReminders, REMINDERS } from '@/lib/notifications';
import { Btn, Card, Field, H1, H2, Row, Screen, T } from '@/ui/kit';

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const [f, setF] = useState<Record<string, string>>({});

  useEffect(() => {
    getSettings(db).then((s) => setF({ ...s, goal_usd: String(Number(s.goal_cents) / 100) }));
  }, [db]);

  const set = (k: string) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  const save = async () => {
    const goal = parseCents(f.goal_usd ?? '');
    if (!goal || goal <= 0) return Alert.alert('Goal amount is invalid');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.start_date) || !/^\d{4}-\d{2}-\d{2}$/.test(f.deadline)) return Alert.alert('Dates must be YYYY-MM-DD');
    const ms = f.milestones.split(',').map((x) => Number(x.trim())).filter((x) => x > 0);
    if (!ms.length) return Alert.alert('Add at least one milestone');
    const values: Record<string, string> = {
      goal_title: f.goal_title.trim() || 'BMW X5',
      goal_cents: String(goal),
      start_date: f.start_date,
      deadline: f.deadline,
      kes_rate: String(Number(f.kes_rate) || 129),
      water_target_ml: String(Number(f.water_target_ml) || 1500),
      bottle_ml: String(Number(f.bottle_ml) || 500),
      milestones: ms.sort((a, b) => a - b).join(','),
      split_bills_pct: String(Number(f.split_bills_pct) || 0),
      split_reinvest_pct: String(Number(f.split_reinvest_pct) || 0),
    };
    for (const [k, v] of Object.entries(values)) await setSetting(db, k, v);
    Alert.alert('Saved');
  };

  const reminders = async (on: boolean) => {
    if (!on) {
      await disableReminders();
      return Alert.alert('Reminders off');
    }
    const ok = await enableReminders();
    Alert.alert(ok ? 'Reminders on' : 'Notifications are blocked', ok ? REMINDERS.map((r) => `${String(r.hour).padStart(2, '0')}:${String(r.minute).padStart(2, '0')}  ${r.title}`).join('\n') : 'Allow notifications for this app in Android settings.');
  };

  const backup = async () => {
    try {
      await db.execAsync('PRAGMA wal_checkpoint(TRUNCATE)');
      const src = new File(db.databasePath.startsWith('file://') ? db.databasePath : `file://${db.databasePath}`);
      const dest = new File(Paths.cache, `road-to-x5-backup-${ymd()}.db`);
      if (dest.exists) dest.delete();
      src.copySync(dest);
      await Sharing.shareAsync(dest.uri, { dialogTitle: 'Save your Road to X5 backup', mimeType: 'application/octet-stream' });
      await setSetting(db, 'last_backup', ymd());
    } catch (e) {
      Alert.alert('Backup failed', String(e));
    }
  };

  if (!f.goal_cents) return <Screen>{null}</Screen>;
  return (
    <Screen>
      <H1>Settings</H1>
      <H2>Goal</H2>
      <Card>
        <Field label="What are you buying?" value={f.goal_title} onChangeText={set('goal_title')} />
        <Field label="Goal amount (USD)" value={f.goal_usd} onChangeText={set('goal_usd')} keyboardType="decimal-pad" />
        <Row style={{ gap: 8 }}>
          <Field flex={1} label="Start date" value={f.start_date} onChangeText={set('start_date')} />
          <Field flex={1} label="Deadline" value={f.deadline} onChangeText={set('deadline')} />
        </Row>
        <Field label="Milestones (USD, comma separated)" value={f.milestones} onChangeText={set('milestones')} />
        <Field label="KES per USD" value={f.kes_rate} onChangeText={set('kes_rate')} keyboardType="decimal-pad" />
      </Card>
      <H2>Habits</H2>
      <Card>
        <Row style={{ gap: 8 }}>
          <Field flex={1} label="Water target (ml)" value={f.water_target_ml} onChangeText={set('water_target_ml')} keyboardType="number-pad" />
          <Field flex={1} label="Bottle size (ml)" value={f.bottle_ml} onChangeText={set('bottle_ml')} keyboardType="number-pad" />
        </Row>
      </Card>
      <H2>Payout split</H2>
      <Card>
        <Row style={{ gap: 8 }}>
          <Field flex={1} label="Bills %" value={f.split_bills_pct} onChangeText={set('split_bills_pct')} keyboardType="number-pad" />
          <Field flex={1} label="Reinvest %" value={f.split_reinvest_pct} onChangeText={set('split_reinvest_pct')} keyboardType="number-pad" />
        </Row>
        <T muted size={12}>The rest goes to the X5 fund.</T>
      </Card>
      <Btn title="Save settings" onPress={save} />

      <H2>Reminders</H2>
      <Card style={{ gap: 10 }}>
        <T muted size={13}>Daily: morning selfie 07:00, water ×4, workout 17:30, journal 20:00, evening selfie 21:30.</T>
        <Row>
          <Btn small title="Turn on" onPress={() => reminders(true)} style={{ flex: 1 }} />
          <Btn small kind="ghost" title="Turn off" onPress={() => reminders(false)} style={{ flex: 1 }} />
        </Row>
      </Card>

      <H2>Backup</H2>
      <Card style={{ gap: 10 }}>
        <T muted size={13}>Everything lives only on this phone. Export the database weekly to Google Drive, email or WhatsApp-to-self. Last backup: {f.last_backup ?? 'never'}.</T>
        <T muted size={12}>Note: this backs up all records. Photos stay in the app folder and are not yet included.</T>
        <Btn small kind="ghost" title="Export backup" onPress={backup} />
      </Card>
    </Screen>
  );
}
