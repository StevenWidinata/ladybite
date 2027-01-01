import { Gantari_400Regular } from '@expo-google-fonts/gantari/400Regular';
import { Gantari_600SemiBold } from '@expo-google-fonts/gantari/600SemiBold';
import { Gantari_700Bold } from '@expo-google-fonts/gantari/700Bold';
import { useFonts } from 'expo-font';

/** Only its Latin letters. The whole font is 1.7 MB. */
const Agbalumo_400Regular = require('@assets/fonts/agbalumo.ttf');

/** True when text may be drawn. A missing font is no reason to keep the shop waiting. */
export function useAppFonts() {
  const [loaded, error] = useFonts({ Gantari_400Regular, Gantari_600SemiBold, Gantari_700Bold, Agbalumo_400Regular });
  return loaded || !!error;
}
