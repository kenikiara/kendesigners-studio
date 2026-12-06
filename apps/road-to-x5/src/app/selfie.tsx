import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ymd } from '@/lib/dates';
import { deleteFile, saveImage } from '@/lib/files';
import { Btn, Row, T } from '@/ui/kit';
import { C } from '@/ui/theme';

const MOODS = ['😞', '😐', '🙂', '😀', '🤩'];

/**
 * Live front-camera selfie. The gallery is intentionally not offered:
 * a day only counts when the smile is taken right now, from this phone.
 */
export default function SelfieScreen() {
  const { slot = 'morning' } = useLocalSearchParams<{ slot?: 'morning' | 'evening' | 'milestone' }>();
  const db = useSQLiteContext();
  const cam = useRef<CameraView>(null);
  const [perm, requestPerm] = useCameraPermissions();
  const [shot, setShot] = useState<string | null>(null);
  const [mood, setMood] = useState(4);
  const [busy, setBusy] = useState(false);

  if (!perm) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  if (!perm.granted) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, padding: 24, justifyContent: 'center', gap: 16 }}>
        <T size={22} bold>Camera needed</T>
        <T muted>The smile selfie must be taken live from the app, so it needs the front camera.</T>
        <Btn title="Allow camera" onPress={requestPerm} />
        <Btn kind="ghost" title="Not now" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  const take = async () => {
    if (!cam.current || busy) return;
    setBusy(true);
    try {
      const pic = await cam.current.takePictureAsync({ quality: 0.8 });
      setShot(pic.uri);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!shot) return;
    setBusy(true);
    const uri = await saveImage(shot, 'selfies');
    const today = ymd();
    if (slot !== 'milestone') {
      const old = await db.getFirstAsync<{ uri: string }>('SELECT uri FROM selfie WHERE date = ? AND slot = ?', today, slot);
      deleteFile(old?.uri);
      await db.runAsync('DELETE FROM selfie WHERE date = ? AND slot = ?', today, slot);
    }
    await db.runAsync('INSERT INTO selfie(date, slot, uri, mood, taken_at) VALUES (?, ?, ?, ?, ?)', today, slot, uri, mood, new Date().toISOString());
    router.back();
  };

  const title = slot === 'evening' ? 'End of day. Smile 😁' : slot === 'milestone' ? 'Celebrate this 🎉' : 'Lock in. Smile 😀';

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      {shot ? (
        <Image source={{ uri: shot }} style={{ flex: 1 }} />
      ) : (
        <CameraView ref={cam} style={{ flex: 1 }} facing="front" mirror />
      )}
      <SafeAreaView edges={['top']} style={{ position: 'absolute', top: 0, left: 0, right: 0, padding: 16 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Pressable onPress={() => router.back()}><Text style={{ color: '#fff', fontSize: 28 }}>✕</Text></Pressable>
          <Text style={{ color: '#fff', fontSize: 18, fontWeight: '800' }}>{title}</Text>
          <View style={{ width: 28 }} />
        </Row>
      </SafeAreaView>
      <SafeAreaView edges={['bottom']} style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: 20, gap: 14, backgroundColor: 'rgba(0,0,0,0.45)' }}>
        {shot ? (
          <>
            <T bold style={{ textAlign: 'center' }}>How do you feel?</T>
            <Row style={{ justifyContent: 'center' }}>
              {MOODS.map((m, i) => (
                <Pressable key={m} onPress={() => setMood(i + 1)} style={{ padding: 6, borderRadius: 30, backgroundColor: mood === i + 1 ? C.accent : 'transparent' }}>
                  <Text style={{ fontSize: 30 }}>{m}</Text>
                </Pressable>
              ))}
            </Row>
            <Row>
              <Btn kind="ghost" title="Retake" onPress={() => setShot(null)} style={{ flex: 1 }} />
              <Btn title={busy ? 'Saving…' : 'Save'} onPress={save} disabled={busy} style={{ flex: 2 }} />
            </Row>
          </>
        ) : (
          <View style={{ alignItems: 'center' }}>
            <Pressable onPress={take} style={{ width: 78, height: 78, borderRadius: 39, borderWidth: 5, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
              {busy ? <ActivityIndicator color="#fff" /> : <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff' }} />}
            </Pressable>
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}
