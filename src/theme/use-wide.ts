import { useWindowDimensions } from 'react-native';

import { ROOMY, WIDE } from './tokens';

export const useWide = () => useWindowDimensions().width >= WIDE;
export const useRoomy = () => useWindowDimensions().width >= ROOMY;
