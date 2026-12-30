import { Children, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors, radius } from '@/theme/tokens';

import { tallyArt } from './tally-art';
import { T } from './text';

export function Block({ title, help, children }: { title: string; help?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <View style={s.label}>
        <T kind="heading" role="heading" aria-level={2} style={{ flexShrink: 1 }}>{title}</T>
        {help}
      </View>
      {children}
    </View>
  );
}

/** Things of the same kind on one white sheet, with a thin line between rows. */
export function List({ children }: { children: ReactNode }) {
  return (
    <View style={s.list}>
      {Children.toArray(children).map((child, i) => <View key={i} style={[s.item, i > 0 && s.itemLine]}>{child}</View>)}
    </View>
  );
}

const tones = {
  plain: colors.white,
  good: colors.leafSoft,
  look: colors.amberSoft,
  bad: colors.redSoft,
};

export function Note({ tone = 'plain', title, children, alert }: { tone?: keyof typeof tones; title?: string; children?: ReactNode; alert?: boolean }) {
  return (
    <View role={alert ? 'alert' : undefined} style={[s.note, { backgroundColor: tones[tone] }]}>
      {title && <T kind="strong">{title}</T>}
      {children}
    </View>
  );
}

/** Label on the left, control or value on the right. */
export function Row({ label, note, help, children }: { label: string; note?: string; help?: ReactNode; children: ReactNode }) {
  return (
    <View style={s.row}>
      <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 100 }}>
        <View style={s.label}>
          <T style={{ flexShrink: 1 }}>{label}</T>
          {help}
        </View>
        {note && <T kind="small">{note}</T>}
      </View>
      <View style={{ marginLeft: 'auto' }}>{children}</View>
    </View>
  );
}

/** A few numbers that belong together. */
export function Figures({ items }: { items: [label: string, value: string | number][] }) {
  return (
    <View style={[s.list, s.figures]}>
      {items.map(([label, value]) => (
        <View key={label} style={s.figure}>
          <T kind="small">{label}</T>
          <T kind="title">{value}</T>
        </View>
      ))}
    </View>
  );
}

const TALLIES = [1, 2, 3, 4, 5] as const;

/** Turus: counts the way a shop does it by hand, in groups of five. */
export function Tally({ n, scale = 0.36, color = colors.ink }: { n: number; scale?: number; color?: string }) {
  if (n < 1) return <T kind="strong">Habis</T>;
  const groups = [...Array<5>(Math.floor(n / 5)).fill(5), ...TALLIES.filter((t) => t < 5 && t === n % 5)];
  return (
    <View role="img" accessibilityLabel={String(n)} style={[s.tally, { columnGap: 16 * scale + 4, rowGap: 12 * scale }]}>
      {groups.map((t, i) => {
        const art = tallyArt[t];
        return (
          <Svg key={i} aria-hidden width={art.width * scale} height={art.height * scale} viewBox={`0 0 ${art.width} ${art.height}`}>
            <Path d={art.d} fill={color} />
          </Svg>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  list: { backgroundColor: colors.white, borderRadius: radius.card, paddingHorizontal: 16 },
  item: { paddingVertical: 12 },
  itemLine: { borderTopWidth: 1, borderColor: colors.line },
  note: { borderRadius: radius.card, padding: 16, gap: 4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 48 },
  label: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  figures: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16, paddingVertical: 16 },
  figure: { minWidth: '50%', flexGrow: 1 },
  tally: { flexDirection: 'row', flexWrap: 'wrap', flexShrink: 1 },
});
