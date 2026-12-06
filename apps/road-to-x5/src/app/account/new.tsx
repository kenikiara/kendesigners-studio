import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert } from 'react-native';
import { addLedger } from '@/lib/db';
import { ymd } from '@/lib/dates';
import { parseCents, type AccountType } from '@/lib/money';
import { Btn, Card, Field, Screen, Segment, T } from '@/ui/kit';

export default function NewAccount() {
  const db = useSQLiteContext();
  const [type, setType] = useState<AccountType>('challenge');
  const [name, setName] = useState('');
  const [firm, setFirm] = useState('');
  const [size, setSize] = useState('');
  const [fee, setFee] = useState('');
  const [target, setTarget] = useState('10');
  const [dailyDd, setDailyDd] = useState('3');
  const [maxDd, setMaxDd] = useState('6');
  const [split, setSplit] = useState('80');

  const save = async () => {
    const sizeC = parseCents(size);
    if (!sizeC || sizeC <= 0) return Alert.alert('Enter the account size / starting balance');
    const feeC = parseCents(fee) ?? 0;
    const today = ymd();
    const label = name.trim() || `${firm.trim() || (type === 'personal' ? 'Personal' : 'Prop')} ${Math.round(sizeC / 100_000)}K ${type}`;
    const r = await db.runAsync(
      `INSERT INTO account(type, name, firm, size_cents, fee_cents, target_pct, daily_dd_pct, max_dd_pct, split_pct, start_cents, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
      type, label, firm.trim(), sizeC, feeC, Number(target) || 10, Number(dailyDd) || 0, Number(maxDd) || 0, Number(split) || 80, sizeC, today,
    );
    // Challenge fees and personal deposits leave your pocket: they reduce Net Cash.
    if (type === 'challenge' && feeC > 0) {
      await addLedger(db, { date: today, type: 'reinvest', category: 'Challenge fee', amount_cents: feeC, note: label });
    }
    if (type === 'personal') {
      await addLedger(db, { date: today, type: 'reinvest', category: 'Personal account deposit', amount_cents: sizeC, note: label });
    }
    router.replace(`/account/${r.lastInsertRowId}`);
  };

  return (
    <Screen>
      <Segment label="Type" value={type} onChange={setType} options={[{ value: 'challenge', label: 'Challenge' }, { value: 'funded', label: 'Funded' }, { value: 'personal', label: 'Personal' }]} />
      <Card>
        <Field label="Prop firm / broker" value={firm} onChangeText={setFirm} placeholder="e.g. FundedNext, Exness" />
        <Field label="Name (optional)" value={name} onChangeText={setName} placeholder="auto: Firm 100K challenge" />
        <Field label={type === 'personal' ? 'Deposit amount ($)' : 'Account size ($)'} value={size} onChangeText={setSize} keyboardType="decimal-pad" placeholder="100000" />
        {type === 'challenge' ? <Field label="Fee paid ($) — counted as reinvestment" value={fee} onChangeText={setFee} keyboardType="decimal-pad" placeholder="540" /> : null}
        {type === 'challenge' ? <Field label="Profit target %" value={target} onChangeText={setTarget} keyboardType="decimal-pad" /> : null}
        {type !== 'personal' ? (
          <>
            <Field label="Max daily loss %" value={dailyDd} onChangeText={setDailyDd} keyboardType="decimal-pad" />
            <Field label="Max total drawdown %" value={maxDd} onChangeText={setMaxDd} keyboardType="decimal-pad" />
          </>
        ) : null}
        {type === 'funded' ? <Field label="Profit split % (yours)" value={split} onChangeText={setSplit} keyboardType="decimal-pad" /> : null}
        {type === 'personal' ? <T muted size={13}>The deposit is recorded as reinvestment (it leaves your Net Cash). Withdrawals come back as income.</T> : null}
      </Card>
      <Btn title="Save account" onPress={save} />
    </Screen>
  );
}
