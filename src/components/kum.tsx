import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { colors, radius } from '@/theme/tokens';

import { T } from './text';

type Look = { name: string; head: ImageSourcePropType };
const looks = {
  pak: { name: 'Pak Kum', head: require('@assets/kum/pak-kum.webp') },
  capek: { name: 'Pak Kum', head: require('@assets/kum/pak-kum-capek.webp') },
  panik: { name: 'Pak Kum', head: require('@assets/kum/pak-kum-panik.webp') },
  senang: { name: 'Pak Kum', head: require('@assets/kum/pak-kum-senang.webp') },
  bu: { name: 'Bu Kum', head: require('@assets/kum/bu-kum.webp') },
  dek: { name: 'Dek Kum', head: require('@assets/kum/dek-kum.webp') },
  mas: { name: 'Mas Kum', head: require('@assets/kum/mas-kum.webp') },
  mbah: { name: 'Mbah Kum', head: require('@assets/kum/mbah-kum.webp') },
} satisfies Record<string, Look>;

export type Face = keyof typeof looks;

export function KumHead({ face, size = 52 }: { face: Face; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.leafSoft, overflow: 'hidden' }}>
      <Image source={looks[face].head} alt={looks[face].name} style={{ width: size * 0.84, height: size * 0.84, marginLeft: size * 0.08, marginTop: size * 0.11 }} />
    </View>
  );
}

const pictures = {
  senang: { source: require('@assets/mascot/pak-kum-senang.png'), ratio: 582 / 640 },
  dek: { source: require('@assets/mascot/dek-kum.png'), ratio: 415 / 640 },
  mbah: { source: require('@assets/mascot/mbah-kum.png'), ratio: 640 / 585 },
} satisfies Partial<Record<Face, { source: ImageSourcePropType; ratio: number }>>;

/** The whole character, only for an empty screen or a good ending. */
export function KumPicture({ face }: { face: keyof typeof pictures }) {
  const { source, ratio } = pictures[face];
  const height = 148;
  return <Image source={source} alt="" aria-hidden resizeMode="contain" style={{ height, width: height * ratio, alignSelf: 'center' }} />;
}

/** One warm line from Bu Kum, about something that is true right now. */
export function KumSays({ text }: { text: string }) {
  return (
    <View style={s.says}>
      <KumHead face="bu" size={44} />
      <View style={{ flex: 1 }}>
        <T kind="label">Bu Kum</T>
        <T>{text}</T>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  says: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 16, borderRadius: radius.card, backgroundColor: colors.white },
});
