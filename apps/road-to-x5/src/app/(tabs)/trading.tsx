import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { listAccounts, type Trade } from '@/lib/db';
import { prettyDate } from '@/lib/dates';
import { challengeProgress, fmtUsd } from '@/lib/money';
import { useData } from '@/lib/useData';
import { Bar, Btn, Card, Empty, H1, H2, ListItem, Row, Screen, Segment, T } from '@/ui/kit';
import { C } from '@/ui/theme';

const TYPE_LABEL = { challenge: 'Challenge · 1-phase', funded: 'Funded', personal: 'Personal / Live' } as const;

export default function TradingScreen() {
  const [filter, setFilter] = useState<'all' | 'win' | 'loss' | 'open'>('all');
  const { data } = useData(async (db) => {
    const accounts = await listAccounts(db);
    const trades = await db.getAllAsync<Trade & { account_name: string | null }>(
      'SELECT t.*, a.name AS account_name FROM trade t LEFT JOIN account a ON a.id = t.account_id ORDER BY t.date DESC, t.id DESC LIMIT 200',
    );
    const closed = trades.filter((t) => t.outcome !== 'open');
    const wins = closed.filter((t) => t.outcome === 'win').length;
    const rs = closed.map((t) => Number(t.r_mult)).filter((r) => Number.isFinite(r) && r !== 0);
    return {
      accounts,
      trades,
      winRate: closed.length ? wins / closed.length : 0,
      avgR: rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : 0,
      plan: trades.length ? trades.filter((t) => t.followed_plan).length / trades.length : 1,
      total: closed.reduce((a, t) => a + t.pnl_cents, 0),
    };
  });
  if (!data) return <Screen>{null}</Screen>;
  const trades = filter === 'all' ? data.trades : data.trades.filter((t) => t.outcome === filter);

  return (
    <Screen>
      <H1>Trading</H1>

      <H2 right={<Btn small kind="ghost" title="+ Account" onPress={() => router.push('/account/new')} />}>Accounts</H2>
      {data.accounts.length === 0 ? <Card><Empty>Add a challenge, funded or personal account.</Empty></Card> : null}
      {data.accounts.map((a) => {
        const bal = a.latest_cents ?? a.start_cents;
        const pnlTotal = bal - a.start_cents;
        const prog = a.type === 'challenge' ? challengeProgress(a.start_cents, bal, a.target_pct) : null;
        return (
          <Pressable key={a.id} onPress={() => router.push(`/account/${a.id}`)}>
            <Card style={{ opacity: a.status === 'active' ? 1 : 0.55 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <T bold>{a.name}</T>
                  <T muted size={12}>{TYPE_LABEL[a.type]}{a.firm ? ` · ${a.firm}` : ''}{a.status !== 'active' ? ` · ${a.status.toUpperCase()}` : ''}</T>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <T bold>{fmtUsd(bal)}</T>
                  <T size={12} color={pnlTotal >= 0 ? C.green : C.red}>{fmtUsd(pnlTotal, { sign: true })}</T>
                </View>
              </Row>
              {prog != null ? (
                <View style={{ marginTop: 10 }}>
                  <Bar value={prog} color={prog >= 1 ? C.green : C.accent} />
                  <T muted size={12} style={{ marginTop: 4 }}>{Math.round(prog * 100)}% of {a.target_pct}% target</T>
                </View>
              ) : null}
            </Card>
          </Pressable>
        );
      })}

      <H2 right={<Row style={{ gap: 8 }}><Btn small kind="ghost" title="📊 Insights" onPress={() => router.push('/insights')} /><Btn small title="+ Trade" onPress={() => router.push('/trade/new')} /></Row>}>Journal</H2>
      <Card>
        <Row style={{ justifyContent: 'space-around' }}>
          <Stat label="Win rate" value={`${Math.round(data.winRate * 100)}%`} />
          <Stat label="Avg R" value={data.avgR.toFixed(2)} />
          <Stat label="Followed plan" value={`${Math.round(data.plan * 100)}%`} />
          <Stat label="Net P&L" value={fmtUsd(data.total)} color={data.total >= 0 ? C.green : C.red} />
        </Row>
      </Card>
      <Segment value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'win', label: 'Wins' }, { value: 'loss', label: 'Losses' }, { value: 'open', label: 'Open' }]} />
      <Card>
        {trades.length === 0 ? <Empty>No trades yet. Every trade gets a before & after chart.</Empty> : null}
        {trades.map((t) => (
          <ListItem
            key={t.id}
            thumb={t.after_uri ?? t.before_uri}
            title={`${t.side === 'long' ? '▲' : '▼'} ${t.symbol}${t.setup ? ` · ${t.setup}` : ''}`}
            subtitle={`${prettyDate(t.date)} · ${t.account_name ?? 'no account'}${t.followed_plan ? '' : ' · ⚠ broke plan'}`}
            right={t.outcome === 'open' ? 'OPEN' : fmtUsd(t.pnl_cents, { sign: true })}
            rightColor={t.outcome === 'open' ? C.amber : t.pnl_cents > 0 ? C.green : t.pnl_cents < 0 ? C.red : C.muted}
            onPress={() => router.push(`/trade/${t.id}`)}
          />
        ))}
      </Card>
    </Screen>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <T bold size={17} color={color}>{value}</T>
      <T muted size={11}>{label}</T>
    </View>
  );
}
