import { Redirect, useRouter } from 'expo-router';

import { Choices } from '@/components/choices';
import { Button } from '@/components/controls';
import { Reasons, Shelf } from '@/components/evening-parts';
import { Block } from '@/components/layout';
import { Nota } from '@/components/nota';
import { Shell } from '@/components/shell';
import { REJECT_REASONS } from '@/features/evening/evening';
import { useEvening } from '@/features/evening/use-evening';

export default function RejectProposal() {
  const evening = useEvening();
  const router = useRouter();
  const plan = evening.s.proposal;
  if (!plan) return <Redirect href="/pemilik" />;
  return (
    <Shell
      role="pemilik"
      face="pak"
      title="Kurang pas di mana? Saya carikan yang lain."
      side={<><Shelf /><Reasons plan={plan} /></>}
      actions={<Button kind="quiet" label="Tidak jadi" onPress={() => router.replace('/pemilik')} />}
    >
      <Block title="Pilih alasan">
        <Choices
          label="Alasan menolak"
          options={REJECT_REASONS}
          onSelect={(reason) => {
            evening.reject(reason);
            router.replace('/pemilik');
          }}
        />
      </Block>
      <Nota plan={plan} number={plan.id} time={evening.now} />
    </Shell>
  );
}
