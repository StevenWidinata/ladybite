import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { boxNames, ORDER_STATUS, rupiah } from '@/features/evening/evening';
import { useEvening } from '@/features/evening/use-evening';
import { colors } from '@/theme/tokens';

import { Icon } from './icon';
import { Block, List } from './layout';
import { T } from './text';

export function OrderList({ title = 'Pesananmu' }: { title?: string }) {
  const { orders } = useEvening().s;
  const router = useRouter();
  return (
    <Block title={title}>
      {!orders.length && <T color={colors.muted}>Belum ada pesanan. Kode pengambilan akan muncul di sini.</T>}
      {!!orders.length && (
        <List>
          {orders.map((order) => (
            <Pressable key={order.id} role="link" onPress={() => router.push(`/pembeli/pesanan/${order.id}`)} style={({ pressed }) => [s.order, pressed && { opacity: 0.6 }]}>
              <View style={{ flex: 1 }}>
                <T kind="strong">{order.code}</T>
                <T kind="small">{order.boxes ? boxNames(order.boxes) : `${order.units} roti`}, {rupiah(order.total)}</T>
                <T kind="label">{ORDER_STATUS[order.status]}</T>
              </View>
              <Icon name="next" size={20} color={colors.muted} />
            </Pressable>
          ))}
        </List>
      )}
    </Block>
  );
}

const s = StyleSheet.create({ order: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 } });
