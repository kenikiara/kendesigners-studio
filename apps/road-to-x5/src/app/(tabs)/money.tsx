import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, Image, Linking, Modal, Pressable, View } from 'react-native';
import type { LedgerEntry, Payout } from '@/lib/db';
import { addDays, prettyDate, ymd } from '@/lib/dates';
import { deleteFile } from '@/lib/files';
import { fmtKes, fmtUsd } from '@/lib/money';
import { loadGoal } from '@/lib/summary';
import { useData } from '@/lib/useData';
import { Btn, Card, Empty, H1, ListItem, Row, Screen, Segment, T } from '@/ui/kit';
import { C } from '@/ui/theme';

type Tab = 'ledger' | 'payouts' | 'certs';

export default function MoneyScreen() {
  const db = useSQLiteContext();
  const [tab, setTab] = useState<Tab>('ledger');
  const [zoom, setZoom] = useState<string | null>(null);
  const { data, reload } = useData(async (d) => {
    const goal = await loadGoal(d);
    const month = ymd().slice(0, 7);
    const ledger = await d.getAllAsync<LedgerEntry>('SELECT * FROM ledger ORDER BY date DESC, id DESC LIMIT 300');
    const payouts = await d.getAllAsync<Payout>('SELECT p.*, a.name AS account_name FROM payout p LEFT JOIN account a ON a.id = p.account_id ORDER BY p.date DESC, p.id DESC');
    const sumSince = (since: string) => payouts.filter((p) => p.date >= since).reduce((s, p) => s + p.amount_cents, 0);
    const today = ymd();
    const inMonth = ledger.filter((l) => l.date.startsWith(month));
    const total = (t: string) => inMonth.filter((l) => l.type === t).reduce((s, l) => s + l.amount_cents, 0);
    return {
      goal, ledger, payouts,
      month: { income: total('income'), expense: total('expense'), reinvest: total('reinvest') },
      payoutReport: [
        { label: '7 days', v: sumSince(addDays(today, -7)) },
        { label: '30 days', v: sumSince(addDays(today, -30)) },
        { label: '60 days', v: sumSince(addDays(today, -60)) },
        { label: '90 days', v: sumSince(addDays(today, -90)) },
        { label: 'All time', v: sumSince('0000-00-00') },
      ],
    };
  });
  if (!data) return <Screen>{null}</Screen>;

  const removeEntry = (l: LedgerEntry) =>
    Alert.alert('Delete entry?', `${l.category} ${fmtUsd(l.amount_cents)}${l.payout_id ? '\nThe linked payout and certificate are deleted too.' : ''}`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        if (l.payout_id) {
          const p = await db.getFirstAsync<{ cert_uri: string | null }>('SELECT cert_uri FROM payout WHERE id = ?', l.payout_id);
          deleteFile(p?.cert_uri);
          await db.runAsync('DELETE FROM payout WHERE id = ?', l.payout_id);
        }
        await db.runAsync('DELETE FROM ledger WHERE id = ?', l.id);
        reload();
      } },
    ]);

  const openCert = (uri: string) => (uri.endsWith('.pdf') ? Linking.openURL(uri).catch(() => Alert.alert('No PDF viewer found')) : setZoom(uri));
  const sign = { income: '+', expense: '−', reinvest: '−', adjust: '' } as const;
  const color = { income: C.green, expense: C.red, reinvest: C.amber, adjust: C.muted } as const;

  return (
    <Screen>
      <H1>Money</H1>
      <Card>
        <T muted size={12} bold>NET CASH</T>
        <T size={30} bold>{fmtUsd(data.goal.netCents)}</T>
        <T muted>{fmtKes(data.goal.netCents, data.goal.kesRate)} · still {fmtUsd(Math.max(0, data.goal.goalCents - data.goal.netCents))} to go</T>
        <Row style={{ justifyContent: 'space-between', marginTop: 12 }}>
          <MiniStat label="In this month" v={data.month.income} c={C.green} />
          <MiniStat label="Spent" v={data.month.expense} c={C.red} />
          <MiniStat label="Reinvested" v={data.month.reinvest} c={C.amber} />
        </Row>
      </Card>
      <Row>
        <Btn small kind="gold" title="+ Payout" onPress={() => router.push('/payout/new')} style={{ flex: 1 }} />
        <Btn small title="+ Income" onPress={() => router.push({ pathname: '/ledger/new', params: { type: 'income' } })} style={{ flex: 1 }} />
        <Btn small kind="ghost" title="+ Expense" onPress={() => router.push({ pathname: '/ledger/new', params: { type: 'expense' } })} style={{ flex: 1 }} />
      </Row>

      <Segment value={tab} onChange={setTab} options={[{ value: 'ledger', label: 'Ledger' }, { value: 'payouts', label: 'Payouts' }, { value: 'certs', label: 'Certificates' }]} />

      {tab === 'ledger' ? (
        <Card>
          {data.ledger.length === 0 ? <Empty>Nothing yet. Tip: add “Adjust → Starting cash” for savings you already have.</Empty> : null}
          {data.ledger.map((l) => (
            <Pressable key={l.id} onLongPress={() => removeEntry(l)}>
              <ListItem title={l.category} subtitle={`${prettyDate(l.date)}${l.note ? ` · ${l.note}` : ''}`} right={`${sign[l.type]}${fmtUsd(Math.abs(l.amount_cents) * (l.type === 'adjust' && l.amount_cents < 0 ? -1 : 1))}`} rightColor={color[l.type]} />
            </Pressable>
          ))}
          {data.ledger.length ? <T muted size={11} style={{ marginTop: 8, textAlign: 'center' }}>Long-press an entry to delete it</T> : null}
        </Card>
      ) : null}

      {tab === 'payouts' ? (
        <>
          <Card>
            <T muted size={12} bold style={{ marginBottom: 6 }}>PAYOUT INCOME</T>
            {data.payoutReport.map((r) => (
              <Row key={r.label} style={{ justifyContent: 'space-between', paddingVertical: 3 }}><T muted>{r.label}</T><T bold>{fmtUsd(r.v)}</T></Row>
            ))}
          </Card>
          <Card>
            {data.payouts.length === 0 ? <Empty>No payouts yet. The first one is coming.</Empty> : null}
            {data.payouts.map((p) => (
              <ListItem key={p.id} title={fmtUsd(p.amount_cents, { decimals: true })} subtitle={`${prettyDate(p.date)} · ${p.account_name ?? '—'} · ${p.method}`} right={p.cert_uri ? '📜' : ''} onPress={p.cert_uri ? () => openCert(p.cert_uri!) : undefined} />
            ))}
          </Card>
        </>
      ) : null}

      {tab === 'certs' ? (
        <Row style={{ flexWrap: 'wrap', gap: 10 }}>
          {data.payouts.filter((p) => p.cert_uri).length === 0 ? <Empty>Certificates you attach to payouts appear here.</Empty> : null}
          {data.payouts.filter((p) => p.cert_uri).map((p) => (
            <Pressable key={p.id} onPress={() => openCert(p.cert_uri!)} style={{ width: '48%' }}>
              <View style={{ aspectRatio: 1.3, borderRadius: 10, backgroundColor: C.card, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.gold }}>
                {p.cert_uri!.endsWith('.pdf') ? <T size={36}>📄</T> : <Image source={{ uri: p.cert_uri! }} style={{ width: '100%', height: '100%' }} />}
              </View>
              <T size={13} bold style={{ marginTop: 4 }}>{fmtUsd(p.amount_cents)}</T>
              <T size={11} muted>{prettyDate(p.date)} · {p.account_name ?? ''}</T>
            </Pressable>
          ))}
        </Row>
      ) : null}

      <Modal visible={!!zoom} transparent animationType="fade" onRequestClose={() => setZoom(null)}>
        <Pressable onPress={() => setZoom(null)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', justifyContent: 'center' }}>
          {zoom ? <Image source={{ uri: zoom }} style={{ width: '100%', height: '80%' }} resizeMode="contain" /> : null}
        </Pressable>
      </Modal>
    </Screen>
  );
}

function MiniStat({ label, v, c }: { label: string; v: number; c: string }) {
  return (
    <View>
      <T bold color={c}>{fmtUsd(v)}</T>
      <T muted size={11}>{label}</T>
    </View>
  );
}
