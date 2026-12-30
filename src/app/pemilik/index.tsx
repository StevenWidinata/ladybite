import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/controls';
import { AgentSteps, Reasons, Shelf, ShopLog, Tomorrow } from '@/components/evening-parts';
import { Block, Tally } from '@/components/layout';
import { Nota } from '@/components/nota';
import { Shell } from '@/components/shell';
import { T } from '@/components/text';
import { PARTNER, PARTNER_ADDRESS, PARTNER_NOTE, rupiah } from '@/features/evening/evening';
import type { AgentErrorCode } from '@/features/agent/protocol';
import { useEvening } from '@/features/evening/use-evening';
import { colors } from '@/theme/tokens';
import { useWide } from '@/theme/use-wide';

/** Tonight, one decision at a time. Refunds come first because a buyer is waiting. */
export default function OwnerTonight() {
  const evening = useEvening();
  if (evening.refunds.length) return <Refunds />;
  switch (evening.phase) {
    case 'wait':
      return <Shell role="pemilik" face="pak" say="Etalase belum dihitung. Suruh staf memotret dulu, ya." side={<ShopLog />}><Shelf large /></Shell>;
    case 'think':
      return <Shell role="pemilik" face="capek" say="Sebentar. Saya pikirkan dulu." side={<Shelf />}><AgentSteps /></Shell>;
    case 'calm':
      return <Shell role="pemilik" face="senang" say="Santai. Sisa roti malam ini biasanya laku semua." side={<ShopLog />}><Shelf large /></Shell>;
    case 'proposal':
      return <Proposal />;
    case 'stuck':
      return <Stuck />;
    case 'failed':
      return <Failed />;
    case 'running':
      return <Running />;
    case 'closed':
      return <Closed />;
  }
}

function Proposal() {
  const evening = useEvening();
  const router = useRouter();
  const wide = useWide();
  const plan = evening.s.proposal;
  if (!plan) return null;
  const say =
    plan.type === 'donate' ? `${evening.maxUnits} roti belum laku. Kita kasih orang saja?`
    : plan.followUp ? `Masih ada ${evening.maxUnits} roti. Coba begini.`
    : `Ada ${evening.maxUnits} roti yang bakal sisa. Saya usul begini.`;
  return (
    <Shell
      role="pemilik"
      face={plan.type === 'donate' ? 'mbah' : 'pak'}
      say={say}
      side={<><Shelf /><AgentSteps /></>}
      actions={
        <>
          <Button label="ACC" onPress={() => evening.approve()} style={wide ? { minWidth: 220 } : { flex: 1 }} />
          <Button kind="quiet" label="Ubah" onPress={() => router.push('/pemilik/ubah')} />
          <Button kind="quiet" label="Tolak" onPress={() => router.push('/pemilik/tolak')} />
        </>
      }
    >
      <View style={{ gap: 8 }}>
        <Nota
          key={plan.id}
          plan={plan}
          number={plan.id}
          time={evening.now}
          onApprove={() => evening.approve()}
          onReject={() => router.push('/pemilik/tolak')}
        />
        {!wide && <T kind="small" style={{ textAlign: 'center' }}>Geser kanan untuk ACC, kiri untuk menolak</T>}
      </View>
      <Reasons plan={plan} />
      {!wide && <AgentSteps />}
    </Shell>
  );
}

function Stuck() {
  const evening = useEvening();
  const router = useRouter();
  return (
    <Shell
      role="pemilik"
      face="panik"
      say="Aturannya terlalu ketat. Saya tidak bisa apa-apa."
      side={<Shelf />}
      actions={
        <>
          <Button label="Longgarkan aturan" onPress={() => router.replace('/pemilik/aturan')} style={{ flexGrow: 1, maxWidth: 320 }} />
          <Button kind="quiet" label="Coba lagi" onPress={() => void evening.think()} />
        </>
      }
    >
      {evening.s.run?.why && <T>{evening.s.run.why}</T>}
      <AgentSteps />
    </Shell>
  );
}

const failures: Record<AgentErrorCode, string> = {
  offline: 'Server agen tidak bisa dihubungi. Cek internetmu, lalu coba lagi.',
  setup: 'Server agen belum siap: kunci atau model AI belum benar.',
  quota: 'Jatah gratis AI sedang penuh. Tunggu sekitar satu menit, lalu coba lagi.',
  busy: 'Layanan AI sedang sibuk. Coba lagi sebentar.',
  timeout: 'AI terlalu lama menjawab, jadi dihentikan.',
  invalid: 'Jawaban AI tidak bisa dipakai, jadi tidak ada yang dijalankan.',
};

/** The evening goes on without the AI, but never pretends that the AI helped. */
function Failed() {
  const evening = useEvening();
  return (
    <Shell
      role="pemilik"
      face="panik"
      say="Aduh, AI-nya macet."
      side={<Shelf />}
      actions={
        <>
          <Button label="Coba lagi" onPress={() => void evening.think()} style={{ flexGrow: 1, maxWidth: 320 }} />
          <Button kind="quiet" label="Rencana cadangan" onPress={() => evening.useBackupPlan()} />
        </>
      }
    >
      <View style={{ gap: 8 }} role="alert">
        <T>{failures[evening.s.run?.error ?? 'invalid']}</T>
        <T color={colors.muted}>Rencana cadangan dibuat dari aturan toko tanpa AI, dan tetap menunggu ACC darimu.</T>
      </View>
      {!!evening.s.run?.steps.length && <AgentSteps />}
    </Shell>
  );
}

function Running() {
  const evening = useEvening();
  const { offer, donation, approved, revenue } = evening.s;
  const say = donation ? `Beres. ${PARTNER} jemput pukul 21.15.`
    : offer?.status === 'habis' ? 'Habis semua. Malam ini tidak ada yang mubazir.'
    : 'Sudah tayang. Nanti saya cek lagi.';
  return (
    <Shell role="pemilik" face={donation ? 'mbah' : 'senang'} say={say} side={<><Shelf /><AgentSteps /></>}>
      {approved && <Nota key={approved.id} plan={approved} number={approved.id} time={approved.at} stamped />}
      {donation && (
        <Block title="Penerima donasi">
          <T kind="strong">{PARTNER}</T>
          <T>{PARTNER_ADDRESS}</T>
          <T style={{ marginTop: 6 }}>
            {donation.status === 'diserahkan'
              ? `${evening.donated} roti sudah dijemput.`
              : `Dijemput pukul 21.15. Siapkan ${evening.donated} roti di kasir.`}
          </T>
          <T kind="small">{PARTNER_NOTE}.</T>
        </Block>
      )}
      {offer && (
        <Block title={offer.status === 'habis' ? 'Habis terjual' : 'Sudah terjual'}>
          {evening.soldFromOffer > 0 && <Tally n={evening.soldFromOffer} scale={0.85} color={colors.red} />}
          <T style={{ marginTop: 6 }}>
            {evening.soldFromOffer
              ? `${evening.soldFromOffer} dari ${offer.units} roti, ${rupiah(revenue)} masuk`
              : `Belum ada yang pesan dari ${offer.units} roti`}
          </T>
        </Block>
      )}
    </Shell>
  );
}

function Closed() {
  const evening = useEvening();
  const { count, offerSold, revenue, adviceStatus } = evening.s;
  const wide = useWide();
  const wasted = evening.wasted;
  const good = count === 'done' && !wasted;
  const say = count !== 'done' ? 'Hari ini etalasenya tidak dihitung.'
    : wasted ? `${wasted} roti tidak sempat diselamatkan.`
    : 'Tidak ada roti yang terbuang malam ini.';
  const recap: [string, string | number][] = [
    ['Terjual', offerSold], ['Didonasikan', evening.donated], ['Tersisa', wasted], ['Uang masuk', rupiah(revenue)],
  ];
  return (
    <Shell
      role="pemilik"
      face={good ? 'senang' : 'capek'}
      say={say}
      compact
      side={<ShopLog />}
      actions={adviceStatus === 'usulan'
        ? <Button label="ACC produksi besok" onPress={() => evening.approveAdvice()} style={{ flexGrow: 1, maxWidth: 560 }} />
        : <Button label="Mulai malam berikutnya" onPress={() => evening.startNextNight()} style={{ flexGrow: 1, maxWidth: 560 }} />}
    >
      <View style={s.recap}>
        {recap.map(([label, value]) => (
          <View key={label} style={[s.figure, wide && s.figureWide]}>
            <T kind="small" size={15}>{label}</T>
            <T kind="display" size={38}>{value}</T>
          </View>
        ))}
      </View>
      <Tomorrow />
      {adviceStatus === 'acc' && <T color={colors.muted}>Produksi besok sudah disimpan.</T>}
    </Shell>
  );
}

function Refunds() {
  const evening = useEvening();
  return (
    <Shell role="pemilik" face="panik" say="Ada yang minta uangnya balik. Boleh?" side={<><Shelf /><ShopLog /></>}>
      {evening.refunds.map((order) => (
        <View key={order.id} style={s.slip}>
          <T kind="display" size={36} role="heading" aria-level={2}>{order.code}</T>
          <T>{order.units} roti, {rupiah(order.total)} dikembalikan ke pembeli</T>
          <View style={s.pair}>
            <Button label="ACC refund" onPress={() => evening.decideRefund(order.id, true)} style={{ flexGrow: 1 }} />
            <Button kind="quiet" label="Tolak refund" onPress={() => evening.decideRefund(order.id, false)} />
          </View>
        </View>
      ))}
    </Shell>
  );
}

const s = StyleSheet.create({
  recap: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 },
  figure: { minWidth: '50%' },
  figureWide: { flexGrow: 1, minWidth: '20%' },
  slip: { backgroundColor: colors.soft, padding: 20, gap: 10, maxWidth: 520 },
  pair: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
