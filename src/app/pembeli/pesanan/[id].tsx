import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/controls';
import { OrderList } from '@/components/order-list';
import { QrCode } from '@/components/qr-code';
import { KumHead, KumSays } from '@/components/kum';
import { Note } from '@/components/layout';
import { Shell } from '@/components/shell';
import { SurpriseBox } from '@/components/surprise-box';
import { T } from '@/components/text';
import { ORDER_STATUS, rupiah, SHOP, type Order, type OrderStatus } from '@/features/evening/evening';
import { clues, letter } from '@/features/evening/surprise';
import { useEvening } from '@/features/evening/use-evening';
import { OnlineEvening } from '@/features/shop/online';
import { openPayment } from '@/features/shop/open-payment';
import { colors, radius } from '@/theme/tokens';

const says: Record<OrderStatus, string> = {
  bayar: 'Bayar dulu, lalu kami simpankan',
  proses: 'Pembayaran sedang dicek',
  dibayar: 'Rotimu sudah disimpankan',
  refund: 'Menunggu jawaban pemilik',
  kembali: 'Uangmu sudah kembali',
  selesai: 'Selamat menikmati',
  batal: 'Pesanan dibatalkan',
};

export default function OrderDetail() {
  const evening = useEvening();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const order = evening.order(Number(id));

  if (!order) {
    return (
      <Shell
        role="pembeli"
        title="Pesanannya tidak ketemu"
        actions={<Button label="Lihat roti murah" onPress={() => router.replace('/pembeli')} style={{ flexGrow: 1, maxWidth: 400 }} />}
      >
        <T>Mungkin pesanannya dari malam sebelumnya, atau dibuat di perangkat lain.</T>
      </Shell>
    );
  }
  const opened = !!order.boxes && (order.status === 'dibayar' || order.status === 'selesai');
  const note = opened && order.boxes ? letter({ orderId: order.id, boxes: order.boxes, boxCount: order.boxCount ?? order.boxes.length, shop: SHOP }) : null;
  return (
    <Shell role="pembeli" title={says[order.status]} side={<OrderList />}>
      <View style={s.slip}>
        {order.boxes && (
          <View style={s.boxes}>
            {order.boxes.map((no) => <SurpriseBox key={no} no={no} width={order.boxes!.length > 2 ? 84 : 112} />)}
          </View>
        )}
        <T kind="strong" aria-live="polite">{ORDER_STATUS[order.status]}</T>
        {order.status === 'dibayar' && <QrCode value={order.code} size={204} />}
        <T kind="title" role="heading" aria-level={2}>{order.code}</T>
        <T style={s.center}>
          {order.units} roti{order.type === 'pack' ? ' dalam paket kejutan' : ''}, {rupiah(order.total)}
        </T>
        {order.status === 'bayar' && (
          <>
            <View style={s.pair}>
              <Button label="Bayar mode uji" onPress={() => (evening instanceof OnlineEvening
                  ? void openPayment(() => evening.paymentPage(order.id))
                  : evening.pay(order.id))} style={{ flexGrow: 1 }} />
              <Button
                kind="pale"
                label="Batalkan"
                onPress={() => {
                  evening.cancelOrder(order.id);
                  router.replace('/pembeli');
                }}
              />
            </View>
            <T kind="small" style={s.center}>
              {evening instanceof OnlineEvening
                ? 'Midtrans mode uji, tidak ada uang yang terpotong. Bayar dalam 15 menit, ya.'
                : 'Pembayaran simulasi, tidak ada uang yang terpotong.'}
            </T>
          </>
        )}
        {order.status === 'dibayar' && (
          <>
            <T style={s.center}>Tunjukkan ke staf sebelum pukul 21.00</T>
            <Button kind="quiet" label="Minta refund" onPress={() => evening.askRefund(order.id)} />
          </>
        )}
        {order.status === 'refund' && <T style={s.center}>Pemilik sedang memeriksa permintaanmu.</T>}
      </View>
      {!note && order.status === 'dibayar' && <KumSays text="Pesananmu aman di rak. Santai saja, kami simpan sampai pukul 21.00." />}
      {!note && order.status === 'selesai' && <KumSays text="Terima kasih sudah mampir. Hati-hati di jalan, ya." />}
      {note && <Surprise order={order} letter={note} />}
    </Shell>
  );
}

/** A clue that is true for the bread inside, and Bu Kum's letter. */
function Surprise({ order, letter: l }: { order: Order; letter: ReturnType<typeof letter> }) {
  const evening = useEvening();
  const hints = clues(order.items.map((i) => evening.product(i.id).icon));
  return (
    <>
      <Note tone="good" title="Bocoran sedikit dari Bu Kum">
        <T>{hints[order.id % hints.length]}</T>
      </Note>
      <View role="article" accessibilityLabel="Surat dari Bu Kum" style={s.letter}>
        <T kind="heading" role="heading" aria-level={2}>{l.hi}</T>
        <T>{l.body}</T>
        <View style={s.sign}>
          <KumHead face="bu" size={44} />
          <View>
            <T kind="small">{l.sign}</T>
            <T kind="strong">Bu Kum</T>
          </View>
        </View>
        <T style={s.ps}>{l.ps}</T>
      </View>
    </>
  );
}

const s = StyleSheet.create({
  boxes: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  letter: { backgroundColor: colors.white, borderRadius: radius.card, padding: 20, gap: 12 },
  sign: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ps: { color: colors.muted },
  slip: { backgroundColor: colors.white, borderRadius: radius.card, padding: 20, gap: 12, alignItems: 'center' },
  pair: { flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'stretch', gap: 8 },
  center: { textAlign: 'center' },
});
