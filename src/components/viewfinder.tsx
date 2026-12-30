import { CameraView } from 'expo-camera';
import { useIsFocused } from 'expo-router';
import { useEffect, useState, type Ref } from 'react';
import { Linking, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

import { loadQrDecoder } from '@/features/camera/qr-decoder';
import { useCameraAccess, type CameraAccess } from '@/features/camera/use-camera-access';
import { colors, radius } from '@/theme/tokens';

import { Button } from './controls';
import { T } from './text';

const problems: Record<Exclude<CameraAccess, 'asking' | 'ready'>, string> = {
  denied: Platform.OS === 'web'
    ? 'Kamera belum diizinkan. Buka izin situs di bar alamat browser, izinkan kamera, lalu coba lagi.'
    : 'Kamera belum diizinkan. Tekan coba lagi, lalu pilih izinkan.',
  blocked: 'Izin kamera dimatikan. Nyalakan dari pengaturan HP, lalu kembali ke sini.',
  missing: 'Perangkat ini tidak punya kamera.',
  insecure: 'Browser hanya membuka kamera lewat https atau localhost.',
  broken: 'Kameranya tidak mau terbuka. Tutup aplikasi lain yang memakai kamera, lalu coba lagi.',
};

type Props = {
  label: string;
  camera?: Ref<CameraView>;
  onReady?: () => void;
  /** Turns the viewfinder into a QR scanner. */
  onCode?: (data: string) => void;
};

const qrOnly = { barcodeTypes: ['qr' as const] };

/** Live camera picture, or what to do when there is none. */
export function Viewfinder({ label, camera, onReady, onCode }: Props) {
  const { access, ask, fail } = useCameraAccess();
  const focused = useIsFocused();
  const { height } = useWindowDimensions();
  const [torch, setTorch] = useState(false);
  const scans = !!onCode;
  const [decoderLoaded, setDecoderLoaded] = useState(false);
  const live = access === 'ready' && focused && (!scans || decoderLoaded);

  useEffect(() => {
    // If this fails, expo-camera still tries its own copy.
    if (scans) loadQrDecoder().catch(() => {}).then(() => setDecoderLoaded(true));
  }, [scans]);

  if (access !== 'ready' && access !== 'asking') {
    return (
      <View role="alert" style={s.problem}>
        <T>{problems[access]}</T>
        {access === 'blocked' && <Button kind="pale" label="Buka pengaturan" onPress={() => Linking.openSettings()} />}
        {access !== 'missing' && access !== 'insecure' && <Button kind="pale" label="Coba lagi" onPress={ask} />}
      </View>
    );
  }
  return (
    <View style={{ gap: 6 }}>
      <View role="img" accessibilityLabel={label} style={[s.frame, { height: Math.min(onCode ? 300 : 440, height * 0.52) }]}>
        {/* Only one camera can run, so a screen in the background gives it back. */}
        {live && (
          <CameraView
            ref={camera}
            style={StyleSheet.absoluteFill}
            facing="back"
            animateShutter={false}
            enableTorch={torch}
            onCameraReady={onReady}
            onMountError={fail}
            barcodeScannerSettings={onCode && qrOnly}
            onBarcodeScanned={onCode && (({ data }) => onCode(data))}
          />
        )}
        {!live && <T color={colors.white}>Membuka kamera…</T>}
      </View>
      {Platform.OS !== 'web' && access === 'ready' && (
        <Button kind="quiet" label={torch ? 'Matikan lampu' : 'Nyalakan lampu'} onPress={() => setTorch(!torch)} style={{ alignSelf: 'flex-start', marginLeft: -12 }} />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  frame: { backgroundColor: colors.ink, overflow: 'hidden', borderRadius: radius.card, alignItems: 'center', justifyContent: 'center', width: '100%' },
  problem: { backgroundColor: colors.white, borderRadius: radius.card, padding: 16, gap: 12 },
});
