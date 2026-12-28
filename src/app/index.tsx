import { useRouter } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { DemoControls } from '@/components/demo-controls';
import { Ink } from '@/components/ink';
import { Block } from '@/components/layout';
import { Shell, type Role } from '@/components/shell';
import { T } from '@/components/text';
import { colors } from '@/theme/tokens';
import { useWide } from '@/theme/use-wide';

const roles: { role: Role; name: string; job: string }[] = [
  { role: 'staf', name: 'Staf', job: 'Hitung sisa roti dan serahkan pesanan' },
  { role: 'pemilik', name: 'Pemilik', job: 'ACC, ubah, atau tolak usulan Pak Kum' },
  { role: 'pembeli', name: 'Pembeli', job: 'Beli roti murah menjelang toko tutup' },
];

/** Stands in for the login screen until accounts exist. */
export default function ChooseRole() {
  const router = useRouter();
  const wide = useWide();
  return (
    <Shell face="pak" say="Malam. Kamu siapa di toko ini?" side={<DemoControls />}>
      <Block title="Masuk sebagai">
        {roles.map(({ role, name, job }) => (
          <Pressable key={role} role="link" onPress={() => router.replace(`/${role}`)} style={st.role}>
            {({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => (
              <>
                <T kind="display" size={34} color={hovered || pressed ? colors.red : colors.ink}>{name}</T>
                <T color={colors.muted}>{job}</T>
                {(hovered || pressed) && <Ink name="underline" color={colors.red} width={120} height={9} />}
              </>
            )}
          </Pressable>
        ))}
      </Block>
      {!wide && <DemoControls />}
    </Shell>
  );
}

const st = StyleSheet.create({ role: { minHeight: 84, paddingVertical: 8, justifyContent: 'center' } });
