import { Platform } from 'react-native';

/**
 * Every colour has one job. The hues come from a ladybird on a leaf and from bread.
 *
 * leaf   bread is saved, or this step saves it. The main button is always leaf.
 * amber  running out of time, or needs a look.
 * red    lost, failed, or cannot be undone. Never a normal button.
 * The rest is neutral, so these three are noticed.
 */
export const colors = {
  ink: '#1c211d',
  muted: '#5a625b',
  page: '#f4f6f1',
  /** The page for buyers, warm like the download page. The shop's own screens stay calm. */
  cream: '#fff6e3',
  white: '#ffffff',
  /** Quiet buttons and anything that can be pressed but is not the main step. */
  soft: '#e8ece4',
  softDark: '#dbe1d6',
  line: '#e1e6dd',
  /** Edges of boxes people must find: fields, checkboxes. 3:1 on white. */
  edge: '#7f8a80',
  leaf: '#1d6a43',
  leafDark: '#15512f',
  leafSoft: '#e0efe4',
  /** Donated: saved too, but without money. */
  leafMid: '#7fb893',
  amber: '#d9962a',
  amberSoft: '#fcedcb',
  amberText: '#7a4b00',
  red: '#b3261e',
  redSoft: '#fae6e3',
} as const;

// Until the font arrives, browsers show the sans serif of the device.
const family = (name: string) => (Platform.OS === 'web' ? `${name}, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` : name);

/**
 * Gantari: a sans serif of normal width from an Indonesian foundry. One family, three weights.
 * Agbalumo is only for the name Ladybite and for the titles buyers see.
 */
export const fonts = {
  body: family('Gantari_400Regular'),
  strong: family('Gantari_600SemiBold'),
  bold: family('Gantari_700Bold'),
  brand: family('Agbalumo_400Regular'),
} as const;

export const radius = { control: 12, card: 16 } as const;

/** From this width the menu moves to the side. */
export const WIDE = 900;
/** From this width the extra context fits beside the work instead of below it. */
export const ROOMY = 1120;
