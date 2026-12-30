import Svg, { Path } from 'react-native-svg';

import { colors } from '@/theme/tokens';

/** One set, drawn on a 24 grid with one line width. */
const paths = {
  tonight: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2',
  notes: 'M6 3h12v18H6zM9.500 8h5M9.500 12h5M9.500 16h3',
  impact: 'M5 20v-6M12 20V4M19 20v-9',
  shop: 'M4 10v10h16V10M3 10l2-6h14l2 6M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M10 20v-5h4v5',
  camera: 'M4 7h3.500L9 4.500h6L16.500 7H20v12H4zM12 9.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7',
  bag: 'M5 8h14l1 13H4zM8.500 10.500V7a3.500 3.500 0 0 1 7 0v3.500',
  ticket: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2z',
  bread: 'M4 11a4 4 0 0 1 3-6h10a4 4 0 0 1 3 6l-1 1v7H5v-7z',
  user: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4.500 20.500a7.500 7.500 0 0 1 15 0',
  next: 'M9 5l7 7-7 7',
  back: 'M15 5l-7 7 7 7',
  check: 'M5 12.500l4.500 4.500L19 7',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  help: 'M9 9.200a3 3 0 1 1 4.200 2.800c-.8.400-1.200 1-1.200 2M12 17.200v.1',
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, size = 24, color = colors.ink }: { name: IconName; size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <Path d={paths[name]} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
