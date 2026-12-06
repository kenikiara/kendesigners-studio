import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, Image } from 'react-native';
import { addLedger, getSettings, listAccounts, type AccountWithBalances } from '@/lib/db';
import { ymd } from '@/lib/dates';
import { saveFile, saveImage } from '@/lib/files';
import { fmtUsd, parseCents } from '@/lib/money';
import { Btn, Card, Field, Row, Screen, Segment, T } from '@/ui/kit';

export default function NewPayout() {
  const params = useLocalSearchParams<{ account?: string }>();
  const db = useSQLiteContext();
  const [accounts, setAccounts] = useState<AccountWithBalances[]>([]);
  const [accountId, setAccountId] = useState<string>(params.account ?? '');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('M-Pesa');
  const [note, setNote] = useState('');
  const [cert, setCert] = useState<{ uri: string; kind: 'image' | 'pdf' } | null>(null);
  const [split, setSplit] = useState({ bills: 30, reinvest: 20 });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    listAccounts(db).then((a) => {
      const funded = a.filter((x) => x.type === 'funded');
      setAccounts(funded);
      if (!params.account && funded[0]) setAccountId(String(funded[0].id));
    });
    getSettings(db).then((s) => setSplit({ bills: Number(s.split_bills_pct) || 0, reinvest: Number(s.split_reinvest_pct) || 0 }));
  }, [db, params.account]);

  const pickImage = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (!r.canceled && r.assets[0]) setCert({ uri: r.assets[0].uri, kind: 'image' });
  };
  const pickPdf = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
    if (!r.canceled && r.assets[0]) setCert({ uri: r.assets[0].uri, kind: 'pdf' });
  };

  const cents = parseCents(amount) ?? 0;

  const save = async () => {
    if (cents <= 0) return Alert.alert('Enter the payout amount you received');
    setBusy(true);
    try {
      const today = ymd();
      const certUri = cert ? (cert.kind === 'image' ? await saveImage(cert.uri, 'certificates') : saveFile(cert.uri, 'certificates', 'pdf')) : null;
      const acc = accounts.find((a) => String(a.id) === accountId);
      const r = await db.runAsync(
        'INSERT INTO payout(account_id, date, amount_cents, method, cert_uri, note) VALUES (?, ?, ?, ?, ?, ?)',
        acc?.id ?? null, today, cents, method, certUri, note,
      );
      await addLedger(db, { date: today, type: 'income', category: 'Payout', amount_cents: cents, note: acc?.name ?? note, payout_id: r.lastInsertRowId });
      router.back();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      {accounts.length ? (
        <Segment label="Funded account" value={accountId} onChange={setAccountId} options={accounts.slice(0, 4).map((a) => ({ value: String(a.id), label: a.name.slice(0, 14) }))} />
      ) : null}
      <Card>
        <Field label="Amount received ($)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="3000" />
        <Segment label="Method" value={method} onChange={setMethod} options={['M-Pesa', 'Bank', 'Crypto', 'Other'].map((m) => ({ value: m, label: m }))} />
        <Field label="Note" value={note} onChangeText={setNote} />
      </Card>
      <Card>
        <T muted size={12} bold style={{ marginBottom: 8 }}>PAYOUT CERTIFICATE</T>
        {cert?.kind === 'image' ? <Image source={{ uri: cert.uri }} style={{ width: '100%', aspectRatio: 1.4, borderRadius: 10, marginBottom: 8 }} resizeMode="contain" /> : null}
        {cert?.kind === 'pdf' ? <T style={{ marginBottom: 8 }}>📄 PDF attached</T> : null}
        <Row>
          <Btn small kind="ghost" title="Image" onPress={pickImage} style={{ flex: 1 }} />
          <Btn small kind="ghost" title="PDF" onPress={pickPdf} style={{ flex: 1 }} />
        </Row>
      </Card>
      {cents > 0 ? (
        <Card>
          <T muted size={12} bold style={{ marginBottom: 6 }}>SUGGESTED SPLIT</T>
          <T>🚙 X5 fund: {fmtUsd(Math.round((cents * (100 - split.bills - split.reinvest)) / 100))}</T>
          <T>🧾 Bills & life: {fmtUsd(Math.round((cents * split.bills) / 100))}</T>
          <T>📈 Reinvest: {fmtUsd(Math.round((cents * split.reinvest) / 100))}</T>
          <T muted size={12} style={{ marginTop: 6 }}>Log the bills and reinvestment as you spend them; only what's left counts toward the car.</T>
        </Card>
      ) : null}
      <Btn kind="gold" title={busy ? 'Saving…' : 'Save payout'} onPress={save} disabled={busy} />
    </Screen>
  );
}
