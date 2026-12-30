import { useEffect } from 'react';
import { ActivityIndicator, Image, View } from 'react-native';

import { Button, Check, Stepper } from '@/components/controls';
import { BreadRow, Shelf } from '@/components/evening-parts';
import { List, Note } from '@/components/layout';
import { Pickup } from '@/components/pickup';
import { PHOTO_NOTE, ShelfCamera, ShelfPhoto } from '@/components/shelf-camera';
import { Shell } from '@/components/shell';
import { T } from '@/components/text';
import type { AgentErrorCode, PhotoProblem } from '@/features/agent/protocol';
import { pickPhoto, samplePhoto, sampleShelf } from '@/features/camera/photos';
import { useEvening } from '@/features/evening/use-evening';
import { colors, radius } from '@/theme/tokens';
import { useWide } from '@/theme/use-wide';

const failures: Record<PhotoProblem | AgentErrorCode, { say: string; help: string }> = {
  dark: { say: 'Fotonya terlalu gelap.', help: 'Foto ulang dengan lampu etalase menyala, atau isi jumlahnya sendiri.' },
  blurry: { say: 'Fotonya buram.', help: 'Foto ulang sambil menahan HP tetap diam, atau isi jumlahnya sendiri.' },
  no_bread: { say: 'Tidak ada roti di foto.', help: 'Pastikan rak rotinya masuk foto, atau isi jumlahnya sendiri.' },
  offline: { say: 'Fotonya tidak terkirim.', help: 'Server AI tidak bisa dihubungi. Cek internetmu, atau hitung sendiri dari foto ini.' },
  setup: { say: 'AI belum siap menghitung.', help: 'Server AI belum siap. Hitung sendiri dari foto ini dulu.' },
  quota: { say: 'Jatah AI sedang penuh.', help: 'Jatah gratis AI sedang penuh. Coba lagi sekitar satu menit, atau hitung sendiri.' },
  busy: { say: 'AI-nya sedang ramai.', help: 'Coba lagi sebentar, atau hitung sendiri dari foto ini.' },
  timeout: { say: 'AI terlalu lama menjawab.', help: 'Coba lagi, atau hitung sendiri dari foto ini.' },
  invalid: { say: 'Hitungan AI tidak masuk akal.', help: 'Jadi tidak saya pakai. Coba lagi, atau hitung sendiri dari foto ini.' },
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
      <Shell {...common} title="Toko sudah tutup">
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
          title="Foto etalasenya"
          actions={
            <>
              <Button label="Buka kamera" onPress={() => evening.openCamera('shelf')} style={main} />
              <Button kind="pale" label="Hitung sendiri" onPress={() => evening.countByHand()} />
            </>
          }
        >
          <View style={{ width: '100%', aspectRatio: 940 / 480, backgroundColor: colors.white, borderRadius: radius.card, overflow: 'hidden' }}>
            <Image source={sampleShelf} alt="Contoh foto etalase" resizeMode="contain" style={{ width: '100%', height: '100%' }} />
          </View>
          <View style={{ alignItems: 'flex-start', gap: 4 }}>
            <T color={colors.muted}>Tidak sedang di toko? Coba dengan foto contoh ini.</T>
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
          title="Menghitung roti di foto"
          actions={<Button kind="pale" label="Hitung sendiri saja" onPress={() => evening.countByHand()} />}
        >
          {photo && <ShelfPhoto photo={photo} note="Biasanya 5 sampai 10 detik, kadang 20. Kamu tetap bisa membetulkan hasilnya." />}
          <ActivityIndicator color={colors.leaf} size="large" />
        </Shell>
      );
    case 'failed': {
      const problem = countError ?? 'invalid';
      return (
        <Shell
          {...common}
          title={failures[problem].say}
          actions={
            <>
              <Button label="Hitung sendiri" onPress={() => evening.countByHand()} style={main} />
              {badPhoto.includes(problem) || !photo
                ? <Button kind="pale" label="Foto ulang" onPress={() => evening.retakePhoto()} />
                : <Button kind="pale" label="Coba lagi" onPress={() => void evening.usePhoto(photo)} />}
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
          title={countedBy === 'ai' && !evening.totalCount && others ? 'AI tidak kenal roti ini' : countedBy === 'ai' ? `AI melihat ${evening.totalCount} roti. Betul?` : photo ? 'Isi jumlah dari foto' : 'Isi jumlah roti'}
          actions={
            <>
              <Button label={`Betul, ${evening.totalCount} roti`} onPress={() => evening.confirmCount()} style={main} />
              <Button kind="pale" label="Foto ulang" onPress={() => evening.retakePhoto()} />
            </>
          }
        >
          {photo && <ShelfPhoto photo={photo} note={countedBy === 'ai' ? 'Dihitung AI dari foto ini. Cocokkan dulu dengan etalasenya.' : 'Hitung dari foto ini.'} />}
          {countedBy === 'ai' && (!!unsure.length || !!others) && (
            <Note tone="look">
              {!!unsure.length && !!evening.totalCount && <T>Saya ragu dengan {unsure.map((id) => evening.product(id).name).join(', ')}. Tolong hitung lagi.</T>}
              {!!others && <T>Ada {others} roti yang tidak ada di daftar toko.</T>}
            </Note>
          )}
          <Trays />
        </Shell>
      );
    case 'done':
      return (
        <Shell
          {...common}
          title={`${evening.totalCount} roti sudah dihitung. ${afterCount(evening)}`}
          actions={!offer && !donation && <Button kind="quiet" label="Hitung ulang" onPress={() => evening.recount()} />}
        >
          <Shelf />
        </Shell>
      );
  }
}

/** What happens with the bread after the count, so staff know what to expect. */
function afterCount(evening: ReturnType<typeof useEvening>) {
  const { offer, donation, proposal } = evening.s;
  if (donation) return donation.status === 'diserahkan' ? 'Donasinya sudah dijemput.' : 'Donasinya dijemput pukul 21.15.';
  if (offer?.status === 'live') return 'Penawarannya sudah tayang, tunggu pesanan masuk.';
  if (offer?.status === 'habis') return 'Penawarannya sudah habis terjual.';
  if (evening.closed) return 'Toko sudah tutup.';
  if (proposal) return 'Usulan Pak Kum menunggu ACC pemilik.';
  if (!evening.atRisk) return 'Semua roti kemungkinan laku.';
  return 'Pak Kum menyiapkan usulannya.';
}

function Trays() {
  const evening = useEvening();
  return (
    <List>
      {evening.activeProducts.map((p) => (
        <View key={p.id} style={{ gap: 4 }}>
          <BreadRow product={p} faded={!p.fit} note={evening.s.unsure.includes(p.id) ? <T kind="label" color={colors.amberText}>Cek lagi</T> : undefined}>
            <Stepper name={`jumlah ${p.name}`} value={p.count} onChange={(d) => evening.changeCount(p.id, d)} />
          </BreadRow>
          <Check label="Masih layak dijual" accessibilityLabel={`${p.name} masih layak`} checked={p.fit} onPress={() => evening.toggleFit(p.id)} />
        </View>
      ))}
    </List>
  );
}
