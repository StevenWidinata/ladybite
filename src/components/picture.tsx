import { Image } from 'react-native';

import { breadPictures } from './bread-pictures';

/** A drawing of a bread. Decorative: its name is always written beside it. */
export function Picture({ name, width, faded }: { name: keyof typeof breadPictures; width: number; faded?: boolean }) {
  return (
    <Image source={breadPictures[name]} alt="" aria-hidden resizeMode="contain" style={{ width, height: (width * 134) / 236, opacity: faded ? 0.35 : 1 }} />
  );
}
