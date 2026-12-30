import { Linking } from 'react-native';

/** Finds the payment page and opens it outside the app. */
export async function openPayment(find: () => Promise<string | undefined>) {
  const url = await find();
  if (url) await Linking.openURL(url);
}
