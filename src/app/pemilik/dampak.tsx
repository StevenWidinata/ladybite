import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { Choices } from '@/components/choices';
import { Button } from '@/components/controls';
import { BreadRow } from '@/components/evening-parts';
import { KumPicture } from '@/components/kum';
import { Block, Figures, List, Note } from '@/components/layout';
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

  const say = !nights.length ? 'Belum ada malam yang selesai'
    : total.saved ? `${number(total.saved)} roti selamat`
    : 'Belum ada roti yang selamat';
  const figures: [string, string | number][] = [
    ['Terjual murah', number(total.sold)], ['Didonasikan', number(total.donated)], ['Tetap tersisa', number(total.wasted)], ['Uang yang kembali', rupiah(total.revenue)],
  ];
  const advice = !!nights.length && <Advice nights={nights} />;
  return (
    <Shell role="pemilik" title={say} side={advice}>
      <Choices label="Data yang ditampilkan" options={{ own: 'Tokomu', sample: 'Contoh' }} selected={view} onSelect={setView} />
      {isSample && (
        <Note tone="look" title="Data contoh">
          <T>Angka karangan supaya kamu bisa melihat halaman ini terisi. Tidak dicampur dengan angka tokomu.</T>
        </Note>
      )}
      {!nights.length ? (
        <Note>
          <KumPicture face="senang" />
          <T style={{ textAlign: 'center' }}>Hitung etalase, ACC rencananya, lalu tunggu sampai toko tutup. Hasil malam itu langsung tercatat di sini.</T>
        </Note>
      ) : (
        <>
          <Figures items={figures} />
          {total.simulated > 0 && (
            <T color={colors.muted}>{number(total.simulated)} dari {number(total.sold)} roti terjual itu dibeli pembeli simulasi dari mode demo.</T>
          )}
          <Block title={`${nights.length} malam tercatat`}>
            <Note><NightChart nights={all ? nights : nights.slice(-FIRST)} /></Note>
            {nights.length > FIRST && (
              <Button kind="pale" label={all ? `Lihat ${FIRST} terakhir saja` : `Lihat semua ${nights.length} malam`} onPress={() => setAll(!all)} />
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
      <List>{nights.at(-1)!.breads.map((b) => {
        const to = suggestMade(nights, b.id) ?? b.made;
        return (
          <BreadRow key={b.id} product={b} note={to === b.made ? 'Sudah pas' : `Terakhir bikin ${b.made}`}><T kind="strong">{to}</T></BreadRow>
        );
      })}</List>
    </Block>
  );
}

function Co2({ saved }: { saved: number }) {
  return (
    <Block title="Perkiraan emisi yang dihindari">
      <T kind="title">{co2Text(saved)} CO2e</T>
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
  if (!sure) return <Button kind="quiet" label="Hapus riwayat" onPress={() => setSure(true)} style={{ alignSelf: 'flex-start', marginLeft: -12 }} />;
  return (
    <View role="alert" style={{ gap: 10 }}>
      <T kind="strong">Hapus catatan {count} malam? Tidak bisa dikembalikan.</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Button kind="danger" label="Ya, hapus" onPress={() => { evening.clearHistory(); setSure(false); }} />
        <Button kind="quiet" label="Jangan" onPress={() => setSure(false)} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  link: { textDecorationLine: 'underline', paddingVertical: 12, color: colors.leaf },
});
