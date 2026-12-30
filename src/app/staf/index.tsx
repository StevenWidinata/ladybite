import { useEffect } from 'react';
import { Image, View } from 'react-native';

import { Button, Check, Stepper } from '@/components/controls';
import { BreadRow, Shelf, useBreadPicture } from '@/components/evening-parts';
import { Ink } from '@/components/ink';
import { Pickup } from '@/components/pickup';
import { PHOTO_NOTE, ShelfCamera, ShelfPhoto } from '@/components/shelf-camera';
import { Shell } from '@/components/shell';
import { T } from '@/components/text';
import type { AgentErrorCode, PhotoProblem } from '@/features/agent/protocol';
import { pickPhoto, samplePhoto, sampleShelf } from '@/features/camera/photos';
import { useEvening } from '@/features/evening/use-evening';
import { colors } from '@/theme/tokens';
import { useWide } from '@/theme/use-wide';

const failures: Record<PhotoProblem | AgentErrorCode, { say: string; help: string }> = {
  dark: { say: 'Fotonya terlalu gelap.', help: 'Foto ulang dengan lampu etalase menyala, atau isi jumlahnya sendiri.' },
  blurry: { say: 'Fotonya buram.', help: 'Foto ulang sambil menahan HP tetap diam, atau isi jumlahnya sendiri.' },
  no_bread: { say: 'Rotinya mana, ya?', help: 'Pastikan rak rotinya masuk foto, atau isi jumlahnya sendiri.' },
  offline: { say: 'Fotonya tidak terkirim.', help: 'Server AI tidak bisa dihubungi. Cek internetmu, atau hitung sendiri dari foto ini.' },
  setup: { say: 'Saya belum siap menghitung.', help: 'Server AI belum siap. Hitung sendiri dari foto ini dulu.' },
  quota: { say: 'Antrean fotonya penuh.', help: 'Jatah gratis AI sedang penuh. Coba lagi sekitar satu menit, atau hitung sendiri.' },
  busy: { say: 'AI-nya sedang ramai.', help: 'Coba lagi sebentar, atau hitung sendiri dari foto ini.' },
  timeout: { say: 'Kelamaan, saya berhenti.', help: 'Coba lagi, atau hitung sendiri dari foto ini.' },
  invalid: { say: 'Hitungan saya kacau.', help: 'Jadi tidak saya pakai. Coba lagi, atau hitung sendiri dari foto ini.' },
};
const badPhoto = ['dark', 'blurry', 'no_bread'];

export default function CountShelf() {
  const evening = useEvening();
  const wide = useWide();
  const { count, countedBy, countError, unsure, others, photo, offer, donation } = evening.s;
  const common = { role: 'staf', side: <Pickup /> } as const;
  const main = wide ? { minWidth: 220 } : { flex: 1 };
  const use = async (find: () => ReturnType<typeof pickPhoto>) => {
    try {
      const chosen = await find();
      if (chosen) await evening.usePhoto(chosen);
    } catch {
      evening.say('Fotonya tidak bisa dibuka');
    }
  };

  useEffect(() => () => evening.closeCamera(), [evening]);

  if (evening.closed) {
    return (
      <Shell {...common} face="mas" say="Toko sudah tutup. Makasih, ya.">
        <T>Pesanan yang belum diambil masih bisa dicek lewat kodenya.</T>
      </Shell>
    );
  }
  switch (count) {
    case 'none':
      if (evening.s.camera === 'shelf') return <ShelfCamera {...common} />;
      return (
        <Shell
          {...common}
          face="mas"
          say="Foto dulu etalasenya, ya."
          actions={
            <>
              <Button label="Buka kamera" onPress={() => evening.openCamera('shelf')} style={main} />
              <Button kind="quiet" label="Hitung sendiri" onPress={() => evening.countByHand()} />
            </>
          }
        >
          <View style={{ width: '100%', aspectRatio: 940 / 480 }}>
            <Image source={sampleShelf} alt="Contoh foto etalase" resizeMode="contain" style={{ width: '100%', height: '100%' }} />
          </View>
          <View style={{ alignItems: 'flex-start', gap: 4 }}>
            <T color={colors.muted}>Tidak sedang di toko? Coba dengan etalase contoh di atas.</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
              <Button kind="pale" label="Pakai foto contoh" onPress={() => void use(() => samplePhoto(evening.s.photoFails))} />
              <Button kind="pale" label="Pilih dari galeri" onPress={() => void use(pickPhoto)} />
            </View>
            <T kind="small">{PHOTO_NOTE}</T>
          </View>
        </Shell>
      );
    case 'loading':
      return (
        <Shell
          {...common}
          face="mas"
          say="Tunggu, sedang saya hitung."
          compact
          actions={<Button kind="quiet" label="Hitung sendiri saja" onPress={() => evening.countByHand()} />}
        >
          {photo && <ShelfPhoto photo={photo} note="AI sedang menghitung roti di foto ini…" />}
        </Shell>
      );
    case 'failed': {
      const problem = countError ?? 'invalid';
      return (
        <Shell
          {...common}
          face="panik"
          say={failures[problem].say}
          compact
          actions={
            <>
              <Button label="Hitung sendiri" onPress={() => evening.countByHand()} style={main} />
              {badPhoto.includes(problem) || !photo
                ? <Button kind="quiet" label="Foto ulang" onPress={() => evening.retakePhoto()} />
                : <Button kind="quiet" label="Coba lagi" onPress={() => void evening.usePhoto(photo)} />}
            </>
          }
        >
          <T role="alert">{failures[problem].help}</T>
          {photo && <ShelfPhoto photo={photo} />}
        </Shell>
      );
    }
    case 'review':
      return (
        <Shell
          {...common}
          face="mas"
          say={countedBy === 'ai' && !evening.totalCount && others ? 'Saya tidak kenal roti ini.' : countedBy === 'ai' ? `Saya lihat ${evening.totalCount} roti. Betul?` : photo ? 'Ini fotonya. Isi jumlahnya, ya.' : 'Isi jumlahnya, ya.'}
          compact
          actions={
            <>
              <Button label={`Betul, ${evening.totalCount} roti`} onPress={() => evening.confirmCount()} style={main} />
              <Button kind="quiet" label="Foto ulang" onPress={() => evening.retakePhoto()} />
            </>
          }
        >
          {photo && <ShelfPhoto photo={photo} note={countedBy === 'ai' ? 'Dihitung AI dari foto ini. Cocokkan dulu dengan etalasenya.' : 'Hitung dari foto ini.'} />}
          {countedBy === 'ai' && (!!unsure.length || !!others) && (
            <View style={{ backgroundColor: colors.yellow, padding: 14, gap: 4 }}>
              {!!unsure.length && !!evening.totalCount && <T>Saya ragu dengan {unsure.map((id) => evening.product(id).name).join(', ')}. Tolong hitung lagi.</T>}
              {!!others && <T>Ada {others} roti yang tidak ada di daftar toko.</T>}
            </View>
          )}
          <Trays />
        </Shell>
      );
    case 'done':
      return (
        <Shell
          {...common}
          face="mas"
          say={`${evening.totalCount} roti, sudah pasti. Sisanya urusan Pak Kum.`}
          actions={!offer && !donation && <Button kind="quiet" label="Hitung ulang" onPress={() => evening.recount()} />}
        >
          <Shelf large />
        </Shell>
      );
  }
}

function Trays() {
  const evening = useEvening();
  const picture = useBreadPicture();
  const wide = useWide();
  return (
    <View style={wide ? { flexDirection: 'row', flexWrap: 'wrap', columnGap: 32, rowGap: 28 } : { gap: 6 }}>
      {evening.activeProducts.map((p) => {
        const stepper = <Stepper name={`jumlah ${p.name}`} value={p.count} onChange={(d) => evening.changeCount(p.id, d)} />;
        const fit = (
          <Check label="Masih layak" accessibilityLabel={`${p.name} masih layak`} checked={p.fit} onPress={() => evening.toggleFit(p.id)} />
        );
        if (!wide) {
          return (
            <View key={p.id}>
              <BreadRow product={p} note={evening.s.unsure.includes(p.id) ? 'Cek lagi' : undefined} large>{stepper}</BreadRow>
              <View style={{ marginLeft: picture + 14, marginTop: -8 }}>{fit}</View>
            </View>
          );
        }
        return (
          <View key={p.id} style={{ width: 230 }}>
            <Ink name={p.icon} width={190} opacity={p.fit ? 1 : 0.3} />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexShrink: 1 }}>
                <T kind="strong">{p.name}</T>
                {evening.s.unsure.includes(p.id) && <T kind="small">Cek lagi</T>}
              </View>
              {stepper}
            </View>
            {fit}
          </View>
        );
      })}
    </View>
  );
}
