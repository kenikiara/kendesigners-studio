import * as LocalAuthentication from 'expo-local-authentication';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, View } from 'react-native';
import { Btn, T } from './kit';
import { C } from './theme';

const RELOCK_AFTER_MS = 60_000;

/**
 * When "lock_enabled" is on, the app asks for fingerprint / face / phone PIN on open
 * and again after it has been in the background for more than a minute.
 */
export function LockGate({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [locked, setLocked] = useState(true);
  const leftAt = useRef<number | null>(null);

  const unlock = useCallback(async () => {
    const r = await LocalAuthentication.authenticateAsync({ promptMessage: 'Unlock Road to X5' });
    if (r.success) setLocked(false);
  }, []);

  useEffect(() => {
    db.getFirstAsync<{ value: string }>("SELECT value FROM settings WHERE key = 'lock_enabled'").then((r) => {
      const on = r?.value === '1';
      setEnabled(on);
      if (on) unlock();
      else setLocked(false);
    });
  }, [db, unlock]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', async (state) => {
      if (state === 'background') leftAt.current = Date.now();
      if (state === 'active' && leftAt.current && Date.now() - leftAt.current > RELOCK_AFTER_MS) {
        leftAt.current = null;
        const r = await db.getFirstAsync<{ value: string }>("SELECT value FROM settings WHERE key = 'lock_enabled'");
        if (r?.value === '1') {
          setLocked(true);
          unlock();
        }
      }
    });
    return () => sub.remove();
  }, [db, unlock]);

  if (enabled === null) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  return (
    <View style={{ flex: 1 }}>
      {children}
      {locked ? (
        <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 }}>
          <T size={56}>🔒</T>
          <T size={22} bold>Road to X5</T>
          <T muted style={{ textAlign: 'center' }}>Your accounts, money and photos are private.</T>
          <Btn title="Unlock" onPress={unlock} style={{ alignSelf: 'stretch' }} />
        </View>
      ) : null}
    </View>
  );
}

/** Returns an error message, or null when the phone can lock the app. */
export async function canUseLock(): Promise<string | null> {
  if (!(await LocalAuthentication.hasHardwareAsync())) return 'This phone has no biometric hardware.';
  const level = await LocalAuthentication.getEnrolledLevelAsync();
  if (level === LocalAuthentication.SecurityLevel.NONE) return 'Set up a screen lock (PIN or fingerprint) in Android settings first.';
  return null;
}

export async function confirmIdentity(prompt: string): Promise<boolean> {
  const r = await LocalAuthentication.authenticateAsync({ promptMessage: prompt });
  return r.success;
}
