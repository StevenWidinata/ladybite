import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BreadPicker } from '@/components/bread-picker';
import { Button, Field, Stepper } from '@/components/controls';
import { BreadRow } from '@/components/evening-parts';
import { Block, Row } from '@/components/layout';
import { Shell } from '@/components/shell';
import { T } from '@/components/text';
import type { BreadIcon } from '@/features/evening/breads';
import { DESCRIPTION_MAX, rupiah } from '@/features/evening/evening';
import { useEvening } from '@/features/evening/use-evening';
import { useWide } from '@/theme/use-wide';

export default function Products() {
  const evening = useEvening();
  const router = useRouter();
  const wide = useWide();
  return (
    <Shell role="pemilik" face="bu" say="Ini roti yang kita jual." compact side={<AddProduct />}>
      {!wide && <Button kind="pale" label="Lihat aturan toko" onPress={() => router.replace('/pemilik/aturan')} />}
      <Block title="Roti yang dijual">
        {evening.s.products.map((p) => (
          <View key={p.id} style={s.product}>
            <View style={!p.active && { opacity: 0.45 }}>
              <BreadRow product={p} note={p.description} large />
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
  const [description, setDescription] = useState('');
  const [picked, setPicked] = useState<BreadIcon | null>(null);
  /** Changes after each new bread, so the picker starts again with an empty search. */
  const [round, setRound] = useState(0);
  const add = () => {
    if (!evening.addProduct(name, price, description, picked ?? undefined)) return;
    setName('');
    setPrice('');
    setDescription('');
    setPicked(null);
    setRound(round + 1);
  };
  return (
    <Block title="Roti baru">
      <View style={{ gap: 12 }}>
        <Field label="Nama roti" value={name} onChangeText={setName} maxLength={24} placeholder="Roti keju…" onSubmitEditing={add} />
        <Field label="Harga (Rp)" value={price} onChangeText={setPrice} inputMode="numeric" maxLength={7} placeholder="15000…" onSubmitEditing={add} />
        <View style={{ gap: 2 }}>
          <Field
            label="Deskripsi (opsional)"
            value={description}
            onChangeText={setDescription}
            maxLength={DESCRIPTION_MAX}
            placeholder="Lembut, isi krim vanila…"
          />
          <T kind="small">Bantu pembeli kalau namanya unik, seperti Roti awan. {description.length}/{DESCRIPTION_MAX}</T>
        </View>
        <BreadPicker key={round} name={name} description={description} price={price} picked={picked} onPick={setPicked} />
        <Button kind="ink" label={name.trim() ? `Tambah ${name.trim()}` : 'Tambah roti'} onPress={add} />
      </View>
    </Block>
  );
}

const s = StyleSheet.create({
  product: { paddingBottom: 14 },
  toggle: { position: 'absolute', right: 0, top: 8 },
  values: { flexDirection: 'row', gap: 40 },
});
