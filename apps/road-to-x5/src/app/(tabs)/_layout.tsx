import { Tabs } from 'expo-router/js-tabs';
import { Text } from 'react-native';
import { C } from '@/ui/theme';

const icon = (glyph: string) =>
  function TabIcon({ focused }: { focused: boolean }) {
    return <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }}>{glyph}</Text>;
  };

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: C.card, borderTopColor: C.border },
        tabBarActiveTintColor: C.text,
        tabBarInactiveTintColor: C.faint,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: icon('🔥') }} />
      <Tabs.Screen name="trading" options={{ title: 'Trading', tabBarIcon: icon('📈') }} />
      <Tabs.Screen name="money" options={{ title: 'Money', tabBarIcon: icon('💵') }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress', tabBarIcon: icon('🚙') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: icon('⚙️') }} />
    </Tabs>
  );
}
