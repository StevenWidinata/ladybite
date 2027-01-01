import { useRouter } from 'expo-router';

import { Button, Check, Stepper } from '@/components/controls';
import { ShopLog } from '@/components/evening-parts';
import { Help } from '@/components/help';
import { Block, List, Row } from '@/components/layout';
import { Shell } from '@/components/shell';
import { OFFER_NOTES, OFFER_TYPES, rupiah, type OfferType } from '@/features/evening/evening';
import { useEvening } from '@/features/evening/use-evening';
import { useWide } from '@/theme/use-wide';

export default function ShopRules() {
  const evening = useEvening();
  const router = useRouter();
  const wide = useWide();
  const { maxDiscount, floor, types } = evening.s.rules;
  const products = evening.s.products.filter((p) => p.active);
  const priciest = [...products].sort((a, b) => b.price - a.price)[0];
  const cheapest = [...products].sort((a, b) => a.price - b.price)[0];
  const lowest = cheapest && evening.discounted(cheapest, maxDiscount);
  return (
    <Shell role="pemilik" title="Batas untuk Pak Kum" side={<ShopLog />}>
      {!wide && <Button kind="pale" label="Lihat daftar roti" onPress={() => router.replace('/pemilik/roti')} />}
      <Block title="Harga">
<List>
        <Row
          label="Diskon maksimum"
          help={<Help
            title="Diskon maksimum"
            text="Pak Kum boleh memberi potongan harga, tapi tidak lebih besar dari angka ini. Semakin besar diskonnya, semakin cepat roti laku, tapi uang masuk lebih sedikit."
            example={priciest && `${priciest.name} ${rupiah(priciest.price)} dengan diskon ${maxDiscount}% paling murah dijual ${rupiah(evening.discounted(priciest, maxDiscount))}.`}
          />}
        >
          <Stepper name="diskon maksimum" value={`${maxDiscount}%`} onChange={(d) => evening.changeMaxDiscount(d * 5)} />
        </Row>
        <Row
          label="Harga terendah"
          help={<Help
            title="Harga terendah"
            text="Setelah diskon, harga satu roti tidak boleh di bawah angka ini. Kalau usulan Pak Kum membuat satu roti lebih murah dari batas ini, usulannya ditolak oleh aturan dan dia mencari usulan lain."
            example={cheapest && `${cheapest.name} ${rupiah(cheapest.price)} dengan diskon ${maxDiscount}% jadi ${rupiah(lowest)}. ${lowest >= floor ? `Masih di atas ${rupiah(floor)}, jadi boleh.` : `Itu di bawah ${rupiah(floor)}, jadi tidak boleh.`}`}
          />}
        >
          <Stepper name="harga terendah" value={rupiah(floor)} onChange={(d) => evening.changeFloor(d * 1000)} />
        </Row>
        </List>
      </Block>
      <Block
        title="Yang boleh diusulkan"
        help={<Help
          title="Yang boleh diusulkan"
          text={`Pak Kum hanya mengusulkan cara yang dicentang di sini. ${OFFER_TYPES.pack}: isinya acak, pembeli hanya tahu roti apa saja yang mungkin ada di dalamnya. ${OFFER_TYPES.closed}: hanya pelanggan terdaftar yang melihat. ${OFFER_TYPES.donate}: roti diberikan gratis. ${OFFER_TYPES.open}: semua pembeli bisa melihat diskonnya.`}
          example={`Malam ini yang dicentang: ${(Object.keys(OFFER_TYPES) as OfferType[]).filter((t) => types[t]).map((t) => OFFER_TYPES[t]).join(', ') || 'belum ada'}.`}
        />}
      >
        <List>{(Object.keys(OFFER_TYPES) as OfferType[]).map((type) => (
          <Check
            key={type}
            label={OFFER_TYPES[type]}
            note={OFFER_NOTES[type]}
            checked={types[type]}
            onPress={() => evening.toggleOfferType(type)}
          />
        ))}</List>
      </Block>
    </Shell>
  );
}
