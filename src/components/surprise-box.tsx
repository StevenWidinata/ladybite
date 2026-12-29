import { StyleSheet, View } from 'react-native';

import { colors, fonts } from '@/theme/tokens';

import { Ink } from './ink';
import { T } from './text';

/** The closed gift box with its number on a white sticker over the ribbon. */
export function SurpriseBox({ no, width }: { no: number; width: number }) {
  const sticker = Math.round(width * 0.25);
  return (
    <View aria-hidden style={{ width }}>
      <Ink name="kotak" width={width} />
      <View
        style={[
          s.sticker,
          { width: sticker, height: sticker, borderRadius: sticker / 2, top: width * 0.27, left: (width - sticker) / 2 },
        ]}
      >
        <T size={sticker * 0.62} style={{ fontFamily: fonts.stamp, lineHeight: sticker * 0.72 }}>{no}</T>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  sticker: {
    position: 'absolute', backgroundColor: colors.white, borderWidth: 2, borderColor: colors.ink,
    alignItems: 'center', justifyContent: 'center',
  },
});
