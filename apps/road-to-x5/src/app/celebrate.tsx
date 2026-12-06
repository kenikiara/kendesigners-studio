import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fmtUsd } from '@/lib/money';
import { Btn, Field, T } from '@/ui/kit';
import { C } from '@/ui/theme';

const { width: W, height: H } = Dimensions.get('window');
const COLORS = [C.gold, C.accent, C.green, '#F472B6', '#A78BFA', '#fff'];

function Confetti() {
  const pieces = useMemo(
    () => Array.from({ length: 70 }, (_, i) => ({
      x: Math.random() * W,
      size: 6 + Math.random() * 8,
      color: COLORS[i % COLORS.length],
      delay: Math.random() * 1200,
      drift: (Math.random() - 0.5) * 120,
      v: new Animated.Value(0),
    })),
    [],
  );
  useEffect(() => {
    pieces.forEach((p) =>
      Animated.loop(
        Animated.timing(p.v, { toValue: 1, duration: 2600 + Math.random() * 1500, delay: p.delay, easing: Easing.linear, useNativeDriver: true }),
      ).start(),
    );
  }, [pieces]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', inset: 0 }}>
      {pieces.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute', left: p.x, top: -20, width: p.size, height: p.size * 1.6, backgroundColor: p.color, borderRadius: 2,
            transform: [
              { translateY: p.v.interpolate({ inputRange: [0, 1], outputRange: [0, H + 40] }) },
              { translateX: p.v.interpolate({ inputRange: [0, 1], outputRange: [0, p.drift] }) },
              { rotate: p.v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${360 + i * 20}deg`] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}

export default function Celebrate() {
  const { amount } = useLocalSearchParams<{ amount: string }>();
  const cents = Number(amount);
  const db = useSQLiteContext();
  const [note, setNote] = useState('');
  const [goal, setGoal] = useState(0);
  const scale = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: true }).start();
    db.getFirstAsync<{ value: string }>("SELECT value FROM settings WHERE key = 'goal_cents'").then((r) => setGoal(Number(r?.value ?? 0)));
  }, [db, scale]);

  const done = async () => {
    if (note.trim()) await db.runAsync('UPDATE milestone SET note = ? WHERE amount_cents = ?', note.trim(), cents);
    router.back();
  };

  const final = goal > 0 && cents >= goal;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Confetti />
      <SafeAreaView style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 14 }}>
        <Animated.View style={{ alignItems: 'center', transform: [{ scale }] }}>
          <T size={64}>{final ? '🚙' : '🎉'}</T>
          <T size={16} bold color={C.gold}>MILESTONE REACHED</T>
          <T size={52} bold>{fmtUsd(cents)}</T>
          {goal > 0 ? <T muted>{Math.round((cents / goal) * 100)}% of the way to the X5</T> : null}
          {final ? <T size={20} bold color={C.green} style={{ marginTop: 8 }}>GO BUY THE CAR.</T> : null}
        </Animated.View>
        <Field label="How does this feel? (saved with the milestone)" value={note} onChangeText={setNote} multiline />
        <Btn kind="gold" title="📸 Take a celebration selfie" onPress={() => router.push({ pathname: '/selfie', params: { slot: 'milestone' } })} />
        <Btn title="Keep going" onPress={done} />
      </SafeAreaView>
    </View>
  );
}
