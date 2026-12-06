import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const CHANNEL = 'reminders';

interface Reminder {
  hour: number;
  minute: number;
  title: string;
  body: string;
}

export const REMINDERS: Reminder[] = [
  { hour: 7, minute: 0, title: '😀 Lock in', body: 'Morning smile selfie. Day starts now.' },
  { hour: 10, minute: 0, title: '💧 Water', body: 'Drink some water. Tap +1 in the app.' },
  { hour: 12, minute: 30, title: '💧 Water', body: 'Halfway through the day. Keep sipping.' },
  { hour: 15, minute: 0, title: '💧 Water', body: 'Is the bottle getting empty?' },
  { hour: 17, minute: 30, title: '🏋️ Body', body: 'Gym or home workout today?' },
  { hour: 18, minute: 0, title: '💧 Water', body: 'Finish that bottle.' },
  { hour: 20, minute: 0, title: '📓 Journal', body: 'Log your trades and update account balances.' },
  { hour: 21, minute: 30, title: '😁 End of day', body: 'Evening smile selfie to count today as a Success Day.' },
];

/** Ask permission and (re)schedule all daily reminders. Returns false if permission was denied. */
export async function enableReminders(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Daily reminders',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return false;

  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const r of REMINDERS) {
    await Notifications.scheduleNotificationAsync({
      content: { title: r.title, body: r.body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: r.hour, minute: r.minute, channelId: CHANNEL },
    });
  }
  return true;
}

export async function disableReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
