import { useState } from 'react';
import { View } from 'react-native';

import { rupiah } from '@/features/evening/evening';
import { useEvening } from '@/features/evening/use-evening';
import { colors } from '@/theme/tokens';

import { Button, Field } from './controls';
import { Block } from './layout';
import { T } from './text';

/** Orders to hand over, by scanning or by typing the code. */
export function Pickup() {
  const evening = useEvening();
  const [code, setCode] = useState('');
  const check = () => {
    if (!code.trim()) evening.say('Ketik kode dulu');
    else if (evening.handOver(code)) setCode('');
  };
  return (
    <Block title="Pesanan menunggu">
      {!evening.readyOrders.length && <T color={colors.muted}>Belum ada pesanan yang siap diambil.</T>}
      {evening.readyOrders.map((order) => (
        <View key={order.id} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12, paddingVertical: 8 }}>
          <T kind="display" size={22}>{order.code}</T>
          <T>{order.units} roti, {rupiah(order.total)}</T>
        </View>
      ))}
      {!!evening.readyOrders.length && <Button label="Pindai kode contoh" onPress={() => evening.handOver()} />}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginTop: 16 }}>
        <Field
          label="Ketik kode pembeli"
          value={code}
          onChangeText={setCode}
          placeholder="LB-4207…"
          autoCapitalize="characters"
          autoCorrect={false}
          onSubmitEditing={check}
          style={{ flex: 1 }}
        />
        <Button kind="ink" label="Cek kode" onPress={check} />
      </View>
    </Block>
  );
}
