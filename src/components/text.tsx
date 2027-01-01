import { Text, type TextProps } from 'react-native';

import { colors, fonts } from '@/theme/tokens';

const numbers = { fontVariant: ['tabular-nums' as const] };
/** Four sizes in the whole app: 28, 20, 17 and 14. Only `brand` is a little larger, because its letters are smaller. */
const styles = {
  title: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.4, ...numbers },
  brand: { fontFamily: fonts.brand, fontSize: 30, lineHeight: 38, ...numbers },
  heading: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, letterSpacing: -0.1, ...numbers },
  strong: { fontFamily: fonts.strong, fontSize: 17, lineHeight: 24, ...numbers },
  body: { fontFamily: fonts.body, fontSize: 17, lineHeight: 25, ...numbers },
  label: { fontFamily: fonts.strong, fontSize: 14, lineHeight: 20, ...numbers },
  small: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted, ...numbers },
};

type Props = TextProps & { kind?: keyof typeof styles; color?: string };

export function T({ kind = 'body', color, style, ...rest }: Props) {
  return <Text {...rest} style={[{ color: colors.ink }, styles[kind], color ? { color } : null, style]} />;
}
