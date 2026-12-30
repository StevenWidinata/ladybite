import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, Stepper } from '@/components/controls';
import { PriceList } from '@/components/evening-parts';
import { Ink } from '@/components/ink';
import { Row } from '@/components/layout';
import { OrderList } from '@/components/order-list';
import { Shell } from '@/components/shell';
import { T } from '@/components/text';
import { rupiah, type Offer } from '@/features/evening/evening';
import { useEvening } from '@/features/evening/use-evening';
import { colors } from '@/theme/tokens';
import { useWide } from '@/theme/use-wide';

export default function CheapBread() {
  const evening = useEvening();
  const router = useRouter();
  const { offer, donation } = evening.s;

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
        {membersOnly && <T>Daftarnya gratis. Setelah itu kamu bisa lihat semua penawaran menjelang tutup.</T>}
        <PriceList large />
      </Shell>
    );
  }

  const order = () => {
    const placed = evening.placeOrder();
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
          label={evening.cartUnits ? `Pesan ${evening.cartUnits} roti, ${rupiah(evening.cartTotal)}` : 'Pilih jumlah dulu'}
          onPress={order}
          style={{ flexGrow: 1, maxWidth: 400 }}
        />
      }
    >
      {offer.type === 'pack' ? <Packs offer={offer} /> : <Breads offer={offer} />}
      <T color={colors.muted}>Ambil di toko sebelum pukul 21.00.</T>
    </Shell>
  );
}

function Packs({ offer }: { offer: Offer }) {
  const evening = useEvening();
  const wide = useWide();
  const left = Math.floor(evening.offerLeft / offer.perPack);
  const size = wide ? 128 : 88;
  return (
    <View>
      <View style={[s.bags, wide && { justifyContent: 'flex-start' }]}>
        {Array.from({ length: Math.min(left, 5) }, (_, i) => (
          <View key={i} style={{ marginHorizontal: -10, transform: [{ translateY: (i % 2) * 7 }, { rotate: `${[-3, 3, 0][i % 3]}deg` }] }}>
            <Ink name="bag" width={size} />
          </View>
        ))}
        {!left && <T color={colors.muted}>Sisa roti tidak cukup untuk satu paket.</T>}
      </View>
      <View style={s.price}>
        <T kind="display" size={wide ? 58 : 42}>{rupiah(offer.price)}</T>
        <T>isi {offer.perPack} roti, biasanya <Old value={offer.normalPrice} /></T>
      </View>
      <Row label="Berapa paket?" note={`Tinggal ${left}`}>
        <Stepper name="paket kejutan" value={evening.s.cart.pack ?? 0} onChange={(d) => evening.changeCart('pack', d)} />
      </Row>
    </View>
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
  bags: { flexDirection: 'row', justifyContent: 'center', paddingHorizontal: 10, paddingBottom: 18 },
  price: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 12 },
  bread: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8 },
});
