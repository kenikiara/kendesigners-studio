import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { addLedger, getAccount, type Trade } from '@/lib/db';
import { prettyDate, ymd } from '@/lib/dates';
import { challengeProgress, drawdownPct, fmtUsd, parseCents } from '@/lib/money';
import { useData } from '@/lib/useData';
import { Bar, Btn, Card, Empty, Field, H2, ListItem, Row, Screen, T } from '@/ui/kit';
import { C } from '@/ui/theme';

export default function AccountDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const accountId = Number(id);
  const db = useSQLiteContext();
  const [balance, setBalance] = useState('');
  const [withdraw, setWithdraw] = useState('');
  const { data, reload } = useData(async (d) => {
    const account = await getAccount(d, accountId);
    const history = await d.getAllAsync<{ date: string; balance_cents: number }>('SELECT date, balance_cents FROM balance WHERE account_id = ? ORDER BY date DESC', accountId);
    const trades = await d.getAllAsync<Trade>('SELECT * FROM trade WHERE account_id = ? ORDER BY date DESC, id DESC', accountId);
    return { account, history, trades };
  });
  if (!data) return <Screen>{null}</Screen>;
  const a = data.account;
  if (!a) return <Screen><Empty>Account not found.</Empty></Screen>;

  const today = ymd();
  const bal = a.latest_cents ?? a.start_cents;
  // Daily loss is measured from yesterday's close (the last balance before today).
  const prevClose = data.history.find((h) => h.date < today)?.balance_cents ?? a.start_cents;
  const dailyDd = drawdownPct(a.start_cents, prevClose, bal);
  const maxDd = drawdownPct(a.start_cents, a.start_cents, bal);
  const prog = challengeProgress(a.start_cents, bal, a.target_pct);
  const ddColor = (used: number, limit: number) => (limit > 0 && used >= limit * 0.8 ? C.red : used >= limit * 0.5 ? C.amber : C.green);

  const saveBalance = async () => {
    const c = parseCents(balance);
    if (c == null) return Alert.alert('Enter the current balance');
    await db.runAsync(
      'INSERT INTO balance(account_id, date, balance_cents) VALUES (?, ?, ?) ON CONFLICT(account_id, date) DO UPDATE SET balance_cents = excluded.balance_cents',
      accountId, today, c,
    );
    setBalance('');
    await reload();
    if (a.type === 'challenge' && challengeProgress(a.start_cents, c, a.target_pct) >= 1) {
      Alert.alert('🎯 Target hit!', 'You reached the profit target. Mark this challenge as passed?', [
        { text: 'Later' },
        { text: 'Mark passed', onPress: markPassed },
      ]);
    }
  };

  const setStatus = async (status: string) => {
    await db.runAsync('UPDATE account SET status = ? WHERE id = ?', status, accountId);
    reload();
  };

  const markPassed = async () => {
    await db.runAsync("UPDATE account SET status = 'passed' WHERE id = ?", accountId);
    const r = await db.runAsync(
      `INSERT INTO account(type, name, firm, size_cents, fee_cents, target_pct, daily_dd_pct, max_dd_pct, split_pct, start_cents, status, parent_id, created_at)
       VALUES ('funded', ?, ?, ?, 0, 0, ?, ?, 80, ?, 'active', ?, ?)`,
      `${a.firm || 'Funded'} ${Math.round(a.size_cents / 100_000)}K funded`, a.firm, a.size_cents, a.daily_dd_pct, a.max_dd_pct, a.size_cents, accountId, today,
    );
    router.replace(`/account/${r.lastInsertRowId}`);
  };

  const doWithdraw = async () => {
    const c = parseCents(withdraw);
    if (!c || c <= 0) return;
    await addLedger(db, { date: today, type: 'income', category: 'Personal account withdrawal', amount_cents: c, note: a.name });
    await db.runAsync(
      'INSERT INTO balance(account_id, date, balance_cents) VALUES (?, ?, ?) ON CONFLICT(account_id, date) DO UPDATE SET balance_cents = excluded.balance_cents',
      accountId, today, bal - c,
    );
    setWithdraw('');
    reload();
  };

  const remove = () =>
    Alert.alert('Delete account?', 'Balances are deleted. Trades and money entries stay.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await db.runAsync('DELETE FROM account WHERE id = ?', accountId); router.back(); } },
    ]);

  return (
    <Screen>
      <Stack.Screen options={{ title: a.name }} />
      <Card>
        <T muted size={12}>{a.type.toUpperCase()}{a.firm ? ` · ${a.firm}` : ''} · {a.status.toUpperCase()}</T>
        <T size={32} bold>{fmtUsd(bal, { decimals: true })}</T>
        <T color={bal - a.start_cents >= 0 ? C.green : C.red}>{fmtUsd(bal - a.start_cents, { sign: true, decimals: true })} since start ({fmtUsd(a.start_cents)})</T>
        {a.type === 'challenge' ? (
          <View style={{ marginTop: 12, gap: 4 }}>
            <Row style={{ justifyContent: 'space-between' }}><T muted size={13}>Target {a.target_pct}%</T><T size={13}>{Math.round(prog * 100)}%</T></Row>
            <Bar value={prog} color={prog >= 1 ? C.green : C.accent} />
          </View>
        ) : null}
        {a.type !== 'personal' ? (
          <View style={{ marginTop: 12, gap: 4 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T muted size={13}>Today's loss vs limit</T>
              <T size={13} color={ddColor(dailyDd, a.daily_dd_pct)}>{dailyDd.toFixed(2)}% / {a.daily_dd_pct}%</T>
            </Row>
            <Row style={{ justifyContent: 'space-between' }}>
              <T muted size={13}>Max drawdown used</T>
              <T size={13} color={ddColor(maxDd, a.max_dd_pct)}>{maxDd.toFixed(2)}% / {a.max_dd_pct}%</T>
            </Row>
          </View>
        ) : null}
      </Card>

      {a.status === 'active' ? (
        <Card>
          <Field label={`Balance now (${prettyDate(today)})`} value={balance} onChangeText={setBalance} keyboardType="decimal-pad" placeholder={String(bal / 100)} />
          <Btn title="Save today's balance" onPress={saveBalance} />
        </Card>
      ) : null}

      {a.type === 'personal' && a.status === 'active' ? (
        <Card>
          <Field label="Withdraw to cash ($) — adds to Net Cash" value={withdraw} onChangeText={setWithdraw} keyboardType="decimal-pad" />
          <Btn kind="gold" title="Record withdrawal" onPress={doWithdraw} />
        </Card>
      ) : null}

      <Row>
        <Btn small title="+ Trade" onPress={() => router.push({ pathname: '/trade/new', params: { account: String(accountId) } })} style={{ flex: 1 }} />
        {a.type === 'funded' ? <Btn small kind="gold" title="+ Payout" onPress={() => router.push({ pathname: '/payout/new', params: { account: String(accountId) } })} style={{ flex: 1 }} /> : null}
      </Row>
      {a.status === 'active' ? (
        <Row>
          {a.type === 'challenge' ? <Btn small kind="ghost" title="✓ Passed → funded" onPress={markPassed} style={{ flex: 1 }} /> : null}
          <Btn small kind="ghost" title={a.type === 'challenge' ? '✗ Failed' : 'Close'} onPress={() => setStatus(a.type === 'challenge' ? 'failed' : 'closed')} style={{ flex: 1 }} />
        </Row>
      ) : (
        <Btn small kind="ghost" title="Reactivate" onPress={() => setStatus('active')} />
      )}

      <H2>Balance history</H2>
      <Card>
        {data.history.length === 0 ? <Empty>No balances yet.</Empty> : null}
        {data.history.map((h, i) => {
          const prev = data.history[i + 1]?.balance_cents ?? a.start_cents;
          const pnl = h.balance_cents - prev;
          return (
            <ListItem key={h.date} title={prettyDate(h.date)} subtitle={fmtUsd(h.balance_cents, { decimals: true })} right={fmtUsd(pnl, { sign: true })} rightColor={pnl > 0 ? C.green : pnl < 0 ? C.red : C.muted} />
          );
        })}
      </Card>

      <H2>Trades</H2>
      <Card>
        {data.trades.length === 0 ? <Empty>No trades on this account.</Empty> : null}
        {data.trades.map((t) => (
          <ListItem key={t.id} thumb={t.after_uri ?? t.before_uri} title={`${t.side === 'long' ? '▲' : '▼'} ${t.symbol}`} subtitle={`${prettyDate(t.date)} · ${t.setup}`} right={t.outcome === 'open' ? 'OPEN' : fmtUsd(t.pnl_cents, { sign: true })} rightColor={t.pnl_cents > 0 ? C.green : t.pnl_cents < 0 ? C.red : C.amber} onPress={() => router.push(`/trade/${t.id}`)} />
        ))}
      </Card>

      <Btn small kind="danger" title="Delete account" onPress={remove} />
    </Screen>
  );
}
