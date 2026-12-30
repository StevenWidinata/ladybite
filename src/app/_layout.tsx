import '@/global.css';

import { Gantari_500Medium } from '@expo-google-fonts/gantari/500Medium';
import { Gantari_600SemiBold } from '@expo-google-fonts/gantari/600SemiBold';
import { Gantari_700Bold } from '@expo-google-fonts/gantari/700Bold';
import { LondrinaSolid_400Regular } from '@expo-google-fonts/londrina-solid/400Regular';
import { LondrinaSolid_900Black } from '@expo-google-fonts/londrina-solid/900Black';
import { useFonts } from 'expo-font';
import { Stack, useRouter, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/controls';
import { T } from '@/components/text';
import { onAlertTap } from '@/features/alerts/notify';
import { forgetEverything, useSavedEvening } from '@/features/evening/use-evening';
import { colors } from '@/theme/tokens';

/** Saved data survives a restart, so a broken evening needs a way out. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View role="alert" style={{ flex: 1, justifyContent: 'center', gap: 14, padding: 24, backgroundColor: colors.yellow }}>
      <T kind="display" size={36} role="heading" aria-level={1}>Aduh, layarnya rusak.</T>
      <T style={{ maxWidth: 440 }}>Coba buka lagi. Kalau masih rusak, hapus data di perangkat ini dan mulai dari awal. Riwayat malam ikut terhapus.</T>
      <Button label="Coba lagi" onPress={() => void retry()} style={{ alignSelf: 'flex-start', minWidth: 200 }} />
      <Button kind="quiet" label="Hapus data dan mulai ulang" onPress={() => void forgetEverything().then(retry)} style={{ alignSelf: 'flex-start' }} />
    </View>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Gantari_500Medium, Gantari_600SemiBold, Gantari_700Bold, LondrinaSolid_400Regular, LondrinaSolid_900Black,
  });
  const ready = useSavedEvening();
  const open = ready && (loaded || !!error);
  const router = useRouter();
  useEffect(() => (open ? onAlertTap(() => router.navigate('/pembeli')) : undefined), [open, router]);
  // A missing font is no reason to keep the shop waiting.
  if (!open) return null;
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, animation: 'none', title: 'Ladybite' }} />
    </>
  );
}
