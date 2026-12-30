import { StyleSheet, View } from 'react-native';

import { useEvening } from '@/features/evening/use-evening';
import { colors } from '@/theme/tokens';

import { T } from './text';

const EVENING = 120;

/** How much of the evening is left. It turns amber in the last hour, when bread has to go. */
export function ClosingTime() {
  const { now, closed, minutesLeft } = useEvening();
  const late = minutesLeft <= 60;
  return (
    <View style={{ gap: 6, flex: 1 }}>
      <T kind="small" color={colors.ink}>
        <T kind="label">{now}</T>{closed ? ', toko tutup' : `, ${minutesLeft} menit lagi tutup`}
      </T>
      <View aria-hidden style={s.track}>
        <View style={[s.gone, { width: `${Math.max(0, Math.min(1, 1 - minutesLeft / EVENING)) * 100}%`, backgroundColor: closed ? colors.edge : late ? colors.amber : colors.leaf }]} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  track: { height: 4, borderRadius: 2, backgroundColor: colors.softDark, overflow: 'hidden' },
  gone: { height: 4, borderRadius: 2 },
});
