import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { DemoControls } from '@/components/demo-controls';
import { Ink } from '@/components/ink';
import { Button } from '@/components/controls';
import { Block } from '@/components/layout';
import { Shell, type Role } from '@/components/shell';
import { T } from '@/components/text';
import { useEvening } from '@/features/evening/use-evening';
import { colors } from '@/theme/tokens';
import { useWide } from '@/theme/use-wide';

const roles: { role: Role; name: string; job: string }[] = [
  { role: 'staf', name: 'Staf', job: 'Hitung sisa roti dan serahkan pesanan' },
  { role: 'pemilik', name: 'Pemilik', job: 'ACC, ubah, atau tolak usulan Pak Kum' },
  { role: 'pembeli', name: 'Pembeli', job: 'Beli roti murah menjelang toko tutup' },
];

/** Everyone can try every role without an account. */
export default function ChooseRole() {
  const router = useRouter();
  const wide = useWide();
  const { newOffer } = useEvening();
  return (
    <Shell face="pak" say="Malam. Kamu siapa di toko ini?" side={<DemoControls />}>
      <Block title="Coba sebagai">
        {roles.map(({ role, name, job }) => (
          <Pressable key={role} role="link" onPress={() => router.replace(`/${role}`)} style={st.role}>
            {({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => (
              <>
                <T kind="display" size={34} color={hovered || pressed ? colors.red : colors.ink}>{name}</T>
                <T color={colors.muted}>{job}</T>
                {role === 'pembeli' && newOffer && <T kind="strong" color={colors.redDark}>Ada roti murah malam ini</T>}
                {(hovered || pressed) && <Ink name="underline" color={colors.red} width={120} height={9} />}
              </>
            )}
          </Pressable>
        ))}
      </Block>
      <Block title="Punya akun?">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Button kind="pale" label="Masuk" onPress={() => router.replace('/masuk')} />
          <Button kind="pale" label="Daftar" onPress={() => router.replace('/daftar')} />
        </View>
      </Block>
      {!wide && <DemoControls />}
    </Shell>
  );
}

const st = StyleSheet.create({ role: { minHeight: 84, paddingVertical: 8, justifyContent: 'center' } });
