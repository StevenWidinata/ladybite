import { AgentSteps, ShopLog } from '@/components/evening-parts';
import { Shell } from '@/components/shell';
import { useWide } from '@/theme/use-wide';

export default function AgentNotes() {
  const wide = useWide();
  return (
    <Shell role="pemilik" title="Catatan malam ini" side={<ShopLog />}>
      <AgentSteps open />
      {!wide && <ShopLog />}
    </Shell>
  );
}
