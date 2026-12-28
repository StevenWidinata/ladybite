import { useEffect } from 'react';
import { View } from 'react-native';

import { Button, Check, Stepper } from '@/components/controls';
import { BreadRow, CasePhoto, Shelf } from '@/components/evening-parts';
import { Ink } from '@/components/ink';
import { Tally } from '@/components/layout';
import { Pickup } from '@/components/pickup';
import { ShelfCamera, ShelfPhoto } from '@/components/shelf-camera';
import { Shell } from '@/components/shell';
import { T } from '@/components/text';
import { useEvening } from '@/features/evening/use-evening';
import { colors } from '@/theme/tokens';
import { useWide } from '@/theme/use-wide';

export default function CountShelf() {
  const evening = useEvening();
  const wide = useWide();
  const { count, countedByHand, photo, offer, donation } = evening.s;
  const common = { role: 'staf', side: <Pickup /> } as const;
  const main = wide ? { minWidth: 220 } : { flex: 1 };
  const perShelf = wide ? 8 : 6;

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
          <CasePhoto perShelf={perShelf} />
          <View style={{ alignItems: 'flex-start', gap: 4 }}>
            <T color={colors.muted}>Tidak sedang di toko? Coba dengan etalase contoh di atas.</T>
            <Button kind="pale" label="Pakai foto contoh" onPress={() => evening.takePhoto()} />
          </View>
        </Shell>
      );
    case 'loading':
      return (
        <Shell {...common} face="mas" say="Tunggu, sedang saya hitung.">
          <Tally n={24} scale={0.85} />
        </Shell>
      );
    case 'failed':
      return (
        <Shell
          {...common}
          face="panik"
          say="Fotonya gelap. Rotinya tidak kelihatan."
          actions={
            <>
              <Button label="Hitung sendiri" onPress={() => evening.countByHand()} style={main} />
              <Button kind="quiet" label="Foto ulang" onPress={() => evening.takePhoto()} />
            </>
          }
        >
          <CasePhoto perShelf={perShelf} dark />
          <T>Foto ulang dengan lampu etalase menyala, atau isi jumlahnya sendiri.</T>
        </Shell>
      );
    case 'review':
      return (
        <Shell
          {...common}
          face="mas"
          say={photo ? 'Ini fotonya. Isi jumlahnya, ya.' : countedByHand ? 'Isi jumlahnya, ya.' : `Saya lihat ${evening.totalCount} roti. Betul?`}
          compact
          actions={<Button label={`Betul, ${evening.totalCount} roti`} onPress={() => evening.confirmCount()} style={main} />}
        >
          {photo && <ShelfPhoto photo={photo} note="Hitung otomatis belum dipasang, jadi hitung dari foto ini." />}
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
              <BreadRow product={p} large>{stepper}</BreadRow>
              <View style={{ marginLeft: 98, marginTop: -8 }}>{fit}</View>
            </View>
          );
        }
        return (
          <View key={p.id} style={{ width: 230 }}>
            <Ink name={p.icon} width={190} opacity={p.fit ? 1 : 0.3} />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <T kind="strong" style={{ flexShrink: 1 }}>{p.name}</T>
              {stepper}
            </View>
            {fit}
          </View>
        );
      })}
    </View>
  );
}
