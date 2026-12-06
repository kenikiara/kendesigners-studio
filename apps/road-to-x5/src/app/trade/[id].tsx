import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, Image, Modal, Pressable, View } from 'react-native';
import type { Trade } from '@/lib/db';
import { prettyDate } from '@/lib/dates';
import { deleteFile } from '@/lib/files';
import { fmtUsd } from '@/lib/money';
import { useData } from '@/lib/useData';
import { Btn, Card, Empty, Row, Screen, T } from '@/ui/kit';
import { C } from '@/ui/theme';

const FEELINGS = ['😰', '😟', '😐', '🙂', '😎'];

export default function TradeDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const db = useSQLiteContext();
  const [zoom, setZoom] = useState<string | null>(null);
  const { data: t } = useData((d) => d.getFirstAsync<Trade & { account_name: string | null }>(
    'SELECT t.*, a.name AS account_name FROM trade t LEFT JOIN account a ON a.id = t.account_id WHERE t.id = ?', Number(id),
  ));
  if (t === undefined) return <Screen>{null}</Screen>;
  if (!t) return <Screen><Empty>Trade not found.</Empty></Screen>;

  const color = t.outcome === 'open' ? C.amber : t.pnl_cents > 0 ? C.green : t.pnl_cents < 0 ? C.red : C.muted;
  const remove = () =>
    Alert.alert('Delete trade?', 'Screenshots are deleted too.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        deleteFile(t.before_uri); deleteFile(t.after_uri);
        await db.runAsync('DELETE FROM trade WHERE id = ?', t.id);
        router.back();
      } },
    ]);

  return (
    <Screen>
      <Stack.Screen options={{ title: `${t.symbol} · ${prettyDate(t.date)}` }} />
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <View>
            <T size={22} bold>{t.side === 'long' ? '▲' : '▼'} {t.symbol}</T>
            <T muted>{t.account_name ?? 'No account'}{t.setup ? ` · ${t.setup}` : ''}</T>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <T size={22} bold color={color}>{t.outcome === 'open' ? 'OPEN' : fmtUsd(t.pnl_cents, { sign: true, decimals: true })}</T>
            {t.r_mult ? <T muted>{t.r_mult}R</T> : null}
          </View>
        </Row>
        <T muted size={13} style={{ marginTop: 8 }}>Entry {t.entry || '–'} · SL {t.sl || '–'} · TP {t.tp || '–'} · Risk {t.risk_pct || '–'}%</T>
        <T size={13} color={t.followed_plan ? C.green : C.red} style={{ marginTop: 4 }}>{t.followed_plan ? '✓ Followed plan' : '✗ Broke plan'}  ·  Feeling {FEELINGS[t.feeling - 1]}</T>
      </Card>

      <Row>
        {[['Before', t.before_uri], ['After', t.after_uri]].map(([label, uri]) => (
          <Pressable key={label} style={{ flex: 1 }} onPress={() => uri && setZoom(uri)}>
            <View style={{ aspectRatio: 4 / 3, borderRadius: 10, backgroundColor: C.card, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
              {uri ? <Image source={{ uri }} style={{ width: '100%', height: '100%' }} /> : <T muted>No {label?.toLowerCase()} chart</T>}
            </View>
            <T muted size={12} style={{ textAlign: 'center', marginTop: 4 }}>{label}</T>
          </Pressable>
        ))}
      </Row>

      <Section title="Why I took it" body={t.why} />
      <Section title="What I learned" body={t.lesson} />
      <Section title="End of the move?" body={t.end_of_move === 'yes' ? 'Yes' : t.end_of_move === 'no' ? 'No, still going' : 'Unsure'} />
      <Section title="Where are we now / expectation" body={t.expectation} />

      <Btn title="Update trade (new after chart, result…)" onPress={() => router.push({ pathname: '/trade/new', params: { id: String(t.id) } })} />
      <Btn small kind="danger" title="Delete trade" onPress={remove} />

      <Modal visible={!!zoom} transparent animationType="fade" onRequestClose={() => setZoom(null)}>
        <Pressable onPress={() => setZoom(null)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', justifyContent: 'center' }}>
          {zoom ? <Image source={{ uri: zoom }} style={{ width: '100%', height: '80%' }} resizeMode="contain" /> : null}
        </Pressable>
      </Modal>
    </Screen>
  );
}

function Section({ title, body }: { title: string; body: string }) {
  if (!body) return null;
  return (
    <Card>
      <T muted size={12} bold style={{ marginBottom: 6 }}>{title.toUpperCase()}</T>
      <T>{body}</T>
    </Card>
  );
}
