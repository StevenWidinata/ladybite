import { PriceList } from '@/components/evening-parts';
import { OrderList } from '@/components/order-list';
import { Shell } from '@/components/shell';

export default function Orders() {
  return (
    <Shell role="pembeli" title="Pesananmu" side={<PriceList />}>
      <OrderList title="Malam ini" />
    </Shell>
  );
}
