import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, Pressable, Text } from 'react-native';
import { addLedger } from '@/lib/db';
import { ymd } from '@/lib/dates';
import { parseCents, type LedgerType } from '@/lib/money';
import { Btn, Card, Field, Row, Screen, Segment, T } from '@/ui/kit';
import { C } from '@/ui/theme';

const CATEGORIES: Record<LedgerType, string[]> = {
  expense: ['Rent', 'Bills', 'Food', 'Transport', 'Family', 'Data/Phone', 'Gym', 'Fun', 'Other'],
  income: ['Software business', 'Salary', 'Gift', 'Other'],
  reinvest: ['Challenge fee', 'Personal account deposit', 'Course/tools', 'Other'],
  adjust: ['Starting cash', 'Correction'],
};

export default function NewLedger() {
  const params = useLocalSearchParams<{ type?: LedgerType }>();
  const db = useSQLiteContext();
  const [type, setType] = useState<LedgerType>(params.type ?? 'expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(ymd());

  const save = async () => {
    const c = parseCents(amount);
    if (c == null || c === 0) return Alert.alert('Enter an amount');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return Alert.alert('Date must be YYYY-MM-DD');
    await addLedger(db, { date, type, category: category || CATEGORIES[type][0], amount_cents: type === 'adjust' ? c : Math.abs(c), note });
    router.back();
  };

  return (
    <Screen>
      <Segment value={type} onChange={(v) => { setType(v); setCategory(''); }} options={[
        { value: 'expense', label: 'Expense' }, { value: 'income', label: 'Income' }, { value: 'reinvest', label: 'Reinvest' }, { value: 'adjust', label: 'Adjust' },
      ]} />
      <Card>
        <Field label={type === 'adjust' ? 'Amount ($, negative to subtract)' : 'Amount ($)'} value={amount} onChangeText={setAmount} keyboardType="numbers-and-punctuation" autoFocus />
        <T muted size={12} style={{ marginBottom: 6 }}>Category</T>
        <Row style={{ flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
          {CATEGORIES[type].map((c) => {
            const active = (category || CATEGORIES[type][0]) === c;
            return (
              <Pressable key={c} onPress={() => setCategory(c)} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, backgroundColor: active ? C.accent : C.cardAlt }}>
                <Text style={{ color: C.text, fontSize: 13 }}>{c}</Text>
              </Pressable>
            );
          })}
        </Row>
        <Field label="Note" value={note} onChangeText={setNote} />
        <Field label="Date" value={date} onChangeText={setDate} />
        {type === 'adjust' ? <T muted size={13}>Use “Starting cash” once to record money you already have saved for the car.</T> : null}
      </Card>
      <Btn title="Save" onPress={save} />
    </Screen>
  );
}
