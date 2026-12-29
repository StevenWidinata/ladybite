import { useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts } from '@/theme/tokens';

import { Button } from './controls';
import { T } from './text';

import buKum from '@assets/ui/bu-kum.png';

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
        hitSlop={8}
        onPress={() => setOpen(true)}
        style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [s.ask, (hovered || pressed) && { backgroundColor: colors.yellow }]}
      >
        <T size={19} style={{ fontFamily: fonts.stamp, lineHeight: 22 }}>?</T>
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={s.shade}>
          <Pressable accessibilityLabel="Tutup penjelasan" style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
          <View role="dialog" aria-modal accessibilityLabel={title} style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
            <View style={s.head}>
              <Image source={buKum} alt="Bu Kum" resizeMode="contain" style={s.face} />
              <View style={{ flex: 1, gap: 4 }}>
                <T kind="small" color={colors.ink}>Bu Kum menjelaskan</T>
                <T kind="display" size={26} role="heading" aria-level={2}>{title}</T>
              </View>
            </View>
            <T>{text}</T>
            {example && (
              <View style={s.example}>
                <T kind="strong" size={14}>Contoh malam ini</T>
                <T>{example}</T>
              </View>
            )}
            <Button kind="ink" label="Mengerti" onPress={() => setOpen(false)} />
          </View>
        </View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  ask: {
    width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center',
  },
  shade: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(27, 21, 18, 0.45)' },
  sheet: {
    backgroundColor: colors.yellow, paddingHorizontal: 20, paddingTop: 18, gap: 14,
    width: '100%', maxWidth: 600, alignSelf: 'center',
  },
  head: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  face: { width: 64, height: 64 / (485 / 640) },
  example: { backgroundColor: colors.white, padding: 12, gap: 4 },
});
