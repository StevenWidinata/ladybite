import { View } from 'react-native';

import { useAccount, useEvening } from '@/features/evening/use-evening';
import { colors } from '@/theme/tokens';

import { Button, Check } from './controls';
import { Block } from './layout';
import { T } from './text';

/** Lets a judge try any moment of the evening without waiting for it. */
export function DemoControls() {
  const evening = useEvening();
  const { account } = useAccount();
  const { clock, photoFails, member } = evening.s;
  if (account) {
    // Real buyers and staff share this evening, so only the owner moves the clock.
    return account.role === 'pemilik' && (
      <Block title="Jam toko">
        <T color={colors.muted}>Jam ini berlaku untuk semua HP yang masuk ke toko.</T>
        <Button
          kind="pale"
          label={clock === 0 ? 'Majukan jam ke 20.15' : clock === 1 ? 'Tutup toko pukul 21.00' : 'Mulai malam berikutnya'}
          onPress={() => (clock === 2 ? evening.startNextNight() : evening.advanceClock())}
          style={{ marginTop: 10 }}
        />
      </Block>
    );
  }
  return (
    <Block title="Mode demo">
      <T color={colors.muted}>Data contoh. Agen dan hitungan foto memakai AI, pembayaran masih simulasi.</T>
      <View style={{ gap: 6, marginVertical: 10 }}>
        <Button
          kind="pale"
          label={clock === 0 ? 'Majukan jam ke 20.15' : clock === 1 ? 'Majukan jam ke 21.00' : 'Mulai malam berikutnya'}
          onPress={() => (clock === 2 ? evening.startNextNight() : evening.advanceClock())}
        />
        <Button kind="pale" label="Habiskan penawaran" onPress={() => evening.sellOut()} />
        <Button kind="pale" label="Ulangi dari 19.00" onPress={() => evening.reset()} />
      </View>
      <Check label="Foto contoh terlalu gelap" checked={photoFails} onPress={() => evening.setPhotoFails(!photoFails)} />
      <Check label="Pembeli sudah terdaftar" checked={member} onPress={() => evening.setMember(!member)} />
    </Block>
  );
}
