import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { Choices } from '@/components/choices';
import { Button } from '@/components/controls';
import { Ink } from '@/components/ink';
import { Block } from '@/components/layout';
import { NightChart } from '@/components/night-chart';
import { Shell } from '@/components/shell';
import { T } from '@/components/text';
import { rupiah } from '@/features/evening/evening';
import { CO2, co2Text, SAMPLE_NIGHTS, suggestMade, totals, type Night } from '@/features/evening/history';
import { useEvening } from '@/features/evening/use-evening';
import { colors } from '@/theme/tokens';
import { useWide } from '@/theme/use-wide';

const FIRST = 7;
const number = (n: number) => rupiah(n).slice(2);

export default function Impact() {
  const evening = useEvening();
  const wide = useWide();
  const [view, setView] = useState<'own' | 'sample'>('own');
  const [all, setAll] = useState(false);
  const isSample = view === 'sample';
  const nights = isSample ? SAMPLE_NIGHTS : evening.history;
  const total = totals(nights);

  const say = isSample ? 'Ini cuma contoh, bukan tokomu.'
    : !nights.length ? 'Belum ada malam yang selesai.'
    : total.saved ? `${number(total.saved)} roti selamat.`
    : 'Belum ada roti yang selamat.';
  const figures: [string, string | number][] = [
    ['Terjual murah', number(total.sold)], ['Didonasikan', number(total.donated)], ['Tetap tersisa', number(total.wasted)], ['Uang yang kembali', rupiah(total.revenue)],
  ];
  const advice = !!nights.length && <Advice nights={nights} />;
  return (
    <Shell role="pemilik" face={isSample ? 'pak' : total.saved ? 'senang' : 'pak'} say={say} compact side={advice}>
      <Choices label="Data yang ditampilkan" options={{ own: 'Tokomu', sample: 'Contoh' }} selected={view} onSelect={setView} />
      {isSample && (
        <View style={s.sample}>
          <T kind="strong">Data contoh</T>
          <T>Angka karangan supaya kamu bisa melihat halaman ini terisi. Tidak dicampur dengan angka tokomu.</T>
        </View>
      )}
      {!nights.length ? (
        <T>Hitung etalase, ACC rencananya, lalu tunggu sampai toko tutup. Hasil malam itu langsung tercatat di sini.</T>
      ) : (
        <>
          <View style={s.figures}>
            {figures.map(([label, value]) => (
              <View key={label} style={[s.figure, wide && s.figureWide]}>
                <T kind="small" size={15}>{label}</T>
                <T kind="display" size={38}>{value}</T>
              </View>
            ))}
          </View>
          {total.simulated > 0 && (
            <T color={colors.muted}>{number(total.simulated)} dari {number(total.sold)} roti terjual itu dibeli pembeli simulasi dari mode demo.</T>
          )}
          <Block title={`${nights.length} malam tercatat`}>
            <NightChart nights={all ? nights : nights.slice(-FIRST)} />
            {nights.length > FIRST && (
              <Button kind="pale" label={all ? `Lihat ${FIRST} terakhir saja` : `Lihat semua ${nights.length} malam`} onPress={() => setAll(!all)} style={{ marginTop: 16 }} />
            )}
          </Block>
          <Co2 saved={total.saved} />
          {!wide && advice}
          {!isSample && <ClearHistory count={nights.length} />}
        </>
      )}
    </Shell>
  );
}

function Advice({ nights }: { nights: Night[] }) {
  return (
    <Block title="Saran produksi berikutnya">
      <T color={colors.muted}>Dari sisa roti {nights.length > 1 ? `${Math.min(nights.length, 7)} malam terakhir` : 'malam terakhir'}. ACC-nya di layar Malam ini setelah toko tutup.</T>
      {nights.at(-1)!.breads.map((b) => {
        const to = suggestMade(nights, b.id) ?? b.made;
        return (
          <View key={b.id} style={s.bread}>
            <Ink name={b.icon} width={56} />
            <View style={{ flex: 1 }}>
              <T kind="strong">{b.name}</T>
              <T kind="small">{to === b.made ? 'Sudah pas' : `Terakhir bikin ${b.made}`}</T>
            </View>
            <T kind="bold">{to}</T>
          </View>
        );
      })}
    </Block>
  );
}

function Co2({ saved }: { saved: number }) {
  return (
    <Block title="Perkiraan emisi yang dihindari">
      <T kind="display" size={38}>{co2Text(saved)} CO2e</T>
      <T>
        Dihitung dari {number(saved)} roti yang selamat, dengan anggapan satu roti {CO2.breadGrams} g. Angka per rotinya dari penelitian
        roti tawar di Inggris, {CO2.gramsPerLoaf} g CO2e untuk {CO2.loafGrams} g roti. Rotimu bisa berbeda, jadi pakai ini sebagai gambaran kasar.
      </T>
      <T role="link" onPress={() => void Linking.openURL('https://doi.org/10.1007/s11367-011-0271-0').catch(() => {})} style={s.link}>
        Espinoza-Orias dkk. (2011), The carbon footprint of bread
      </T>
    </Block>
  );
}

function ClearHistory({ count }: { count: number }) {
  const evening = useEvening();
  const [sure, setSure] = useState(false);
  if (!sure) return <Button kind="quiet" label="Hapus riwayat" onPress={() => setSure(true)} style={{ alignSelf: 'flex-start', marginLeft: -10 }} />;
  return (
    <View role="alert" style={{ gap: 10 }}>
      <T kind="strong">Hapus catatan {count} malam? Tidak bisa dikembalikan.</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Button kind="ink" label="Ya, hapus" onPress={() => { evening.clearHistory(); setSure(false); }} />
        <Button kind="quiet" label="Jangan" onPress={() => setSure(false)} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  sample: { backgroundColor: colors.soft, padding: 14, gap: 4 },
  figures: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 },
  figure: { minWidth: '50%' },
  figureWide: { flexGrow: 1, minWidth: '20%' },
  bread: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 7 },
  link: { textDecorationLine: 'underline', paddingVertical: 8 },
});
