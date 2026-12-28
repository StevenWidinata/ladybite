import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useEvening } from '@/features/evening/use-evening';
import { colors } from '@/theme/tokens';

import { T } from './text';

/** Always mounted, so screen readers hear the message when it appears. */
export function Toast({ wide }: { wide?: boolean }) {
  const { toast } = useEvening().s;
  const insets = useSafeAreaInsets();
  return (
    <View role="status" aria-live="polite" style={[s.place, wide ? s.corner : { top: insets.top + 8, left: 12, right: 12 }]}>
      {!!toast && (
        <View style={s.toast}>
          <T kind="strong" color={colors.white}>{toast}</T>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  place: { position: 'absolute', zIndex: 5, pointerEvents: 'none' },
  corner: { right: 40, bottom: 28 },
  toast: { backgroundColor: colors.ink, borderRadius: 3, paddingHorizontal: 14, paddingVertical: 8 },
});
