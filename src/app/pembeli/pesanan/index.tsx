import { PriceList } from '@/components/evening-parts';
import { OrderList } from '@/components/order-list';
import { Shell } from '@/components/shell';

export default function Orders() {
  return (
    <Shell role="pembeli" face="dek" say="Ini pesanan kamu." compact side={<PriceList />}>
      <OrderList />
    </Shell>
  );
}
