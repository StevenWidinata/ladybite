import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import { OFFER_TYPES, PARTNER, PARTNER_ADDRESS, PARTNER_NOTE, rupiah, type Plan } from '@/features/evening/evening';
import { useEvening } from '@/features/evening/use-evening';
import { colors, radius } from '@/theme/tokens';

import { T } from './text';

type Props = {
  plan: Plan;
  number: number;
  time: string;
  /** Shows the approval stamp. */
  stamped?: boolean;
};

/** The proposal, written like a shop receipt: what, how many, and for how much. */
export function Nota({ plan, number, time, stamped }: Props) {
  const evening = useEvening();
  const free = plan.type === 'donate';
  const packs = plan.perPack > 1;
  return (
    <View style={[s.paper, stamped && { paddingBottom: 72 }]}>
      <View style={s.head}>
        <T kind="heading" role="heading" aria-level={2} style={{ flexShrink: 1 }}>{OFFER_TYPES[plan.type]}</T>
        <T kind="small">Nota {number}, {time}</T>
      </View>
      <View>
        <T kind="title" color={colors.leafDark}>{free ? 'Gratis' : packs ? `${rupiah(plan.price)} per paket` : `Diskon ${plan.discount}%`}</T>
        <T>
          {free ? `${plan.units} roti untuk ${PARTNER}`
            : packs ? `${Math.floor(plan.units / plan.perPack)} paket isi ${plan.perPack} roti, biasanya ${rupiah(plan.normalPrice)}`
            : `untuk ${plan.units} roti`}
        </T>
        {packs && plan.units % plan.perPack > 0 && <T kind="small">{plan.units % plan.perPack} roti tidak cukup untuk satu paket lagi</T>}
        {!free && !stamped && <T kind="strong" style={{ marginTop: 8 }}>Kalau habis, {rupiah(evening.moneyIn(plan))} masuk</T>}
        {free && <T kind="small">{PARTNER_ADDRESS}. Dijemput pukul 21.15. ({PARTNER_NOTE})</T>}
      </View>
      <View style={s.lines}>
        {plan.items.map((item) => {
          const product = evening.product(item.id);
          return (
            <View key={item.id} style={s.line}>
              <T style={{ flex: 1 }}>{item.qty} {product.name}</T>
              {!free && <T color={colors.muted}>{rupiah(item.qty * product.price)}</T>}
            </View>
          );
        })}
        {!free && <T kind="small" style={{ textAlign: 'right' }}>harga normal</T>}
      </View>
      {stamped && <Stamp />}
    </View>
  );
}

const native = Platform.OS !== 'web';

/** Lands once, when the owner has just approved. */
function Stamp() {
  const [scale] = useState(() => new Animated.Value(1.5));
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!active) return;
      if (reduce) scale.setValue(1);
      else Animated.timing(scale, { toValue: 1, duration: 200, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
    });
    return () => { active = false; };
  }, [scale]);
  return (
    <Animated.View style={[s.stamp, { transform: [{ rotate: '-8deg' }, { scale }] }]}>
      <T kind="title" color={colors.leaf}>ACC</T>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  paper: { backgroundColor: colors.white, borderRadius: radius.card, padding: 20, gap: 14 },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 12 },
  lines: { borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: colors.edge, paddingTop: 12, gap: 4 },
  line: { flexDirection: 'row', gap: 12 },
  stamp: { position: 'absolute', left: 20, bottom: 16, borderWidth: 3, borderColor: colors.leaf, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 2, backgroundColor: colors.white, pointerEvents: 'none' },
});
