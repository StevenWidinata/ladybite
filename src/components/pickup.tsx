import { useRef, useState } from 'react';
import { View } from 'react-native';

import { boxNames, rupiah } from '@/features/evening/evening';
import { useAccount, useEvening } from '@/features/evening/use-evening';
import { colors } from '@/theme/tokens';

import { Button, Field } from './controls';
import { Block } from './layout';
import { T } from './text';
import { Viewfinder } from './viewfinder';

/** The scanner reports the same code several times a second. */
const SAME_CODE_PAUSE = 4000;

/** Orders to hand over, by scanning or by typing the code. */
export function Pickup() {
  const evening = useEvening();
  const { account } = useAccount();
  const [code, setCode] = useState('');
  const scanning = evening.s.camera === 'pickup';
  const last = useRef({ data: '', at: 0 });

  const scan = () => {
    last.current = { data: '', at: 0 };
    evening.openCamera('pickup');
  };
  const onCode = async (data: string) => {
    const now = Date.now();
    if (data === last.current.data && now - last.current.at < SAME_CODE_PAUSE) return;
    last.current = { data, at: now };
    if (await evening.submitScan(data)) evening.closeCamera();
  };
  const check = async () => {
    if (!code.trim()) evening.say('Ketik kode dulu');
    else if (await evening.submitHandOver(code)) setCode('');
  };
  return (
    <Block title="Pesanan menunggu">
      {!evening.readyOrders.length && <T color={colors.muted}>Belum ada pesanan yang siap diambil.</T>}
      {evening.readyOrders.map((order) => (
        <View key={order.id} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12, paddingVertical: 8 }}>
          <T kind="display" size={22}>{order.code}</T>
          <View style={{ flex: 1 }}>
            <T>{order.units} roti, {rupiah(order.total)}</T>
            {order.boxes && (
              <T kind="small">
                Isi {boxNames(order.boxes)}: {order.items.map((i) => `${i.qty} ${evening.product(i.id).name}`).join(', ')}
              </T>
            )}
          </View>
        </View>
      ))}
      {scanning ? (
        <View style={{ gap: 8 }}>
          <Viewfinder label="Pemindai kode QR" onCode={onCode} />
          <T color={colors.muted}>Arahkan ke kode QR di HP pembeli.</T>
          <Button kind="pale" label="Tutup kamera" onPress={() => evening.closeCamera()} />
        </View>
      ) : !!evening.readyOrders.length && (
        <View style={{ gap: 4 }}>
          <Button label="Pindai kode QR" onPress={scan} />
          {!account && <Button kind="quiet" label="Pakai kode contoh" onPress={() => evening.handOver()} />}
        </View>
      )}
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
