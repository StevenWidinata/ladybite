import { StyleSheet, View } from 'react-native';

import { useEvening } from '@/features/evening/use-evening';
import { colors, radius } from '@/theme/tokens';

import { T } from './text';

/** Sits just above the buttons, near the thumb that caused it. Always mounted, so screen readers hear it. */
export function Toast() {
  const { toast } = useEvening().s;
  return (
    <View role="status" aria-live="polite" style={s.place}>
      {!!toast && <View style={s.toast}><T kind="strong" color={colors.white} style={{ textAlign: 'center' }}>{toast}</T></View>}
    </View>
  );
}

const s = StyleSheet.create({
  place: { position: 'absolute', zIndex: 5, pointerEvents: 'none', left: 16, right: 16, bottom: 12, alignItems: 'center' },
  toast: { backgroundColor: colors.ink, borderRadius: radius.control, paddingHorizontal: 16, paddingVertical: 12, maxWidth: 440 },
});
