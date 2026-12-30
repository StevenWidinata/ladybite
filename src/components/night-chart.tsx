import { StyleSheet, View } from 'react-native';

import { rupiah } from '@/features/evening/evening';
import { dateText, type Night } from '@/features/evening/history';
import { colors } from '@/theme/tokens';

import { T } from './text';

const parts = [
  { key: 'sold', label: 'Terjual', color: colors.leaf },
  { key: 'donated', label: 'Didonasikan', color: colors.leafMid },
  { key: 'wasted', label: 'Tersisa', color: colors.red },
] as const;

/** One bar per evening, newest first. Every number is also written out below its bar. */
export function NightChart({ nights }: { nights: Night[] }) {
  const most = Math.max(1, ...nights.map((n) => n.atRisk));
  return (
    <View style={{ gap: 18 }}>
      <View aria-hidden style={s.legend}>
        {parts.map((p) => (
          <View key={p.key} style={s.key}>
            <View style={[s.swatch, { backgroundColor: p.color }]} />
            <T kind="small" color={colors.ink}>{p.label}</T>
          </View>
        ))}
      </View>
      {nights.toReversed().map((night, i) => (
        <View key={nights.length - i} style={{ gap: 6 }}>
          <View style={s.head}>
            <T kind="strong">{dateText(night.date)}</T>
            <T kind="strong">{rupiah(night.revenue)}</T>
          </View>
          {night.atRisk > 0 && (
            <View aria-hidden style={[s.bar, { width: `${(night.atRisk / most) * 100}%` }]}>
              {parts.map((p) => night[p.key] > 0 && <View key={p.key} style={{ flex: night[p.key], backgroundColor: p.color }} />)}
            </View>
          )}
          <T kind="small">
            {night.atRisk
              ? parts.filter((p) => night[p.key] > 0).map((p) => `${rupiah(night[p.key]).slice(2)} ${p.label.toLowerCase()}`).join(', ')
              : 'Tidak ada roti yang berisiko sisa'}
          </T>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4 },
  key: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 14, height: 14, borderRadius: 4 },
  head: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  bar: { flexDirection: 'row', gap: 2, height: 16, borderRadius: 4, overflow: 'hidden' },
});
