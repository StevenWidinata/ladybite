import { useState } from 'react';
import { ActivityIndicator, StyleSheet, useWindowDimensions, View } from 'react-native';

import { rupiah, type Plan, type Product } from '@/features/evening/evening';
import { useEvening } from '@/features/evening/use-evening';
import { colors } from '@/theme/tokens';

import { Button, Stepper } from './controls';
import { Icon } from './icon';
import { Block, List, Tally } from './layout';
import { Picture } from './picture';
import { T } from './text';

type BreadRowProps = { product: Pick<Product, 'icon' | 'name'>; note?: React.ReactNode; faded?: boolean; children?: React.ReactNode };

/** A bread with its name. On a narrow phone the control moves below the name instead of squeezing it. */
export function BreadRow({ product, note, faded, children }: BreadRowProps) {
  const small = useWindowDimensions().width < 360;
  return (
    <View style={s.bread}>
      <View style={s.breadName}>
        <Picture name={product.icon} width={small ? 44 : 60} faded={faded} />
        <View style={{ flex: 1 }}>
          <T kind="strong">{product.name}</T>
          {typeof note === 'string' ? <T kind="small">{note}</T> : note}
        </View>
      </View>
      {children && <View style={{ marginLeft: 'auto' }}>{children}</View>}
    </View>
  );
}

/** What is left on the shelf, or what was baked while it is not counted yet. */
export function Shelf() {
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
      <List>
        {evening.activeProducts.map((p) => {
          const units = evening.unitsOf(p);
          return (
            <BreadRow key={p.id} product={p} note={describe(p)}>
              {!counted ? <T kind="strong">{p.made}</T> : !!units.length && <Tally n={units.filter((u) => u !== 'sold').length} />}
            </BreadRow>
          );
        })}
      </List>
    </Block>
  );
}

export function PriceList() {
  return (
    <Block title="Harga etalase hari ini">
      <List>
        {useEvening().activeProducts.map((p) => (
          <BreadRow key={p.id} product={p}><T kind="strong">{rupiah(p.price)}</T></BreadRow>
        ))}
      </List>
    </Block>
  );
}

export function Reasons({ plan }: { plan: Plan & { why?: string } }) {
  return (
    <Block title="Kenapa begini">
      {plan.why && <T>{plan.why}</T>}
      <View style={{ gap: 8 }}>
        {useEvening().reasonsFor(plan).map((reason) => (
          <View key={reason} style={s.reason}>
            <Icon name="check" size={20} color={colors.leaf} />
            <T style={{ flex: 1 }}>{reason}</T>
          </View>
        ))}
      </View>
    </Block>
  );
}

/** Every tool the agent really called, including attempts the shop rules stopped. */
export function AgentSteps({ open }: { open?: boolean }) {
  const { run } = useEvening().s;
  const [detail, setDetail] = useState(!!open);
  return (
    <Block title="Langkah agen">
      {!run && <T color={colors.muted}>Agen mulai bekerja setelah staf memastikan hitungan.</T>}
      {run?.by === 'aturan' && <T color={colors.muted}>Rencana ini dibuat dari aturan tetap, bukan oleh AI.</T>}
      {run?.by === 'ai' && !run.steps.length && run.status !== 'jalan' && <T color={colors.muted}>Agen berhenti sebelum sempat memakai alat.</T>}
      {!!run && (!!run.steps.length || run.status === 'jalan') && (
        <List>
          {run.steps.map((step, i) => (
            <View key={i}>
              <T kind="strong">{step.name}</T>
              {step.rejected && <T kind="label" color={colors.red}>Ditolak aturan toko</T>}
              <T>{step.result}</T>
              {detail && <T kind="small">{step.tool}({step.input})</T>}
            </View>
          ))}
          {run.status === 'jalan' && (
            <View style={s.waiting} aria-live="polite">
              <ActivityIndicator color={colors.leaf} />
              <T style={{ flex: 1 }}>
                {run.waiting ? 'AI sedang ramai. Dicoba lagi sebentar…' : run.steps.length ? 'Memikirkan langkah berikutnya…' : 'Membaca sisa roti dan aturan toko…'}
              </T>
            </View>
          )}
        </List>
      )}
      {!!run?.steps.length && !open && (
        <Button kind="quiet" label={detail ? 'Sembunyikan detail teknis' : 'Lihat detail teknis'} onPress={() => setDetail(!detail)} style={s.link} />
      )}
    </Block>
  );
}

export function ShopLog() {
  return (
    <Block title="Buku catatan">
      <List>
        {useEvening().s.log.toReversed().map((entry, i) => (
          <View key={i} style={s.log}>
            <T kind="small" style={{ width: 40 }}>{entry.time}</T>
            <T kind="small" color={colors.ink} style={{ flex: 1 }}>{entry.who}: {entry.text}</T>
          </View>
        ))}
      </List>
    </Block>
  );
}

export function Tomorrow() {
  const evening = useEvening();
  const { advice, adviceStatus } = evening.s;
  if (!advice.length) return <T color={colors.muted}>Belum ada saran, karena sisa roti hari ini tidak dihitung.</T>;
  return (
    <Block title="Produksi besok">
      <List>
        {advice.map((a) => {
          const product = evening.product(a.id);
          return (
            <BreadRow key={a.id} product={product} note={a.to === a.from ? 'Sama seperti hari ini' : `Hari ini ${a.from}`}>
              {adviceStatus === 'acc'
                ? <T kind="strong">{a.to}</T>
                : <Stepper name={`produksi besok ${product.name}`} value={a.to} onChange={(d) => evening.changeAdvice(a.id, d)} />}
            </BreadRow>
          );
        })}
      </List>
    </Block>
  );
}

const s = StyleSheet.create({
  bread: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 4, minHeight: 44 },
  breadName: { flexDirection: 'row', alignItems: 'center', gap: 12, flexGrow: 1, flexShrink: 1, flexBasis: 156 },
  reason: { flexDirection: 'row', gap: 10 },
  waiting: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  link: { alignSelf: 'flex-start', marginLeft: -12 },
  log: { flexDirection: 'row', gap: 8 },
});
