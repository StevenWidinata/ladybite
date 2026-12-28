import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Field, Stepper } from '@/components/controls';
import { BreadRow } from '@/components/evening-parts';
import { Block, Row } from '@/components/layout';
import { Shell } from '@/components/shell';
import { rupiah } from '@/features/evening/evening';
import { useEvening } from '@/features/evening/use-evening';
import { useWide } from '@/theme/use-wide';

export default function Products() {
  const evening = useEvening();
  const wide = useWide();
  return (
    <Shell role="pemilik" face="bu" say="Ini roti yang kita jual." compact side={<AddProduct />}>
      <Block title="Roti yang dijual">
        {evening.s.products.map((p) => (
          <View key={p.id} style={s.product}>
            <View style={!p.active && { opacity: 0.45 }}>
              <BreadRow product={p} large />
            </View>
            <View style={s.toggle}>
              <Button
                kind="quiet"
                label={p.active ? 'Stop jual' : 'Jual lagi'}
                accessibilityLabel={`${p.active ? 'Stop jual' : 'Jual lagi'} ${p.name}`}
                onPress={() => evening.toggleProduct(p.id)}
              />
            </View>
            <View style={wide && s.values}>
              <View style={wide && { flex: 1 }}><Row label="Harga">
                <Stepper name={`harga ${p.name}`} value={rupiah(p.price)} onChange={(d) => evening.changePrice(p.id, d * 1000)} />
              </Row></View>
              <View style={wide && { flex: 1 }}><Row label="Produksi">
                <Stepper name={`produksi ${p.name}`} value={p.made} onChange={(d) => evening.changeMade(p.id, d)} />
              </Row></View>
            </View>
          </View>
        ))}
      </Block>
      {!wide && <AddProduct />}
    </Shell>
  );
}

function AddProduct() {
  const evening = useEvening();
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const add = () => {
    if (!evening.addProduct(name, price)) return;
    setName('');
    setPrice('');
  };
  return (
    <Block title="Roti baru">
      <View style={{ gap: 12 }}>
        <Field label="Nama roti" value={name} onChangeText={setName} maxLength={24} placeholder="Roti keju…" onSubmitEditing={add} />
        <Field label="Harga (Rp)" value={price} onChangeText={setPrice} inputMode="numeric" maxLength={7} placeholder="15000…" onSubmitEditing={add} />
        <Button kind="ink" label="Tambah roti" onPress={add} />
      </View>
    </Block>
  );
}

const s = StyleSheet.create({
  product: { paddingBottom: 14 },
  toggle: { position: 'absolute', right: 0, top: 8 },
  values: { flexDirection: 'row', gap: 40 },
});
