import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/controls';
import { DemoControls } from '@/components/demo-controls';
import { Icon, type IconName } from '@/components/icon';
import { Block, List, Note } from '@/components/layout';
import { mayOpen, Shell, type Role } from '@/components/shell';
import { T } from '@/components/text';
import { leaveShop, retryShop, useAccount, useEvening } from '@/features/evening/use-evening';
import { colors } from '@/theme/tokens';
import { useWide } from '@/theme/use-wide';

const roles: { role: Role; name: string; job: string; icon: IconName }[] = [
  { role: 'staf', name: 'Staf', job: 'Hitung sisa roti dan serahkan pesanan', icon: 'camera' },
  { role: 'pemilik', name: 'Pemilik', job: 'Setujui, ubah, atau tolak usulan Pak Kum', icon: 'shop' },
  { role: 'pembeli', name: 'Pembeli', job: 'Beli roti murah menjelang toko tutup', icon: 'bag' },
];

/** Everyone can try every role without an account. */
export default function ChooseRole() {
  const router = useRouter();
  const wide = useWide();
  const { newOffer } = useEvening();
  const { account, unreachable } = useAccount();
  // Only as much of the name as fits beside Pak Kum.
  const names = (account?.name ?? '').split(' ');
  const hello = [names.slice(0, 2).join(' '), names[0]].find((n) => n && n.length <= 10);
  const shown = roles.filter((r) => !account || mayOpen(account.role, r.role))
    .sort((a, b) => Number(b.role === account?.role) - Number(a.role === account?.role));
  const doors = [
    { title: 'Saya mau beli roti', rows: shown.filter((r) => r.role === 'pembeli') },
    { title: 'Saya dari toko', note: 'Toko asli hanya bisa dibuka dengan akun dari toko.', rows: shown.filter((r) => r.role !== 'pembeli') },
  ].filter((door) => door.rows.length);
  return (
    <Shell
      face="pak"
      title={account ? (hello ? `Malam, ${hello}. Mau buka apa?` : 'Malam. Mau buka apa?') : 'Malam ini masih ada roti sisa. Saya bantu supaya tidak terbuang.'}
      side={<DemoControls />}
    >
      {unreachable && (
        <Note tone="look" title="Toko bersama tidak bisa dihubungi" alert>
          <T>Kamu masih masuk, tapi yang terlihat sekarang mode demo di perangkat ini.</T>
          <Button kind="pale" label="Coba lagi" onPress={retryShop} style={{ marginTop: 8, alignSelf: 'flex-start' }} />
        </Note>
      )}
      {!account && !unreachable && <T>Tanpa akun, semua di sini hanya demo. Pesanan tidak sampai ke toko.</T>}
      {doors.map((door) => (
        <Block key={door.title} title={account ? 'Buka sebagai' : door.title}>
          {!account && door.note && <T color={colors.muted}>{door.note}</T>}
          <List>
            {door.rows.map(({ role, name, job, icon }) => (
              <Pressable key={role} role="link" onPress={() => router.replace(`/${role}`)} style={({ pressed }) => [st.role, pressed && { opacity: 0.6 }]}>
                <View style={st.icon}><Icon name={icon} color={colors.leafDark} /></View>
                <View style={{ flex: 1 }}>
                  <T kind="strong">{name}</T>
                  <T kind="small">{job}</T>
                  {role === 'pembeli' && newOffer && <T kind="label" color={colors.leaf}>Ada roti murah malam ini</T>}
                </View>
                <Icon name="next" size={20} color={colors.muted} />
              </Pressable>
            ))}
          </List>
        </Block>
      ))}
      <Block title={account || unreachable ? 'Akun' : 'Punya akun?'}>
        {account || unreachable ? (
          <View style={{ gap: 8, alignItems: 'flex-start' }}>
            {account && <T style={{ maxWidth: '100%' }}>Masuk sebagai {account.name}</T>}
            <Button kind="pale" label="Keluar" onPress={() => void leaveShop()} />
          </View>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Button kind="pale" label="Masuk" onPress={() => router.replace('/masuk')} />
            <Button kind="pale" label="Daftar" onPress={() => router.replace('/daftar')} />
          </View>
        )}
      </Block>
      {!wide && <DemoControls />}
    </Shell>
  );
}

const st = StyleSheet.create({
  role: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 14 },
  icon: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.leafSoft, alignItems: 'center', justifyContent: 'center' },
});
