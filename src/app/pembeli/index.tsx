import { useIsFocused, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AlertSwitch } from '@/components/alert-switch';
import { Button, Stepper } from '@/components/controls';
import { PriceList } from '@/components/evening-parts';
import { Ink } from '@/components/ink';
import { KumSays } from '@/components/kum-says';
import { OrderList } from '@/components/order-list';
import { Shell } from '@/components/shell';
import { SurpriseBox } from '@/components/surprise-box';
import { T } from '@/components/text';
import { rupiah, type Box, type Offer } from '@/features/evening/evening';
import { useEvening } from '@/features/evening/use-evening';
import { colors } from '@/theme/tokens';
import { useWide } from '@/theme/use-wide';

export default function CheapBread() {
  const evening = useEvening();
  const router = useRouter();
  const { offer, donation } = evening.s;
  const focused = useIsFocused();
  const { newOffer } = evening;
  useEffect(() => {
    if (focused && newOffer) evening.seeOffer();
  }, [focused, newOffer, evening]);

  if (!offer || !evening.offerIsVisible) {
    const membersOnly = evening.offerIsLive;
    const say = evening.closed ? 'Tokonya sudah tutup. Besok lagi, ya.'
      : offer?.status === 'habis' ? 'Yah, sudah habis malam ini.'
      : membersOnly ? 'Ada roti murah, tapi khusus pelanggan.'
      : donation ? 'Sisa rotinya sudah didonasikan.'
      : 'Belum ada roti murah. Coba lagi nanti malam.';
    return (
      <Shell
        role="pembeli"
        face="dek"
        say={say}
        side={<OrderList />}
        actions={membersOnly && <Button label="Daftar jadi pelanggan" onPress={() => evening.join()} style={{ flexGrow: 1, maxWidth: 400 }} />}
      >
        {offer?.status === 'habis' && (
          <KumSays
            lines={[
              `Yah, ${offer.type === 'pack' ? 'kotak' : 'roti'} malam ini sudah dijemput semua. Besok kami siapkan lagi untukmu, ya.`,
              'Kamu telat sedikit, tapi kami senang kamu datang. Sampai besok malam!',
            ]}
          />
        )}
        {membersOnly && <T>Daftarnya gratis. Setelah itu kamu bisa lihat semua penawaran menjelang tutup.</T>}
        <AlertSwitch />
        <PriceList large />
      </Shell>
    );
  }

  const picked = [...evening.s.cartBoxes].sort((a, b) => a - b);
  const label = !evening.cartUnits ? (offer.type === 'pack' ? 'Pilih kotak dulu' : 'Pilih jumlah dulu')
    : offer.type === 'pack' && picked.length === 1 ? `Pesan kotak ${picked[0]}, ${rupiah(evening.cartTotal)}`
    : offer.type === 'pack' ? `Pesan ${evening.s.cart.pack} kotak, ${rupiah(evening.cartTotal)}`
    : `Pesan ${evening.cartUnits} roti, ${rupiah(evening.cartTotal)}`;
  const order = async () => {
    const placed = await evening.submitOrder();
    if (placed) router.push(`/pembeli/pesanan/${placed.id}`);
  };
  return (
    <Shell
      role="pembeli"
      face="dek"
      say={offer.type === 'pack' ? 'Paket kejutan. Isinya rahasia.' : 'Roti malam ini, harganya turun.'}
      side={<><PriceList /><OrderList /></>}
      actions={
        <Button
          label={label}
          onPress={order}
          style={{ flexGrow: 1, maxWidth: 400 }}
        />
      }
    >
      <KumSays lines={['Selamat malam, orang baik! Roti kami sudah menunggu dijemput.', 'Roti pilihan hari ini sudah siap menemani malammu.']} />
      {offer.type === 'pack' ? <Packs offer={offer} /> : <Breads offer={offer} />}
      <T color={colors.muted}>Ambil di toko sebelum pukul 21.00.</T>
      <AlertSwitch />
    </Shell>
  );
}

function Packs({ offer }: { offer: Offer }) {
  const evening = useEvening();
  const wide = useWide();
  const boxes = evening.boxes;
  const left = boxes.filter((b) => b.status !== 'taken').length;
  return (
    <View style={{ gap: 16 }}>
      <T>Setiap kotak berisi {offer.perPack} roti pilihan hari ini. Jenisnya rahasia sampai kamu buka di toko. Pilih nomormu.</T>
      <View role="group" accessibilityLabel="Kotak kejutan" style={s.boxes}>
        {boxes.map((box) => <BoxChoice key={box.no} box={box} width={wide ? 116 : 86} />)}
      </View>
      {!left && <T color={colors.muted}>Sisa roti tidak cukup untuk satu kotak.</T>}
      <View style={s.price}>
        <T kind="display" size={wide ? 58 : 42}>{rupiah(offer.price)}</T>
        <T>per kotak, biasanya <Old value={offer.normalPrice} /></T>
      </View>
      {!!left && <T kind="small">Tinggal {left} kotak</T>}
    </View>
  );
}

function BoxChoice({ box, width }: { box: Box; width: number }) {
  const evening = useEvening();
  const taken = box.status === 'taken';
  const picked = box.status === 'picked';
  return (
    <Pressable
      role="checkbox"
      aria-checked={picked}
      aria-disabled={taken}
      disabled={taken}
      accessibilityLabel={`Kotak nomor ${box.no}${taken ? ', sudah diambil' : ''}`}
      onPress={() => evening.pickBox(box.no)}
      style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [
        s.box,
        !taken && (hovered || pressed) && { backgroundColor: colors.line },
        picked && s.boxPicked,
      ]}
    >
      <View style={taken && { opacity: 0.3 }}><SurpriseBox no={box.no} width={width} /></View>
      <T kind="strong" size={14} color={taken ? colors.muted : colors.ink}>
        {taken ? 'Sudah diambil' : picked ? 'Pilihanmu' : `Kotak ${box.no}`}
      </T>
    </Pressable>
  );
}

function Breads({ offer }: { offer: Offer }) {
  const evening = useEvening();
  const wide = useWide();
  return (
    <View>
      {offer.items.map((item) => {
        const p = evening.product(item.id);
        return (
          <View key={item.id} style={s.bread}>
            <Ink name={p.icon} width={wide ? 96 : 62} />
            <View style={{ flex: 1 }}>
              <T kind="strong">{p.name}</T>
              {p.description && <T kind="small">{p.description}</T>}
              <T kind="small">{rupiah(evening.discounted(p, offer.discount))} <Old value={p.price} /></T>
              <T kind="small">Sisa {item.left}</T>
            </View>
            <Stepper name={p.name} value={evening.s.cart[p.id] ?? 0} onChange={(d) => evening.changeCart(p.id, d)} />
          </View>
        );
      })}
    </View>
  );
}

const Old = ({ value }: { value: number }) => (
  <T kind="small" style={{ textDecorationLine: 'line-through' }}>{rupiah(value)}</T>
);

const s = StyleSheet.create({
  boxes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  box: {
    alignItems: 'center', gap: 2, paddingHorizontal: 6, paddingTop: 6, paddingBottom: 8, borderRadius: 3,
    borderWidth: 2, borderColor: 'transparent', backgroundColor: colors.soft,
  },
  boxPicked: { backgroundColor: colors.white, borderColor: colors.ink },
  price: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 12 },
  bread: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8 },
});
