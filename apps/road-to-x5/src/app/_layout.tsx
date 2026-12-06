import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Suspense } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DB_NAME, migrate } from '@/lib/db';
import '@/lib/notifications';
import { LockGate } from '@/ui/LockGate';
import { C } from '@/ui/theme';

function Loading() {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color={C.accent} />
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Suspense fallback={<Loading />}>
        <SQLiteProvider databaseName={DB_NAME} onInit={migrate} useSuspense>
          <LockGate>
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: C.bg },
              headerTintColor: C.text,
              headerShadowVisible: false,
              contentStyle: { backgroundColor: C.bg },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="selfie" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
            <Stack.Screen name="celebrate" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
            <Stack.Screen name="account/new" options={{ title: 'New account', presentation: 'modal' }} />
            <Stack.Screen name="account/[id]" options={{ title: 'Account' }} />
            <Stack.Screen name="trade/new" options={{ title: 'Trade journal' }} />
            <Stack.Screen name="trade/[id]" options={{ title: 'Trade' }} />
            <Stack.Screen name="payout/new" options={{ title: 'Log payout', presentation: 'modal' }} />
            <Stack.Screen name="ledger/new" options={{ title: 'Money entry', presentation: 'modal' }} />
            <Stack.Screen name="insights" options={{ title: 'Trading insights' }} />
          </Stack>
          </LockGate>
        </SQLiteProvider>
      </Suspense>
    </SafeAreaProvider>
  );
}
