import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { getSettings, setSetting } from '@/lib/db';
import { createBackup, readBackup, restoreBackup } from '@/lib/backup';
import { ymd } from '@/lib/dates';
import { parseCents } from '@/lib/money';
import { disableReminders, enableReminders, REMINDERS } from '@/lib/notifications';
import { Btn, Card, Field, H1, H2, Row, Screen, T } from '@/ui/kit';
import { canUseLock, confirmIdentity } from '@/ui/LockGate';

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const [f, setF] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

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
    setBusy('Preparing backup…');
    try {
      const file = await createBackup(db, setBusy);
      setBusy(null);
      await Sharing.shareAsync(file.uri, { dialogTitle: 'Save your Road to X5 backup', mimeType: 'application/zip' });
      await setSetting(db, 'last_backup', ymd());
      setF((x) => ({ ...x, last_backup: ymd() }));
    } catch (e) {
      Alert.alert('Backup failed', String(e));
    } finally {
      setBusy(null);
    }
  };

  const restore = async () => {
    const pick = await DocumentPicker.getDocumentAsync({ type: ['application/zip', 'application/octet-stream', '*/*'], copyToCacheDirectory: true });
    if (pick.canceled || !pick.assets[0]) return;
    setBusy('Reading backup…');
    try {
      const info = await readBackup(pick.assets[0].uri);
      setBusy(null);
      const c = info.counts;
      Alert.alert(
        'Replace everything?',
        `Backup from ${info.json.created_at.slice(0, 10)}:\n${c.trade} trades · ${c.ledger} money entries · ${c.account} accounts · ${c.selfie} selfies\n\nAll data currently on this phone will be replaced.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Restore', style: 'destructive', onPress: async () => {
            setBusy('Restoring…');
            try {
              await restoreBackup(db, info, setBusy);
              const s2 = await getSettings(db);
              setF({ ...s2, goal_usd: String(Number(s2.goal_cents) / 100) });
              Alert.alert('Restored', 'Your data is back.');
              router.replace('/');
            } catch (e) {
              Alert.alert('Restore failed', String(e));
            } finally {
              setBusy(null);
            }
          } },
        ],
      );
    } catch (e) {
      setBusy(null);
      Alert.alert('Cannot read backup', String(e instanceof Error ? e.message : e));
    }
  };

  const toggleLock = async () => {
    const on = f.lock_enabled === '1';
    if (!on) {
      const err = await canUseLock();
      if (err) return Alert.alert('App lock unavailable', err);
    }
    if (!(await confirmIdentity(on ? 'Confirm to turn off the lock' : 'Confirm to turn on the lock'))) return;
    await setSetting(db, 'lock_enabled', on ? '0' : '1');
    setF((x) => ({ ...x, lock_enabled: on ? '0' : '1' }));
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

      <H2>Privacy</H2>
      <Card style={{ gap: 10 }}>
        <T muted size={13}>App lock: {f.lock_enabled === '1' ? 'ON. Fingerprint or phone PIN needed to open the app.' : 'off'}</T>
        <Btn small kind="ghost" title={f.lock_enabled === '1' ? 'Turn lock off' : '🔒 Turn on fingerprint / PIN lock'} onPress={toggleLock} />
      </Card>

      <H2>Backup</H2>
      <Card style={{ gap: 10 }}>
        <T muted size={13}>Everything lives only on this phone. Export a full backup (records + selfies + charts + certificates) weekly to Google Drive, email or WhatsApp-to-self. Last backup: {f.last_backup ?? 'never'}.</T>
        {busy ? <T color="#F5B942">{busy}</T> : null}
        <Row>
          <Btn small title="Export backup" onPress={backup} disabled={!!busy} style={{ flex: 1 }} />
          <Btn small kind="ghost" title="Restore…" onPress={restore} disabled={!!busy} style={{ flex: 1 }} />
        </Row>
      </Card>
    </Screen>
  );
}
