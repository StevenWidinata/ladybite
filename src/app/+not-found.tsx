import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { Button } from '@/components/controls';
import { KumPicture } from '@/components/kum';
import { T } from '@/components/text';
import { colors } from '@/theme/tokens';

/** For a mistyped or old link. */
export default function NotFound() {
  const router = useRouter();
  return (
    <View role="main" style={{ flex: 1, justifyContent: 'center', gap: 16, padding: 24, backgroundColor: colors.cream }}>
      <View style={{ width: '100%', maxWidth: 440, alignSelf: 'center', gap: 16 }}>
        <KumPicture face="dek" />
        <T kind="brand" role="heading" aria-level={1}>Halaman ini tidak ada.</T>
        <T>Tautannya mungkin salah ketik atau sudah lama. Roti dan pesananmu tetap aman.</T>
        <Button label="Ke halaman utama" onPress={() => router.replace('/')} style={{ alignSelf: 'flex-start', minWidth: 200 }} />
      </View>
    </View>
  );
}
