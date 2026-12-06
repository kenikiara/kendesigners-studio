import { useState } from 'react';
import { View } from 'react-native';
import { listAccounts } from '@/lib/db';
import { groupTrades, maxDrawdown, profitFactor, weekdayOf, WEEKDAYS, type Group, type TradeLite } from '@/lib/insights';
import { fmtUsd } from '@/lib/money';
import { useData } from '@/lib/useData';
import { Bar, Card, Empty, H2, Row, Screen, Segment, T } from '@/ui/kit';
import { MiniChart } from '@/ui/MiniChart';
import { C } from '@/ui/theme';

const FEELINGS = ['😰 Anxious', '😟 Uneasy', '😐 Neutral', '🙂 Calm', '😎 Confident'];

export default function Insights() {
  const [accountId, setAccountId] = useState<string>('all');
  const { data } = useData(async (db) => {
    const accounts = await listAccounts(db);
    const trades = await db.getAllAsync<TradeLite & { account_id: number | null }>(
      'SELECT account_id, date, setup, symbol, outcome, pnl_cents, r_mult, feeling, followed_plan FROM trade ORDER BY date, id',
    );
    const balances = await db.getAllAsync<{ account_id: number; date: string; balance_cents: number }>('SELECT account_id, date, balance_cents FROM balance ORDER BY date');
    return { accounts, trades, balances };
  });
  if (!data) return <Screen>{null}</Screen>;

  const trades = accountId === 'all' ? data.trades : data.trades.filter((t) => String(t.account_id) === accountId);
  const closed = trades.filter((t) => t.outcome !== 'open');
  let run = 0;
  const cumulative = closed.map((t) => (run += t.pnl_cents));
  const pf = profitFactor(closed);
  const dd = maxDrawdown([0, ...cumulative]);
  const acc = data.accounts.find((a) => String(a.id) === accountId);
  const equity = acc ? [acc.start_cents, ...data.balances.filter((b) => b.account_id === acc.id).map((b) => b.balance_cents)] : null;

  const bySetup = groupTrades(closed, (t) => t.setup);
  const bySymbol = groupTrades(closed, (t) => t.symbol);
  const byDay = groupTrades(closed, (t) => weekdayOf(t.date)).sort((a, b) => WEEKDAYS.indexOf(a.key) - WEEKDAYS.indexOf(b.key));
  const byFeeling = groupTrades(closed, (t) => FEELINGS[t.feeling - 1] ?? '—');
  const byPlan = groupTrades(closed, (t) => (t.followed_plan ? '✓ Followed plan' : '✗ Broke plan'));

  return (
    <Screen>
      <Segment
        value={accountId}
        onChange={setAccountId}
        options={[{ value: 'all', label: 'All' }, ...data.accounts.slice(0, 3).map((a) => ({ value: String(a.id), label: a.name.slice(0, 12) }))]}
      />
      {closed.length === 0 && !equity ? <Card><Empty>Journal a few closed trades and insights appear here.</Empty></Card> : null}

      {closed.length ? (
        <Card>
          <T muted size={12} bold>CUMULATIVE P&L ({closed.length} closed trades)</T>
          <T size={26} bold color={run >= 0 ? C.green : C.red}>{fmtUsd(run, { sign: true })}</T>
          <View style={{ marginVertical: 12 }}><MiniChart values={cumulative} /></View>
          <Row style={{ justifyContent: 'space-between' }}>
            <Mini label="Win rate" v={`${Math.round((closed.filter((t) => t.outcome === 'win').length / closed.length) * 100)}%`} />
            <Mini label="Profit factor" v={pf == null ? '∞' : pf.toFixed(2)} />
            <Mini label="Max drawdown" v={fmtUsd(dd)} />
          </Row>
        </Card>
      ) : null}

      {equity && equity.length > 1 ? (
        <Card>
          <T muted size={12} bold>ACCOUNT BALANCE (each day you logged)</T>
          <View style={{ marginVertical: 12 }}><MiniChart values={equity.map((v) => v - equity[0])} /></View>
          <T muted size={12}>Start {fmtUsd(equity[0])} → now {fmtUsd(equity[equity.length - 1])}</T>
        </Card>
      ) : null}

      <GroupTable title="By setup (your playbook)" groups={bySetup} />
      <GroupTable title="Discipline" groups={byPlan} />
      <GroupTable title="By feeling before / during" groups={byFeeling} />
      <GroupTable title="By weekday" groups={byDay} />
      <GroupTable title="By instrument" groups={bySymbol} />
    </Screen>
  );
}

function Mini({ label, v }: { label: string; v: string }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <T bold>{v}</T>
      <T muted size={11}>{label}</T>
    </View>
  );
}

function GroupTable({ title, groups }: { title: string; groups: Group[] }) {
  if (!groups.length) return null;
  const maxAbs = Math.max(1, ...groups.map((g) => Math.abs(g.pnl)));
  return (
    <>
      <H2>{title}</H2>
      <Card style={{ gap: 12 }}>
        {groups.map((g) => (
          <View key={g.key} style={{ gap: 4 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T bold style={{ flex: 1 }}>{g.key}</T>
              <T bold color={g.pnl >= 0 ? C.green : C.red}>{fmtUsd(g.pnl, { sign: true })}</T>
            </Row>
            <Bar value={Math.abs(g.pnl) / maxAbs} color={g.pnl >= 0 ? C.green : C.red} height={6} />
            <T muted size={12}>{g.trades} trades · {Math.round(g.winRate * 100)}% wins{g.avgR != null ? ` · avg ${g.avgR.toFixed(2)}R` : ''}</T>
          </View>
        ))}
      </Card>
    </>
  );
}
