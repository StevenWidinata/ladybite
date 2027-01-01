import { useIsFocused, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AlertSwitch } from '@/components/alert-switch';
import { Button, Stepper } from '@/components/controls';
import { BreadRow, PriceList } from '@/components/evening-parts';
import { KumPicture } from '@/components/kum';
import { List, Note } from '@/components/layout';
import { OrderList } from '@/components/order-list';
import { Shell } from '@/components/shell';
import { SurpriseBox } from '@/components/surprise-box';
import { T } from '@/components/text';
import { rupiah, type Box, type Offer } from '@/features/evening/evening';
import { useEvening } from '@/features/evening/use-evening';
import { colors, radius } from '@/theme/tokens';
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
    const say = evening.closed ? 'Toko sudah tutup. Besok lagi, ya'
      : offer?.status === 'habis' ? 'Roti murah malam ini sudah habis'
      : membersOnly ? 'Ada roti murah khusus pelanggan'
      : donation ? 'Roti malam ini sudah dibagikan untuk yang membutuhkan'
      : 'Belum ada roti murah malam ini';
    return (
      <Shell
        role="pembeli"
        title={say}
        side={<OrderList />}
        actions={membersOnly && <Button label="Daftar jadi pelanggan" onPress={() => evening.join()} style={{ flexGrow: 1, maxWidth: 400 }} />}
      >
        {offer?.status === 'habis' && (
          <Note><KumPicture face="dek" /><T style={{ textAlign: 'center' }}>Semua {offer.type === 'pack' ? 'kotak' : 'roti'} sudah ada yang menjemput. Nyalakan kabar di bawah supaya besok kamu lebih dulu tahu.</T></Note>
        )}
        {membersOnly && <T>Daftarnya gratis. Setelah itu kamu bisa lihat semua penawaran menjelang tutup.</T>}
        <AlertSwitch />
        <PriceList />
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
      title={offer.type === 'pack' ? 'Paket kejutan malam ini' : 'Roti malam ini, harganya turun'}
      side={<><PriceList /><OrderList /></>}
      actions={
        <Button
          label={label}
          onPress={order}
          style={{ flexGrow: 1, maxWidth: 400 }}
        />
      }
    >
      {offer.type === 'pack' ? <Packs offer={offer} /> : <Breads offer={offer} />}
      <T>Ambil di toko sebelum pukul 21.00.</T>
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
      <View>
        <T kind="title" color={colors.leafDark}>{rupiah(offer.price)} per kotak</T>
        <T>Biasanya <Old value={offer.normalPrice} />{!!left && `, tinggal ${left} kotak`}</T>
      </View>
      <T>Isinya {offer.perPack} roti pilihan hari ini. Isi tiap kotak rahasia sampai kamu buka di toko. Pilih nomormu.</T>
      <Note>
        <T>Bisa berisi {listed(evening.mayContain)}.</T>
        <T kind="strong">Punya alergi? Tanya staf dulu sebelum memesan.</T>
      </Note>
      <View role="group" accessibilityLabel="Kotak kejutan" style={s.boxes}>
        {boxes.map((box) => <BoxChoice key={box.no} box={box} width={wide ? 104 : 84} />)}
      </View>
      {!left && <T color={colors.muted}>Sisa roti tidak cukup untuk satu kotak.</T>}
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
        !taken && (hovered || pressed) && { backgroundColor: colors.soft },
        picked && s.boxPicked,
      ]}
    >
      <SurpriseBox no={box.no} width={width} faded={taken} />
      <T kind="label" color={taken ? colors.muted : colors.ink}>
        {taken ? 'Sudah diambil' : picked ? 'Pilihanmu' : `Kotak ${box.no}`}
      </T>
    </Pressable>
  );
}

function Breads({ offer }: { offer: Offer }) {
  const evening = useEvening();
  return (
    <List>
      {offer.items.map((item) => {
        const p = evening.product(item.id);
        return (
          <BreadRow
            key={item.id}
            product={p}
            note={(
              <>
                {p.description && <T kind="small">{p.description}</T>}
                <T kind="label" color={colors.leafDark}>{rupiah(evening.offerPrice(offer, p.id))} <Old value={evening.normalPriceIn(offer, p.id)} /></T>
                <T kind="small">Sisa {item.left}</T>
              </>
            )}
          >
            <Stepper name={p.name} value={evening.s.cart[p.id] ?? 0} onChange={(d) => evening.changeCart(p.id, d)} />
          </BreadRow>
        );
      })}
    </List>
  );
}

/** "Donat", "Donat atau Bolu", "Donat, Bolu, atau Pai". */
const listed = (names: string[]) =>
  names.length < 3 ? names.join(' atau ') : `${names.slice(0, -1).join(', ')}, atau ${names.at(-1)}`;

const Old = ({ value }: { value: number }) => (
  <T kind="small" style={{ textDecorationLine: 'line-through' }}>{rupiah(value)}</T>
);

const s = StyleSheet.create({
  boxes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  box: {
    alignItems: 'center', gap: 2, paddingHorizontal: 6, paddingTop: 6, paddingBottom: 8, borderRadius: radius.control,
    borderWidth: 2, borderColor: 'transparent', backgroundColor: colors.white,
  },
  boxPicked: { backgroundColor: colors.leafSoft, borderColor: colors.leaf },
});
