/**
 * Flat printing inks. Yellow is where the Kum family talks, white is the work,
 * pink is the carbon receipt, red is for approval and warnings.
 */
export const colors = {
  ink: '#1b1512',
  muted: '#645a52',
  yellow: '#f4c534',
  pink: '#f7cdbd',
  red: '#c5301d',
  redDark: '#a92413',
  soft: '#f0ebe4',
  line: '#ddd6cd',
  /** Donated bread and bread nobody took, in charts. */
  crust: '#c98414',
  left: '#8a7f76',
  white: '#ffffff',
} as const;

export const fonts = {
  display: 'LondrinaSolid_400Regular',
  stamp: 'LondrinaSolid_900Black',
  body: 'Gantari_500Medium',
  strong: 'Gantari_600SemiBold',
  bold: 'Gantari_700Bold',
} as const;

/** From this width the character gets a wall of its own, on the left. */
export const WIDE = 900;
/** From this width the extra context fits beside the work instead of below it. */
export const ROOMY = 1180;
