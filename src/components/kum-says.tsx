import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { colors } from '@/theme/tokens';

import { T } from './text';

import buKum from '@assets/ui/bu-kum.png';

/** A short, warm line from Bu Kum. With two lines, one is chosen at random when the screen opens. */
export function KumSays({ lines }: { lines: [string, string] | [string] }) {
  const [pick] = useState(() => Math.floor(Math.random() * lines.length));
  return (
    <View style={s.strip}>
      <Image source={buKum} alt="" aria-hidden resizeMode="contain" style={s.face} />
      <View style={{ flex: 1 }}>
        <T kind="strong" size={14}>Bu Kum</T>
        <T>{lines[pick] ?? lines[0]}</T>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  strip: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.yellow, paddingVertical: 10, paddingHorizontal: 14, maxWidth: 520 },
  face: { width: 40, height: 40 / (485 / 640) },
});
