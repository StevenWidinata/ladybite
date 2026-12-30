import { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radius } from '@/theme/tokens';

import { Button } from './controls';
import { Icon } from './icon';
import { KumHead } from './kum';
import { T } from './text';

export type HelpText = { title: string; text: string; example?: string };

/** A "?" that calls Bu Kum, who explains one rule with an example. */
export function Help({ title, text, example }: HelpText) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  return (
    <>
      <Pressable
        role="button"
        accessibilityLabel={`Penjelasan ${title}`}
        onPress={() => setOpen(true)}
        style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [s.ask, (hovered || pressed) && { backgroundColor: colors.soft }]}
      >
        <Icon name="help" size={20} color={colors.muted} />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={s.shade}>
          <Pressable accessibilityLabel="Tutup penjelasan" style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
          <View role="dialog" aria-modal accessibilityLabel={title} style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
            <View style={s.head}>
              <KumHead face="bu" />
              <View style={{ flex: 1, }}>
                <T kind="small">Bu Kum menjelaskan</T>
                <T kind="heading" role="heading" aria-level={2}>{title}</T>
              </View>
            </View>
            <T>{text}</T>
            {example && (
              <View style={s.example}>
                <T kind="label">Contoh malam ini</T>
                <T>{example}</T>
              </View>
            )}
            <Button label="Mengerti" onPress={() => setOpen(false)} />
          </View>
        </View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  ask: {
    width: 44, height: 44, marginVertical: -8, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center',
  },
  shade: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(28, 33, 29, 0.45)' },
  sheet: {
    backgroundColor: colors.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 20, paddingTop: 20, gap: 16,
    width: '100%', maxWidth: 600, alignSelf: 'center',
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  example: { backgroundColor: colors.page, borderRadius: radius.control, padding: 14, gap: 4 },
});
