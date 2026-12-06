import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Alert, Pressable, Text } from 'react-native';
import { listAccounts, type AccountWithBalances, type Trade } from '@/lib/db';
import { ymd } from '@/lib/dates';
import { deleteFile, saveImage } from '@/lib/files';
import { parseCents } from '@/lib/money';
import { ImageSlot } from '@/ui/ImageSlot';
import { Btn, Card, Field, H2, Row, Screen, Segment, T } from '@/ui/kit';
import { C } from '@/ui/theme';

const FEELINGS = ['😰', '😟', '😐', '🙂', '😎'];
type Outcome = Trade['outcome'];

/** New trade, or edit an existing one with ?id=. */
export default function TradeForm() {
  const params = useLocalSearchParams<{ id?: string; account?: string }>();
  const editId = params.id ? Number(params.id) : null;
  const db = useSQLiteContext();
  const [accounts, setAccounts] = useState<AccountWithBalances[]>([]);
  const [setups, setSetups] = useState<string[]>([]);
  const [original, setOriginal] = useState<Trade | null>(null);

  const [accountId, setAccountId] = useState<number | null>(params.account ? Number(params.account) : null);
  const [symbol, setSymbol] = useState('');
  const [side, setSide] = useState<'long' | 'short'>('long');
  const [setup, setSetup] = useState('');
  const [entry, setEntry] = useState('');
  const [sl, setSl] = useState('');
  const [tp, setTp] = useState('');
  const [risk, setRisk] = useState('1');
  const [outcome, setOutcome] = useState<Outcome>('open');
  const [pnl, setPnl] = useState('');
  const [rMult, setRMult] = useState('');
  const [plan, setPlan] = useState(true);
  const [feeling, setFeeling] = useState(3);
  const [why, setWhy] = useState('');
  const [lesson, setLesson] = useState('');
  const [endOfMove, setEndOfMove] = useState<Trade['end_of_move']>('unsure');
  const [expectation, setExpectation] = useState('');
  const [before, setBefore] = useState<string | null>(null);
  const [after, setAfter] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const acc = await listAccounts(db, true);
      setAccounts(acc);
      const s = await db.getAllAsync<{ setup: string }>("SELECT setup FROM trade WHERE setup != '' GROUP BY setup ORDER BY MAX(id) DESC LIMIT 8");
      setSetups(s.map((x) => x.setup));
      if (editId) {
        const t = await db.getFirstAsync<Trade>('SELECT * FROM trade WHERE id = ?', editId);
        if (t) {
          setOriginal(t);
          setAccountId(t.account_id); setSymbol(t.symbol); setSide(t.side); setSetup(t.setup); setEntry(t.entry); setSl(t.sl); setTp(t.tp);
          setRisk(t.risk_pct); setOutcome(t.outcome); setPnl(t.pnl_cents ? String(t.pnl_cents / 100) : ''); setRMult(t.r_mult);
          setPlan(!!t.followed_plan); setFeeling(t.feeling); setWhy(t.why); setLesson(t.lesson); setEndOfMove(t.end_of_move);
          setExpectation(t.expectation); setBefore(t.before_uri); setAfter(t.after_uri);
        }
      } else if (!params.account && acc.length) {
        setAccountId(acc[0].id);
      }
    })();
  }, [db, editId, params.account]);

  const persistImage = async (uri: string | null, old: string | null | undefined) => {
    if (!uri || uri === old) return uri;
    const saved = await saveImage(uri, 'charts');
    deleteFile(old);
    return saved;
  };

  const save = async () => {
    if (!symbol.trim()) return Alert.alert('Which instrument? (e.g. XAUUSD)');
    setBusy(true);
    try {
      const b = await persistImage(before, original?.before_uri);
      const a = await persistImage(after, original?.after_uri);
      let pnlC = parseCents(pnl) ?? 0;
      if (outcome === 'loss' && pnlC > 0) pnlC = -pnlC;
      const vals = [
        accountId, symbol.trim().toUpperCase(), side, setup.trim(), entry, sl, tp, risk, outcome, pnlC, rMult, plan ? 1 : 0, feeling,
        why, lesson, endOfMove, expectation, b, a,
      ];
      if (editId) {
        await db.runAsync(
          `UPDATE trade SET account_id=?, symbol=?, side=?, setup=?, entry=?, sl=?, tp=?, risk_pct=?, outcome=?, pnl_cents=?, r_mult=?, followed_plan=?, feeling=?,
           why=?, lesson=?, end_of_move=?, expectation=?, before_uri=?, after_uri=? WHERE id=?`,
          ...vals, editId,
        );
        router.back();
      } else {
        const today = ymd();
        const r = await db.runAsync(
          `INSERT INTO trade(account_id, symbol, side, setup, entry, sl, tp, risk_pct, outcome, pnl_cents, r_mult, followed_plan, feeling,
           why, lesson, end_of_move, expectation, before_uri, after_uri, date, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          ...vals, today, new Date().toISOString(),
        );
        router.replace(`/trade/${r.lastInsertRowId}`);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: editId ? 'Edit trade' : 'New trade' }} />
      {accounts.length ? (
        <Segment label="Account" value={String(accountId ?? '')} onChange={(v) => setAccountId(Number(v))} options={accounts.slice(0, 4).map((a) => ({ value: String(a.id), label: a.name.length > 14 ? `${a.name.slice(0, 13)}…` : a.name }))} />
      ) : (
        <T muted size={13}>Tip: add an account in Trading to link trades to it.</T>
      )}

      <Card>
        <Field label="Instrument" value={symbol} onChangeText={setSymbol} autoCapitalize="characters" placeholder="XAUUSD" />
        <Segment value={side} onChange={setSide} options={[{ value: 'long', label: '▲ Long / Buy' }, { value: 'short', label: '▼ Short / Sell' }]} />
        <Row style={{ marginBottom: 12 }}>
          <ImageSlot label="Before" uri={before} onPick={setBefore} />
          <ImageSlot label="After" uri={after} onPick={setAfter} />
        </Row>
        <Field label="Setup" value={setup} onChangeText={setSetup} placeholder="e.g. Order-block retest" />
        {setups.length ? (
          <Row style={{ flexWrap: 'wrap', gap: 6, marginTop: -6, marginBottom: 12 }}>
            {setups.map((s) => (
              <Pressable key={s} onPress={() => setSetup(s)} style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, backgroundColor: setup === s ? C.accent : C.cardAlt }}>
                <Text style={{ color: C.text, fontSize: 12 }}>{s}</Text>
              </Pressable>
            ))}
          </Row>
        ) : null}
        <Row style={{ gap: 8 }}>
          <Field label="Entry" value={entry} onChangeText={setEntry} keyboardType="decimal-pad" flex={1} />
          <Field label="SL" value={sl} onChangeText={setSl} keyboardType="decimal-pad" flex={1} />
          <Field label="TP" value={tp} onChangeText={setTp} keyboardType="decimal-pad" flex={1} />
          <Field label="Risk %" value={risk} onChangeText={setRisk} keyboardType="decimal-pad" flex={1} />
        </Row>
      </Card>

      <H2>Result</H2>
      <Card>
        <Segment value={outcome} onChange={setOutcome} options={[{ value: 'open', label: 'Open' }, { value: 'win', label: 'Win' }, { value: 'loss', label: 'Loss' }, { value: 'be', label: 'BE' }]} />
        <Row>
          <Field label="P&L ($)" value={pnl} onChangeText={setPnl} keyboardType="numbers-and-punctuation" placeholder="250 or -100" flex={1} />
          <Field label="R multiple" value={rMult} onChangeText={setRMult} keyboardType="numbers-and-punctuation" placeholder="2.1" flex={1} />
        </Row>
        <Segment label="Did I follow my plan?" value={plan ? 'y' : 'n'} onChange={(v) => setPlan(v === 'y')} options={[{ value: 'y', label: '✓ Yes' }, { value: 'n', label: '✗ No' }]} />
      </Card>

      <H2>Mind</H2>
      <Card>
        <T muted size={12} style={{ marginBottom: 6 }}>How I felt</T>
        <Row style={{ justifyContent: 'space-between', marginBottom: 12 }}>
          {FEELINGS.map((f, i) => (
            <Pressable key={f} onPress={() => setFeeling(i + 1)} style={{ padding: 6, borderRadius: 24, backgroundColor: feeling === i + 1 ? C.accent : 'transparent' }}>
              <Text style={{ fontSize: 28 }}>{f}</Text>
            </Pressable>
          ))}
        </Row>
        <Field label="Why I took it (thought process)" value={why} onChangeText={setWhy} multiline />
        <Field label="What I learned" value={lesson} onChangeText={setLesson} multiline />
        <Segment label="Was this the end of the move?" value={endOfMove} onChange={setEndOfMove} options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No, still going' }, { value: 'unsure', label: 'Unsure' }]} />
        <Field label="Where are we now / what I expect next" value={expectation} onChangeText={setExpectation} multiline />
      </Card>

      <Btn title={busy ? 'Saving…' : 'Save trade'} onPress={save} disabled={busy} />
    </Screen>
  );
}

