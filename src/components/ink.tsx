import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@/theme/tokens';

import { inkArt, type InkArt, type InkName } from './ink-art';

type Props = {
  name: InkName;
  width: number;
  /** Stretches the drawing. Leave out to keep its proportions. */
  height?: number;
  color?: string;
  opacity?: number;
  style?: StyleProp<ViewStyle>;
};

/** A drawing in Pak Kum's pen. Decorative: the text beside it says the same. */
export function Ink({ name, width, height, color = colors.ink, opacity, style }: Props) {
  const art: InkArt = inkArt[name];
  return (
    <View aria-hidden style={[{ width, height: height ?? (width * art.height) / art.width, opacity }, style]}>
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${art.width} ${art.height}`}
        preserveAspectRatio={height ? 'none' : 'xMidYMid meet'}
      >
        {art.paths.map((p, i) => (
          <Path key={i} d={p.d} transform={p.transform} fill={!p.fill || p.fill === 'currentColor' ? color : p.fill} />
        ))}
      </Svg>
    </View>
  );
}
