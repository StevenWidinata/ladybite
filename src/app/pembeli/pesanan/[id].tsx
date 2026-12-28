import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/controls';
import { OrderList } from '@/components/order-list';
import { QrCode } from '@/components/qr-code';
import { Shell } from '@/components/shell';
import { T } from '@/components/text';
import { ORDER_STATUS, rupiah, type OrderStatus } from '@/features/evening/evening';
import { useEvening } from '@/features/evening/use-evening';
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
        <T>Demo ini tidak menyimpan pesanan setelah halaman dimuat ulang.</T>
      </Shell>
    );
  }
  return (
    <Shell role="pembeli" face="dek" say={says[order.status]} compact side={<OrderList />}>
      <View style={s.slip}>
        <T kind="bold" aria-live="polite">{ORDER_STATUS[order.status]}</T>
        {order.status === 'dibayar' && <QrCode value={order.code} size={204} />}
        <T kind="display" size={36} role="heading" aria-level={2}>{order.code}</T>
        <T style={s.center}>
          {order.units} roti{order.type === 'pack' ? ' dalam paket kejutan' : ''}, {rupiah(order.total)}
        </T>
        {order.status === 'bayar' && (
          <>
            <View style={s.pair}>
              <Button label="Bayar mode uji" onPress={() => evening.pay(order.id)} style={{ flexGrow: 1 }} />
              <Button
                kind="quiet"
                label="Batalkan"
                onPress={() => {
                  evening.cancelOrder(order.id);
                  router.replace('/pembeli');
                }}
              />
            </View>
            <T kind="small" size={15} style={s.center}>Pembayaran simulasi, tidak ada uang yang terpotong.</T>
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
    </Shell>
  );
}

const s = StyleSheet.create({
  slip: { backgroundColor: colors.soft, padding: 20, gap: 10, alignItems: 'center', maxWidth: 520 },
  pair: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', gap: 8 },
  center: { textAlign: 'center' },
});
