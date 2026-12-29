import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { boxNames, ORDER_STATUS, rupiah } from '@/features/evening/evening';
import { useEvening } from '@/features/evening/use-evening';
import { colors } from '@/theme/tokens';

import { Block } from './layout';
import { T } from './text';

export function OrderList() {
  const { orders } = useEvening().s;
  return (
    <Block title="Pesananmu">
      {!orders.length && <T color={colors.muted}>Belum ada pesanan. Kode pengambilan akan muncul di sini.</T>}
      {orders.map((order) => (
        <Link key={order.id} href={`/pembeli/pesanan/${order.id}`} asChild>
          <Pressable style={s.order}>
            <View style={{ flex: 1 }}>
              <T kind="display" size={22}>{order.code}</T>
              <T kind="small">{order.boxes ? boxNames(order.boxes) : `${order.units} roti`}, {rupiah(order.total)}</T>
            </View>
            <T kind="small" color={colors.ink}>{ORDER_STATUS[order.status]}</T>
          </Pressable>
        </Link>
      ))}
    </Block>
  );
}

const s = StyleSheet.create({
  order: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 6 },
});
