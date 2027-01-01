import '@/global.css';

import { Stack, useRouter, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/controls';
import { T } from '@/components/text';
import { onAlertTap } from '@/features/alerts/notify';
import { forgetEverything, useSavedEvening } from '@/features/evening/use-evening';
import { useAppFonts } from '@/theme/load-fonts';
import { colors, radius } from '@/theme/tokens';

/** Saved data survives a restart, so a broken evening needs a way out. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View role="alert" style={{ flex: 1, justifyContent: 'center', gap: 16, padding: 24, backgroundColor: colors.page }}>
      <T kind="title" role="heading" aria-level={1}>Aduh, layarnya rusak.</T>
      <T style={{ maxWidth: 440 }}>Coba buka lagi. Kalau masih rusak, hapus data di perangkat ini dan mulai dari awal. Riwayat malam ikut terhapus.</T>
      <Button label="Coba lagi" onPress={() => void retry()} style={{ alignSelf: 'flex-start', minWidth: 200 }} />
      <Button kind="quiet" label="Hapus data dan mulai ulang" onPress={() => void forgetEverything().then(retry)} style={{ alignSelf: 'flex-start' }} />
    </View>
  );
}

/** The same quiet page the browser shows first, so nothing jumps. */
function Opening() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <View style={{ width: '100%', maxWidth: 640, alignSelf: 'center', paddingTop: 72, paddingHorizontal: 16, gap: 8 }}>
        <T kind="brand">Ladybite</T>
        <T color={colors.muted}>Membuka toko…</T>
        <View style={{ marginTop: 16, height: 230, borderRadius: radius.card, backgroundColor: colors.white }} />
      </View>
    </View>
  );
}

export default function RootLayout() {
  const fonts = useAppFonts();
  const ready = useSavedEvening();
  const open = ready && fonts;
  const router = useRouter();
  useEffect(() => (open ? onAlertTap(() => router.navigate('/pembeli')) : undefined), [open, router]);
  if (!open) return fonts ? <Opening /> : null;
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, animation: 'none', title: 'Ladybite' }} />
    </>
  );
}
