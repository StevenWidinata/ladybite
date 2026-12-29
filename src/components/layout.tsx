import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { inkArt } from './ink-art';
import { Ink } from './ink';
import { T } from './text';

import { colors } from '@/theme/tokens';

export function Block({ title, help, children }: { title: string; help?: ReactNode; children: ReactNode }) {
  return (
    <View>
      <View style={s.label}>
        <T kind="bold" role="heading" aria-level={2} style={{ marginBottom: 6 }}>{title}</T>
        {help}
      </View>
      {children}
    </View>
  );
}

/** Label on the left, control or value on the right. */
export function Row({ label, note, help, children }: { label: string; note?: string; help?: ReactNode; children: ReactNode }) {
  return (
    <View style={s.row}>
      <View style={{ flex: 1 }}>
        <View style={s.label}>
          <T>{label}</T>
          {help}
        </View>
        {note && <T kind="small">{note}</T>}
      </View>
      {children}
    </View>
  );
}

const TALLIES = [1, 2, 3, 4, 5] as const;

/** Turus: counts the way a shop does it by hand, in groups of five. */
export function Tally({ n, scale = 0.38, color = colors.ink }: { n: number; scale?: number; color?: string }) {
  if (n < 1) return <T kind="strong">Kosong</T>;
  const groups = [...Array<5>(Math.floor(n / 5)).fill(5), ...TALLIES.filter((t) => t < 5 && t === n % 5)];
  return (
    <View role="img" accessibilityLabel={String(n)} style={[s.tally, { columnGap: 16 * scale + 4, rowGap: 12 * scale }]}>
      {groups.map((t, i) => (
        <Ink key={i} name={`tally${t}`} color={color} width={inkArt[`tally${t}`].width * scale} />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 58 },
  label: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tally: { flexDirection: 'row', flexWrap: 'wrap', flexShrink: 1 },
});
