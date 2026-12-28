import { AgentSteps, ShopLog } from '@/components/evening-parts';
import { Shell } from '@/components/shell';
import { useWide } from '@/theme/use-wide';

export default function AgentNotes() {
  const wide = useWide();
  return (
    <Shell role="pemilik" face="pak" say="Ini semua yang saya kerjakan malam ini." compact side={<ShopLog />}>
      <AgentSteps />
      {!wide && <ShopLog />}
    </Shell>
  );
}
