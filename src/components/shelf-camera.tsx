import type { CameraView } from 'expo-camera';
import { useRef, useState, type ReactNode } from 'react';
import { Image, useWindowDimensions, View } from 'react-native';

import { useBackButton } from '@/features/camera/use-back-button';
import type { Photo } from '@/features/evening/evening';
import { useEvening } from '@/features/evening/use-evening';
import { colors, radius } from '@/theme/tokens';
import { useWide } from '@/theme/use-wide';

import { Button } from './controls';
import { Shell } from './shell';
import { T } from './text';
import { Viewfinder } from './viewfinder';

export const PHOTO_NOTE = 'Foto dikirim ke AI Google untuk dihitung. Pastikan tidak ada orang di dalamnya.';

/** Take a photo of the shelf, look at it, then keep it or try again. */
export function ShelfCamera({ side }: { side: ReactNode }) {
  const evening = useEvening();
  const wide = useWide();
  const camera = useRef<CameraView>(null);
  const busy = useRef(false);
  const [ready, setReady] = useState(false);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const main = wide ? { minWidth: 220 } : { flex: 1 };
  useBackButton(true, () => photo ? setPhoto(null) : evening.closeCamera());

  const shoot = async () => {
    if (busy.current) return;
    if (!ready || !camera.current) return evening.say('Kameranya belum siap');
    busy.current = true;
    try {
      const { uri, width, height } = await camera.current.takePictureAsync({ quality: 0.7 });
      setPhoto({ uri, width, height });
      setReady(false);
    } catch {
      evening.say('Fotonya gagal diambil. Coba lagi');
    } finally {
      busy.current = false;
    }
  };

  if (photo) {
    return (
      <Shell
        role="staf"
        side={side}
        title="Semua rotinya kelihatan?"
        actions={
          <>
            <Button label="Pakai foto ini" onPress={() => void evening.usePhoto(photo)} style={main} />
            <Button kind="quiet" label="Foto ulang" onPress={() => setPhoto(null)} />
          </>
        }
      >
        <ShelfPhoto photo={photo} />
      </Shell>
    );
  }
  return (
    <Shell
      role="staf"
      side={side}
      title="Mundur sedikit, biar semua rak masuk"
      actions={
        <>
          {ready && <Button label="Ambil foto" onPress={shoot} style={main} />}
          <Button kind="quiet" label="Batal" onPress={() => evening.closeCamera()} />
        </>
      }
    >
      <Viewfinder label="Kamera etalase" camera={camera} onReady={() => setReady(true)} />
      <T kind="small">{PHOTO_NOTE}</T>
    </Shell>
  );
}

export function ShelfPhoto({ photo, note }: { photo: Photo; note?: string }) {
  const { height } = useWindowDimensions();
  return (
    <View style={{ gap: 8 }}>
      <Image
        source={{ uri: photo.uri }}
        alt="Foto etalase"
        resizeMode="contain"
        style={{ width: '100%', aspectRatio: photo.width / photo.height, maxHeight: height * (note ? 0.36 : 0.52), backgroundColor: colors.softDark, borderRadius: radius.card }}
      />
      {note && <T color={colors.muted}>{note}</T>}
    </View>
  );
}
