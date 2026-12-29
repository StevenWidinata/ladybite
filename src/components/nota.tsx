import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, PanResponder, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { OFFER_TYPES, PARTNER, PARTNER_ADDRESS, PARTNER_NOTE, rupiah, type Plan } from '@/features/evening/evening';
import { useEvening } from '@/features/evening/use-evening';
import { colors, fonts } from '@/theme/tokens';
import { useWide } from '@/theme/use-wide';

import { T } from './text';

type Props = {
  plan: Plan;
  number: number;
  time: string;
  /** Shows the approval stamp. */
  stamped?: boolean;
  /** With both, the nota can be dragged: right approves, left rejects. */
  onApprove?: () => void;
  onReject?: () => void;
};

const SWIPE = 110;
const native = Platform.OS !== 'web';

/** The proposal, written on a pink carbon receipt. */
export function Nota({ plan, number, time, stamped, onApprove, onReject }: Props) {
  const evening = useEvening();
  const wide = useWide();
  const free = plan.type === 'donate';
  const big = wide && !!(stamped || onApprove);

  const x = useRef(new Animated.Value(0)).current;
  const [lean, setLean] = useState<'approve' | 'reject' | null>(null);
  const latest = useRef({ onApprove, onReject });
  useEffect(() => {
    latest.current = { onApprove, onReject };
  });
  const [pan] = useState(() => {
    const release = (dx: number) => {
      setLean(null);
      if (dx > SWIPE) latest.current.onApprove?.();
      else if (dx < -SWIPE) latest.current.onReject?.();
      Animated.timing(x, { toValue: 0, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: native }).start();
    };
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        !!latest.current.onApprove && Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderMove: (_, g) => {
        x.setValue(g.dx);
        setLean(g.dx > 40 ? 'approve' : g.dx < -40 ? 'reject' : null);
      },
      onPanResponderRelease: (_, g) => release(g.dx),
      onPanResponderTerminate: () => release(0),
    });
  });
  const rotate = x.interpolate({ inputRange: [-300, 300], outputRange: ['-7deg', '7deg'] });

  return (
    <Animated.View
      {...pan.panHandlers}
      style={[s.paper, big && s.paperBig, !!onApprove && s.grab, { transform: [{ translateX: x }, { rotate }] }]}
    >
      <View style={s.head}>
        <T kind="display" size={big ? 38 : 28} role="heading" aria-level={2} style={{ flexShrink: 1 }}>{OFFER_TYPES[plan.type]}</T>
        <T kind="small" color={colors.ink}>Nota {number}, {time}</T>
      </View>
      <Line
        head
        cells={['Banyak', 'Nama roti', free ? 'Untuk' : 'Harga normal']}
      />
      {plan.items.map((item) => {
        const product = evening.product(item.id);
        return (
          <Line key={item.id} cells={[String(item.qty), product.name, free ? 'Donasi' : rupiah(item.qty * product.price)]} />
        );
      })}
      <View style={s.total}>
        <T style={{ flexShrink: 1 }}>
          {free
            ? `${plan.units} roti untuk`
            : plan.perPack > 1
              ? `${Math.floor(plan.units / plan.perPack)} paket isi ${plan.perPack}, per paket`
              : `${plan.units} roti, masing-masing`}
        </T>
        <T kind="display" size={big ? 34 : 25} style={{ flexShrink: 1, textAlign: 'right' }}>
          {free ? PARTNER : plan.perPack > 1 ? rupiah(plan.price) : `Diskon ${plan.discount}%`}
        </T>
      </View>
      {free && (
        <T kind="small" color={colors.ink} style={{ marginTop: 8 }}>
          {PARTNER_ADDRESS}. Dijemput pukul 21.15. ({PARTNER_NOTE})
        </T>
      )}
      {(stamped || lean === 'approve') && <Stamp label="ACC" big={big} land={stamped} />}
      {lean === 'reject' && <Stamp label="Tolak" big={big} left />}
    </Animated.View>
  );
}

function Line({ cells, head }: { cells: [string, string, string]; head?: boolean }) {
  const kind = head ? 'strong' : 'body';
  const size = head ? 14 : 16;
  return (
    <View style={[s.line, head && s.lineHead]}>
      <T kind={kind} size={size} style={{ width: 70 }}>{cells[0]}</T>
      <T kind={kind} size={size} style={{ flex: 1 }}>{cells[1]}</T>
      <T kind={kind} size={size} style={{ fontVariant: ['tabular-nums'] }}>{cells[2]}</T>
    </View>
  );
}

/** Gaps where the rubber did not touch the paper. Fixed, so it never flickers. */
const gaps = Array.from({ length: 70 }, (_, i) => ({
  cx: (i * 61.8) % 100,
  cy: (i * 38.2 + (i % 7) * 9) % 100,
  r: 0.5 + ((i * 7) % 5) * 0.28,
}));

function Stamp({ label, big, land, left }: { label: string; big: boolean; land?: boolean; left?: boolean }) {
  const [scale] = useState(() => new Animated.Value(land ? 1.7 : 1));
  useEffect(() => {
    if (!land) return;
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!active) return;
      if (reduce) scale.setValue(1);
      else Animated.timing(scale, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
    });
    return () => {
      active = false;
    };
  }, [land, scale]);
  const color = left ? colors.ink : colors.red;
  return (
    <Animated.View
      style={[
        s.stamp,
        big ? { right: 130, top: 104 } : { right: 92, top: 78 },
        left && { right: undefined, left: 26 },
        { borderColor: color, transform: [{ rotate: left ? '9deg' : '-13deg' }, { scale }] },
      ]}
    >
      <T kind="display" size={big ? 74 : 46} color={color} style={{ fontFamily: fonts.stamp }}>{label}</T>
      <Svg style={s.gaps} width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        {gaps.map((g, i) => <Circle key={i} {...g} fill={colors.pink} />)}
      </Svg>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  paper: { backgroundColor: colors.pink, padding: 18, marginHorizontal: -6 },
  paperBig: { padding: 26, marginHorizontal: 0 },
  grab: Platform.select({ web: { userSelect: 'none', touchAction: 'pan-y', cursor: 'grab' } as object, default: {} }),
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginBottom: 10 },
  line: { flexDirection: 'row', gap: 8, paddingVertical: 5 },
  lineHead: { borderTopWidth: 1.5, borderBottomWidth: 1.5, borderColor: colors.ink, marginBottom: 4 },
  total: {
    flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12,
    borderTopWidth: 1.5, borderColor: colors.ink, marginTop: 6, paddingTop: 10,
  },
  stamp: { position: 'absolute', borderWidth: 5, paddingHorizontal: 14, paddingVertical: 2, pointerEvents: 'none' },
  gaps: { position: 'absolute', left: 0, top: 0 },
});
