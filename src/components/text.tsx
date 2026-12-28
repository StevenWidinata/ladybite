import { Text, type TextProps } from 'react-native';

import { colors, fonts } from '@/theme/tokens';

const styles = {
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23 },
  strong: { fontFamily: fonts.strong, fontSize: 16, lineHeight: 22 },
  bold: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22, fontVariant: ['tabular-nums' as const] },
  small: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: colors.muted },
  display: { fontFamily: fonts.display, fontSize: 30, lineHeight: 33 },
};

type Props = TextProps & { kind?: keyof typeof styles; size?: number; color?: string };

export function T({ kind = 'body', size, color, style, ...rest }: Props) {
  return (
    <Text
      {...rest}
      style={[
        { color: colors.ink },
        styles[kind],
        size ? { fontSize: size, lineHeight: Math.round(size * (kind === 'display' ? 1.06 : 1.4)) } : null,
        color ? { color } : null,
        style,
      ]}
    />
  );
}
