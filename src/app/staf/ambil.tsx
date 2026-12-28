import { Shelf } from '@/components/evening-parts';
import { Pickup } from '@/components/pickup';
import { Shell } from '@/components/shell';

export default function PickupScreen() {
  return (
    <Shell role="staf" face="mas" say="Siapa yang mau ambil roti?" compact side={<Shelf />}>
      <Pickup />
    </Shell>
  );
}
