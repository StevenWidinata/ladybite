import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/controls';
import { OrderList } from '@/components/order-list';
import { QrCode } from '@/components/qr-code';
import { KumSays } from '@/components/kum-says';
import { Shell } from '@/components/shell';
import { SurpriseBox } from '@/components/surprise-box';
import { T } from '@/components/text';
import { ORDER_STATUS, rupiah, SHOP, type Order, type OrderStatus } from '@/features/evening/evening';
import { clues, letter } from '@/features/evening/surprise';
import { useEvening } from '@/features/evening/use-evening';
import { OnlineEvening } from '@/features/shop/online';
import { openPayment } from '@/features/shop/open-payment';
import { colors } from '@/theme/tokens';

const says: Record<OrderStatus, string> = {
  bayar: 'Bayar dulu, baru aku simpankan.',
  proses: 'Sebentar, ya.',
  dibayar: 'Sudah aku simpankan. Jangan telat, ya.',
  refund: 'Aku tanyakan ke pemilik dulu.',
  kembali: 'Uangnya sudah kembali.',
  selesai: 'Selamat makan.',
  batal: 'Oke, tidak jadi.',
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
        face="dek"
        say="Pesanannya tidak ketemu."
        compact
        actions={<Button label="Lihat roti murah" onPress={() => router.replace('/pembeli')} style={{ flexGrow: 1, maxWidth: 400 }} />}
      >
        <T>Mungkin pesanannya dari malam sebelumnya, atau dibuat di perangkat lain.</T>
      </Shell>
    );
  }
  const opened = !!order.boxes && (order.status === 'dibayar' || order.status === 'selesai');
  const note = opened && order.boxes ? letter({ orderId: order.id, boxes: order.boxes, boxCount: order.boxCount ?? order.boxes.length, shop: SHOP }) : null;
  return (
    <Shell role="pembeli" face={note ? 'bu' : 'dek'} say={!note ? says[order.status] : order.status === 'selesai' ? 'Selamat menikmati kejutanmu!' : note.say} compact side={<OrderList />}>
      <View style={s.slip}>
        {order.boxes && (
          <View style={s.boxes}>
            {order.boxes.map((no) => <SurpriseBox key={no} no={no} width={order.boxes!.length > 2 ? 84 : 112} />)}
          </View>
        )}
        <T kind="bold" aria-live="polite">{ORDER_STATUS[order.status]}</T>
        {order.status === 'dibayar' && <QrCode value={order.code} size={204} />}
        <T kind="display" size={36} role="heading" aria-level={2}>{order.code}</T>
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
                kind="quiet"
                label="Batalkan"
                onPress={() => {
                  evening.cancelOrder(order.id);
                  router.replace('/pembeli');
                }}
              />
            </View>
            <T kind="small" size={15} style={s.center}>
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
      {order.status === 'dibayar' && (
        <KumSays
          lines={order.boxes
            ? ['Kotakmu aman di rak. Santai saja, kami simpan sampai pukul 21.00.', 'Kotakmu sudah duduk manis menunggumu, sampai pukul 21.00.']
            : ['Pesananmu aman di rak. Santai saja, kami simpan sampai pukul 21.00.']}
        />
      )}
      {order.status === 'selesai' && (
        <KumSays lines={['Selamat menikmati! Roti manis untuk orang yang manis juga.', 'Terima kasih sudah mampir. Hati-hati di jalan, ya!']} />
      )}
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
      <View style={s.clue}>
        <T kind="strong" size={14}>Bocoran sedikit dari Bu Kum</T>
        <T>{hints[order.id % hints.length]}</T>
      </View>
      <View role="article" accessibilityLabel="Surat dari Bu Kum" style={s.letter}>
        <T kind="display" size={24} role="heading" aria-level={2}>{l.hi}</T>
        <T style={{ lineHeight: 24 }}>{l.body}</T>
        <View>
          <T>{l.sign}</T>
          <T kind="display" size={26} color={colors.red}>Bu Kum</T>
        </View>
        <T style={s.ps}>{l.ps}</T>
      </View>
    </>
  );
}

const s = StyleSheet.create({
  boxes: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  clue: { backgroundColor: colors.yellow, padding: 14, gap: 4, maxWidth: 520 },
  letter: {
    borderWidth: 2, borderColor: colors.ink, borderTopWidth: 8, borderTopColor: colors.red,
    backgroundColor: colors.white, padding: 18, gap: 10, maxWidth: 520,
  },
  ps: { fontStyle: 'italic', borderTopWidth: 2, borderTopColor: colors.line, borderStyle: 'dashed', paddingTop: 10 },
  slip: { backgroundColor: colors.soft, padding: 20, gap: 10, alignItems: 'center', maxWidth: 520 },
  pair: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', gap: 8 },
  center: { textAlign: 'center' },
});
