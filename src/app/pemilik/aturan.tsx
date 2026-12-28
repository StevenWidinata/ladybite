import { Check, Stepper } from '@/components/controls';
import { ShopLog } from '@/components/evening-parts';
import { Block, Row } from '@/components/layout';
import { Shell } from '@/components/shell';
import { OFFER_NOTES, OFFER_TYPES, rupiah, type OfferType } from '@/features/evening/evening';
import { useEvening } from '@/features/evening/use-evening';

export default function ShopRules() {
  const evening = useEvening();
  const { maxDiscount, floor, types } = evening.s.rules;
  return (
    <Shell role="pemilik" face="bu" say="Bu Kum yang pegang aturan." compact side={<ShopLog />}>
      <Block title="Batas untuk agen">
        <Row label="Diskon maksimum">
          <Stepper name="diskon maksimum" value={`${maxDiscount}%`} onChange={(d) => evening.changeMaxDiscount(d * 5)} />
        </Row>
        <Row label="Harga terendah">
          <Stepper name="harga terendah" value={rupiah(floor)} onChange={(d) => evening.changeFloor(d * 1000)} />
        </Row>
      </Block>
      <Block title="Yang boleh diusulkan">
        {(Object.keys(OFFER_TYPES) as OfferType[]).map((type) => (
          <Check
            key={type}
            label={OFFER_TYPES[type]}
            note={OFFER_NOTES[type]}
            checked={types[type]}
            onPress={() => evening.toggleOfferType(type)}
          />
        ))}
      </Block>
    </Shell>
  );
}
