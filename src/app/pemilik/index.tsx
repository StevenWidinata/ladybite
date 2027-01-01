import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/controls';
import { AgentCheck, AgentSteps, Reasons, Shelf, ShopLog, Tomorrow } from '@/components/evening-parts';
import { Figures, Note, Tally } from '@/components/layout';
import { Nota } from '@/components/nota';
import { Shell } from '@/components/shell';
import { T } from '@/components/text';
import { PARTNER, PARTNER_ADDRESS, PARTNER_NOTE, rupiah } from '@/features/evening/evening';
import type { AgentErrorCode } from '@/features/agent/protocol';
import { useEvening } from '@/features/evening/use-evening';
import { colors } from '@/theme/tokens';
import { useRoomy, useWide } from '@/theme/use-wide';

/** Tonight, one decision at a time. Refunds come first because a buyer is waiting. */
export default function OwnerTonight() {
  const evening = useEvening();
  if (evening.refunds.length) return <Refunds />;
  switch (evening.phase) {
    case 'wait':
      return <Shell role="pemilik" face="pak" title="Etalase belum dihitung. Minta staf memotretnya dulu, ya." side={<ShopLog />}><Shelf /></Shell>;
    case 'think':
      return <Shell role="pemilik" face="pak" title="Sebentar, saya pikirkan dulu." side={<Shelf />}><AgentSteps /></Shell>;
    case 'calm':
      return <Shell role="pemilik" face="senang" title="Santai. Sisa roti malam ini biasanya laku semua." side={<ShopLog />}><Shelf /></Shell>;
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
  const roomy = useRoomy();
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
      title={say}
      side={<><Shelf />{roomy && <AgentSteps />}</>}
      actions={
        <>
          <Button label={plan.perPack > 1 ? `ACC ${Math.floor(plan.units / plan.perPack)} paket` : `ACC ${plan.units} roti`} onPress={() => evening.approve()} style={wide ? { minWidth: 220 } : { flexGrow: 1 }} />
          <Button kind="pale" label="Ubah" onPress={() => router.push('/pemilik/ubah')} style={s.small} />
          <Button kind="pale" label="Tolak" onPress={() => router.push('/pemilik/tolak')} style={s.small} />
        </>
      }
    >
      {!roomy && <AgentCheck />}
      <Nota plan={plan} number={plan.id} time={evening.now} />
      <Reasons plan={plan} />
      {!roomy && evening.s.run?.by === 'aturan' && <AgentSteps />}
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
      title="Aturannya terlalu ketat, jadi belum ada usulan yang boleh."
      side={<Shelf />}
      actions={
        <>
          <Button label="Longgarkan aturan" onPress={() => router.replace('/pemilik/aturan')} style={{ flexGrow: 1, maxWidth: 320 }} />
          <Button kind="pale" label="Coba lagi" onPress={() => void evening.think()} />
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
      title="AI-nya sedang macet. Tokomu tetap bisa jalan."
      side={<Shelf />}
      actions={
        <>
          <Button label="Coba lagi" onPress={() => void evening.think()} style={[s.small, { flexGrow: 1, maxWidth: 320 }]} />
          <Button kind="pale" label="Rencana cadangan" onPress={() => evening.useBackupPlan()} style={[s.small, { flexShrink: 1 }]} />
        </>
      }
    >
      <Note tone="bad" alert>
        <T>{failures[evening.s.run?.error ?? 'invalid']}</T>
        <T color={colors.muted}>Rencana cadangan dibuat dari aturan toko tanpa AI, dan tetap menunggu ACC darimu.</T>
      </Note>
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
    <Shell role="pemilik" face={donation ? 'mbah' : 'senang'} title={say} side={<><Shelf /><AgentSteps /></>}>
      {approved && <Nota key={approved.id} plan={approved} number={approved.id} time={approved.at} stamped />}
      {donation && (
        <Note title={PARTNER}>
          <T>{PARTNER_ADDRESS}</T>
          <T>
            {donation.status === 'diserahkan'
              ? `${evening.donated} roti sudah dijemput.`
              : `Dijemput pukul 21.15. Siapkan ${evening.donated} roti di kasir.`}
          </T>
          <T kind="small">{PARTNER_NOTE}.</T>
        </Note>
      )}
      {offer && (
        <Note tone={evening.soldFromOffer ? 'good' : 'plain'} title={offer.status === 'habis' ? 'Habis terjual' : 'Sudah terjual'}>
          {evening.soldFromOffer > 0 && <Tally n={evening.soldFromOffer} scale={0.5} color={colors.leafDark} />}
          <T>
            {evening.soldFromOffer
              ? `${evening.soldFromOffer} dari ${offer.units} roti, ${rupiah(revenue)} masuk`
              : `Belum ada yang pesan dari ${offer.units} roti`}
          </T>
        </Note>
      )}
    </Shell>
  );
}

function Closed() {
  const evening = useEvening();
  const { count, offerSold, revenue, adviceStatus } = evening.s;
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
      title={say}
      side={<ShopLog />}
      actions={adviceStatus === 'usulan'
        ? <Button label="ACC produksi besok" onPress={() => evening.approveAdvice()} style={{ flexGrow: 1, maxWidth: 560 }} />
        : <Button label="Mulai malam berikutnya" onPress={() => evening.startNextNight()} style={{ flexGrow: 1, maxWidth: 560 }} />}
    >
      <Figures items={recap} />
      <Tomorrow />
      {adviceStatus === 'acc' && <T color={colors.muted}>Produksi besok sudah disimpan.</T>}
    </Shell>
  );
}

function Refunds() {
  const evening = useEvening();
  return (
    <Shell role="pemilik" title="Pembeli minta uangnya kembali" side={<><Shelf /><ShopLog /></>}>
      {evening.refunds.map((order) => (
        <Note key={order.id}>
          <T kind="heading" role="heading" aria-level={2}>{order.code}</T>
          <T>{order.units} roti, {rupiah(order.total)} dikembalikan ke pembeli</T>
          <View style={s.pair}>
            <Button label="ACC refund" onPress={() => evening.decideRefund(order.id, true)} style={{ flexGrow: 1 }} />
            <Button kind="pale" label="Tolak refund" onPress={() => evening.decideRefund(order.id, false)} />
          </View>
        </Note>
      ))}
    </Shell>
  );
}

const s = StyleSheet.create({
  small: { paddingHorizontal: 13 },
  pair: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
});
