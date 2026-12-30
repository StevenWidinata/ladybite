import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export type Alert = { title: string; body: string };
export type AlertAccess = 'granted' | 'denied' | 'missing';

const CHANNEL = 'penawaran';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function askForAlerts(): Promise<AlertAccess> {
  // Android only asks once a channel exists.
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Roti murah', importance: Notifications.AndroidImportance.DEFAULT });
  }
  const { granted } = await Notifications.requestPermissionsAsync();
  return granted ? 'granted' : 'denied';
}

export async function showAlert({ title, body }: Alert) {
  await Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: Platform.OS === 'android' ? { channelId: CHANNEL } : null,
  });
}

/** Also runs when tapping an alert opened the app. */
export function onAlertTap(open: () => void) {
  if (Notifications.getLastNotificationResponse()) {
    Notifications.clearLastNotificationResponse();
    open();
  }
  const listener = Notifications.addNotificationResponseReceivedListener(() => {
    Notifications.clearLastNotificationResponse();
    open();
  });
  return () => listener.remove();
}
