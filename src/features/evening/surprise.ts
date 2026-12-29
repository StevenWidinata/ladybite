/**
 * What Bu Kum writes to someone who bought a surprise box: a clue that is true
 * for the bread inside but never names it, and one of four letters.
 */
import type { BreadIcon } from './breads.ts';

type Trait = 'isi' | 'gurih' | 'tabur' | 'hangat';

/** What a buyer could notice about each bread without being told its name. */
const traits: Record<BreadIcon, Trait[]> = {
  sobek: [], cokelat: ['isi', 'tabur'], polos: [], tawar: [], keju: ['tabur'], gulung: [], panjang: ['gurih'],
  kopi: ['tabur'], bakpao: ['isi', 'gurih', 'hangat'], burger: ['isi', 'gurih', 'tabur', 'hangat'], bagel: ['gurih'],
  pretzel: ['gurih', 'tabur'], sourdough: ['gurih'], focaccia: ['gurih', 'tabur'],
  sosis: ['isi', 'gurih', 'hangat'], abon: ['gurih', 'tabur'], lapisan: ['isi', 'gurih'], pizza: ['gurih', 'tabur', 'hangat'],
  pastel: ['isi', 'gurih', 'hangat'], risoles: ['isi', 'gurih', 'hangat'], kastengel: ['gurih'],
  croissant: ['hangat'], danish: ['isi', 'hangat'], pai: ['isi', 'hangat'], sus: ['isi'], eclair: ['isi', 'tabur'],
  tartbuah: ['tabur'], churros: ['tabur', 'hangat'], waffle: ['hangat'],
  donat: ['tabur'], bolu: [], muffin: ['tabur'], cupcake: ['tabur'], brownies: [], kering: [], macaron: ['isi'], cheesecake: [],
  onde: ['isi', 'tabur'], lapis: [], bika: [], klepon: ['isi', 'tabur'], dadar: ['isi'], pukis: [], nastar: ['isi'], putri: ['tabur'],
};

/** Every clue that is true for these breads, so different orders can get different ones. */
export function clues(icons: BreadIcon[]): string[] {
  const has = (t: Trait) => icons.some((i) => traits[i].includes(t));
  const savory = icons.filter((i) => traits[i].includes('gurih')).length;
  const list: string[] = [];
  if (has('isi')) list.push('Ada yang punya isian rahasia di dalamnya.');
  if (savory && savory < icons.length) list.push('Ada yang manis, ada yang gurih. Pas untuk sarapan besok.');
  if (has('tabur')) list.push('Ada yang bertabur di atasnya.');
  if (has('hangat')) list.push('Salah satunya paling enak dihangatkan sebentar.');
  if (icons.length && !savory) list.push('Semuanya manis, cocok untuk teman minum teh.');
  if (icons.length && savory === icons.length) list.push('Semuanya gurih, cocok untuk makan malam.');
  return list.length ? list : ['Isinya roti pilihan hari ini.'];
}

export type Letter = { say: string; hi: string; body: string; sign: string; ps: string };

type For = { orderId: number; boxes: number[]; boxCount: number; shop: string };

/** One of Bu Kum's four letters, the same one every time this order is opened. */
export function letter({ orderId, boxes, boxCount, shop }: For): Letter {
  const numbers = boxes.length > 1 ? `${boxes.slice(0, -1).join(', ')} dan ${boxes.at(-1)}` : String(boxes[0]);
  const name = `kotak nomor ${numbers}`;
  const Name = `Kotak nomor ${numbers}`;
  const letters: Letter[] = [
    {
      say: `${Name} milikmu!`,
      hi: 'Halo, pencinta roti!',
      body: `Terima kasih sudah memilih ${name}. Roti di dalamnya kami panggang hari ini dengan sepenuh hati, dan malam ini kamu yang menjemputnya. Semoga gigitan pertamanya bikin kamu tersenyum lebar. Selamat menikmati kejutan kecilmu!`,
      sign: 'Peluk hangat,',
      ps: 'P.S. Roti manis untuk orang yang manis juga.',
    },
    {
      say: boxes.length > 1 ? 'Yeay, kotak-kotakmu sudah siap!' : 'Yeay, kotakmu sudah siap!',
      hi: 'Hai, kamu yang baik hati!',
      body: 'Malam-malam begini, roti paling senang kalau ada yang menjemput. Terima kasih sudah datang untuk mereka. Bukanya pelan-pelan ya, biar kejutannya terasa. Semoga kamu suka, dan semoga harimu ditutup dengan manis.',
      sign: 'Salam manis,',
      ps: 'P.S. Senyummu malam ini lebih hangat dari oven kami.',
    },
    {
      say: 'Pilihanmu jitu sekali!',
      hi: 'Wah, kamu hebat!',
      body: `${boxCount > boxes.length ? `Dari ${boxCount} kotak, kamu memilih nomor ${numbers}` : `Kamu memilih ${name}`}, dan Bu Kum yakin itu bukan kebetulan. Isinya roti pilihan yang kami panggang hari ini dengan sepenuh hati. Kalau mau, bagikan juga ke orang tersayang, karena roti selalu lebih enak dimakan bersama. Selamat menikmati!`,
      sign: 'Dengan bangga,',
      ps: 'P.S. Orang baik pantas dapat roti enak. Itu kamu!',
    },
    {
      say: `${Name} menunggumu!`,
      hi: `Terima kasih, sahabat ${shop.split(' ').at(-1)}!`,
      body: 'Setiap kotak kami isi sendiri, satu per satu, sambil menebak siapa yang akan membukanya. Ternyata kamu! Semoga isinya cocok dengan seleramu. Kalau suka, mampir lagi besok malam ya. Kami tunggu.',
      sign: 'Sampai besok,',
      ps: 'P.S. Kamu pelanggan favorit Bu Kum malam ini. Sstt, jangan bilang yang lain.',
    },
  ];
  return letters[orderId % letters.length];
}
