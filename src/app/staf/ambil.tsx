import { useEffect } from 'react';

import { Shelf } from '@/components/evening-parts';
import { Pickup } from '@/components/pickup';
import { Shell } from '@/components/shell';
import { useEvening } from '@/features/evening/use-evening';

export default function PickupScreen() {
  const evening = useEvening();
  useEffect(() => () => evening.closeCamera(), [evening]);
  return (
    <Shell role="staf" face="mas" say="Siapa yang mau ambil roti?" compact side={<Shelf />}>
      <Pickup />
    </Shell>
  );
}
