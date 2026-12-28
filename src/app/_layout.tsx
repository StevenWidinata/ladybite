import '@/global.css';

import { Gantari_500Medium } from '@expo-google-fonts/gantari/500Medium';
import { Gantari_600SemiBold } from '@expo-google-fonts/gantari/600SemiBold';
import { Gantari_700Bold } from '@expo-google-fonts/gantari/700Bold';
import { LondrinaSolid_400Regular } from '@expo-google-fonts/londrina-solid/400Regular';
import { LondrinaSolid_900Black } from '@expo-google-fonts/londrina-solid/900Black';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Gantari_500Medium, Gantari_600SemiBold, Gantari_700Bold, LondrinaSolid_400Regular, LondrinaSolid_900Black,
  });
  // A missing font is no reason to keep the shop waiting.
  if (!loaded && !error) return null;
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, animation: 'none', title: 'Ladybite' }} />
    </>
  );
}
