import { StyleSheet, View } from 'react-native';

import { colors, fonts } from '@/theme/tokens';

import { Picture } from './picture';
import { T } from './text';

/** The closed gift box with its number on a white sticker over the ribbon. */
export function SurpriseBox({ no, width, faded }: { no: number; width: number; faded?: boolean }) {
  const sticker = Math.round(width * 0.27);
  return (
    <View aria-hidden style={{ width }}>
      <Picture name="kotak" width={width} faded={faded} />
      <View style={[s.sticker, { width: sticker, height: sticker, borderRadius: sticker / 2, top: width * 0.26, left: (width - sticker) / 2 }]}>
        <T style={{ fontFamily: fonts.bold, fontSize: sticker * 0.58, lineHeight: sticker * 0.8 }}>{no}</T>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  sticker: { position: 'absolute', backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
});
