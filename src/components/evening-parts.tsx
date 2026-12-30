import { StyleSheet, View } from 'react-native';

import { rupiah, type Plan, type Product } from '@/features/evening/evening';
import { useEvening } from '@/features/evening/use-evening';
import { colors } from '@/theme/tokens';

import { Stepper } from './controls';
import { Ink } from './ink';
import { Block, Tally } from './layout';
import { T } from './text';

type BreadRowProps = { product: Product; note?: string; large?: boolean; children?: React.ReactNode };

export function BreadRow({ product, note, large, children }: BreadRowProps) {
  return (
    <View style={s.bread}>
      <Ink name={product.icon} width={large ? 84 : 62} />
      <View style={{ flex: 1 }}>
        <T kind="strong">{product.name}</T>
        {note && <T kind="small">{note}</T>}
      </View>
      {children}
    </View>
  );
}

/** What is left on the shelf, or what was baked while it is not counted yet. */
export function Shelf({ large }: { large?: boolean }) {
  const evening = useEvening();
  const counted = evening.s.count === 'done';
  const describe = (p: Product) => {
    if (!counted) return rupiah(p.price);
    const units = evening.unitsOf(p);
    const n = (status: string) => units.filter((u) => u === status).length;
    if (!units.length) return 'Tidak dihitung malam ini';
    if (!p.fit) return 'Tidak layak dijual';
    if (n('risk')) return `${n('risk')} berisiko sisa`;
    if (n('offer')) return `${n('offer')} ditawarkan`;
    if (n('donate')) return `${n('donate')} untuk donasi`;
    return n('base') ? 'Diperkirakan laku' : 'Habis';
  };
  return (
    <Block title={counted ? 'Sisa di etalase' : 'Produksi hari ini'}>
      {evening.activeProducts.map((p) => {
        const units = evening.unitsOf(p);
        return (
          <BreadRow key={p.id} product={p} note={describe(p)} large={large}>
            {!counted ? <T kind="bold">{p.made}</T> : !!units.length && <Tally n={units.filter((u) => u !== 'sold').length} />}
          </BreadRow>
        );
      })}
    </Block>
  );
}

export function PriceList({ large }: { large?: boolean }) {
  return (
    <Block title="Harga etalase hari ini">
      {useEvening().activeProducts.map((p) => (
        <BreadRow key={p.id} product={p} large={large}><T kind="bold">{rupiah(p.price)}</T></BreadRow>
      ))}
    </Block>
  );
}

export function Reasons({ plan }: { plan: Plan & { why?: string } }) {
  return (
    <Block title="Kenapa begini">
      {plan.why && <T style={{ marginBottom: 8 }}>{plan.why}</T>}
      {useEvening().reasonsFor(plan).map((reason) => (
        <View key={reason} style={s.reason}>
          <T aria-hidden>–</T>
          <T style={{ flex: 1 }}>{reason}</T>
        </View>
      ))}
    </Block>
  );
}

/** Every tool the agent really called, with its input, including attempts the shop rules stopped. */
export function AgentSteps() {
  const { run } = useEvening().s;
  return (
    <Block title="Langkah agen">
      {!run && <T color={colors.muted}>Agen mulai bekerja setelah staf memastikan hitungan.</T>}
      {run?.by === 'aturan' && <T color={colors.muted}>Rencana ini dibuat dari aturan tetap, bukan oleh AI.</T>}
      {run?.steps.map((step, i) => (
        <View key={i} style={{ paddingVertical: 6 }}>
          <View style={{ alignSelf: 'flex-start' }}>
            <T kind="bold">{step.name}</T>
            {step.rejected && <Ink name="strike" color={colors.red} width={0} height={11} style={s.strike} />}
          </View>
          <T color={step.rejected ? colors.redDark : undefined}>{step.result}</T>
          <T kind="small" size={13}>{step.tool}({step.input})</T>
        </View>
      ))}
      {run?.status === 'jalan' && (
        <T color={colors.muted} aria-live="polite" style={{ paddingVertical: 6 }}>
          {run.waiting ? 'AI sedang ramai. Dicoba lagi sebentar…' : run.steps.length ? 'Memikirkan langkah berikutnya…' : 'Menghubungi AI…'}
        </T>
      )}
    </Block>
  );
}

export function ShopLog() {
  return (
    <Block title="Buku catatan">
      {useEvening().s.log.toReversed().map((entry, i) => (
        <View key={i} style={s.log}>
          <T size={15} color={colors.muted} style={{ width: 44 }}>{entry.time}</T>
          <T size={15} style={{ flex: 1 }}>{entry.who}: {entry.text}</T>
        </View>
      ))}
    </Block>
  );
}

export function Tomorrow() {
  const evening = useEvening();
  const { advice, adviceStatus } = evening.s;
  if (!advice.length) return <T color={colors.muted}>Belum ada saran, karena sisa roti hari ini tidak dihitung.</T>;
  return (
    <Block title="Besok bikin segini">
      {advice.map((a) => {
        const product = evening.product(a.id);
        return (
          <BreadRow key={a.id} product={product} large note={a.to === a.from ? 'Sama seperti hari ini' : `Hari ini ${a.from}`}>
            {adviceStatus === 'acc'
              ? <T kind="bold">{a.to}</T>
              : <Stepper name={`produksi besok ${product.name}`} value={a.to} onChange={(d) => evening.changeAdvice(a.id, d)} />}
          </BreadRow>
        );
      })}
    </Block>
  );
}

/** The display case as a picture. `dark` is the photo that could not be read. */
export function CasePhoto({ perShelf, dark }: { perShelf: number; dark?: boolean }) {
  return (
    <View role="img" accessibilityLabel={dark ? 'Foto etalase yang terlalu gelap' : 'Contoh foto etalase'} style={dark && s.dark}>
      {useEvening().s.products.slice(0, 4).map((p) => (
        <View key={p.id} style={{ marginBottom: 10 }}>
          <View style={s.shelf}>
            {Array.from({ length: Math.min(p.seen, perShelf) }, (_, i) => (
              <View key={i} style={{ flexShrink: 1 }}><Ink name={p.icon} width={52} opacity={dark ? 0.22 : 1} /></View>
            ))}
          </View>
          <Ink name="shelf" width={0} height={10} color={dark ? '#4a4039' : colors.ink} style={{ width: '100%' }} />
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  bread: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 7 },
  reason: { flexDirection: 'row', gap: 10, paddingVertical: 4 },
  strike: { position: 'absolute', left: -4, right: -4, top: 6, width: 'auto' },
  log: { flexDirection: 'row', gap: 8, paddingVertical: 4 },
  shelf: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: 5, height: 44, overflow: 'hidden' },
  dark: { backgroundColor: colors.ink, marginHorizontal: -20, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 8 },
});
