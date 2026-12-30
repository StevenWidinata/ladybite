/**
 * The shop rules, shared by the app and the agent server.
 *
 * The AI only suggests. Every suggestion passes through this file before the
 * owner sees it, and again when the owner approves.
 */

export type OfferType = 'pack' | 'closed' | 'donate' | 'open';
export type RejectReason = 'disc' | 'type' | 'donate' | 'sell';
export type Item = { id: string; qty: number };
export type Rules = { maxDiscount: number; floor: number; types: Record<OfferType, boolean> };
/** Bread that may go into a plan. */
export type Stock = Item & { name: string; price: number };
/** What the agent decides. Prices always follow from this in code. */
export type Choice = { type: OfferType; discount: number; units: number };
export type Rejection = Choice & { reason: RejectReason };
export type Plan = {
  type: OfferType;
  discount: number;
  items: Item[];
  units: number;
  perPack: number;
  price: number;
  normalPrice: number;
};

export const MIN_DISCOUNT = 5;
const PACK_SIZE = 3;
export const PARTNER = 'Rumah Singgah Melati';
export const OFFER_TYPES: Record<OfferType, string> = {
  pack: 'Paket kejutan',
  closed: 'Penawaran tertutup',
  donate: 'Donasi',
  open: 'Diskon terbuka',
};
export const REJECT_REASONS: Record<RejectReason, string> = {
  disc: 'Diskon terlalu besar',
  type: 'Jenisnya tidak cocok',
  donate: 'Lebih baik donasi',
  sell: 'Coba jual lagi',
};

export const rupiah = (n: number) =>
  (n < 0 ? '-' : '') + 'Rp' + String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const nearest500 = (n: number) => Math.round(n / 500) * 500;
export const sum = <T>(list: T[], pick: (item: T) => number) => list.reduce((t, x) => t + pick(x), 0);
export const discountedPrice = (price: number, discount: number) => nearest500(price * (1 - discount / 100));

export function buildPlan(stock: Stock[], { type, discount, units }: Choice): Plan {
  // Take from the biggest pile first, so the shelf empties evenly.
  const piles = stock.map((i) => ({ ...i, taken: 0 }));
  for (let n = 0; n < units; n++) {
    const biggest = piles.filter((x) => x.taken < x.qty).sort((a, b) => (b.qty - b.taken) - (a.qty - a.taken))[0];
    if (!biggest) break;
    biggest.taken++;
  }
  const used = piles.filter((x) => x.taken);
  const total = sum(used, (i) => i.taken);
  const average = sum(used, (i) => i.taken * i.price) / (total || 1);
  const perPack = type === 'pack' ? Math.max(1, Math.min(PACK_SIZE, total)) : 1;
  const free = type === 'donate';
  return {
    type,
    items: used.map((x) => ({ id: x.id, qty: x.taken })),
    units: total,
    perPack,
    discount: free ? 0 : discount,
    price: free ? 0 : nearest500(average * perPack * (1 - discount / 100)),
    normalPrice: nearest500(average * perPack),
  };
}

/** Why a plan breaks the shop rules, or an empty string. */
export function planProblem(stock: Stock[], rules: Rules, plan: Plan) {
  if (!rules.types[plan.type]) return `${OFFER_TYPES[plan.type]} tidak diizinkan aturan toko`;
  if (plan.type === 'donate') return '';
  if (plan.discount > rules.maxDiscount) return `Diskon ${plan.discount}% melewati batas ${rules.maxDiscount}%`;
  const tooCheap = plan.items
    .map((i) => stock.find((x) => x.id === i.id))
    .find((x) => x && discountedPrice(x.price, plan.discount) < rules.floor);
  return tooCheap ? `Harga ${tooCheap.name} di bawah ${rupiah(rules.floor)}` : '';
}

/**
 * Why a plan ignores the owner's last rejection, or an empty string. A wish
 * that the shop rules make impossible does not block the other options.
 */
export function feedbackProblem(rules: Rules, last: Rejection | undefined, plan: Pick<Plan, 'type' | 'discount'>) {
  if (!last) return '';
  const allowed = (Object.keys(rules.types) as OfferType[]).filter((t) => rules.types[t]);
  switch (last.reason) {
    case 'disc':
      return plan.type !== 'donate' && plan.discount >= last.discount
        ? `Pemilik menolak diskon ${last.discount}%, jadi diskonnya harus lebih kecil` : '';
    case 'type':
      return plan.type === last.type && allowed.some((t) => t !== last.type)
        ? `Pemilik baru saja menolak ${OFFER_TYPES[last.type].toLowerCase()}` : '';
    case 'donate':
      return plan.type !== 'donate' && rules.types.donate ? 'Pemilik ingin rotinya didonasikan' : '';
    case 'sell':
      return plan.type === 'donate' && allowed.some((t) => t !== 'donate') ? 'Pemilik ingin mencoba menjual lagi' : '';
  }
}

/**
 * A plan from fixed rules, for when the AI cannot be reached. The app always
 * says that it did not come from the AI.
 */
export function backupChoice(stock: Stock[], rules: Rules, followUp: boolean, last?: Rejection): Choice | null {
  const units = sum(stock, (i) => i.qty);
  if (!units) return null;
  const order: OfferType[] = followUp ? ['donate', 'closed', 'pack', 'open'] : ['pack', 'closed', 'donate', 'open'];
  if (last?.reason === 'disc') order.sort((a, b) => Number(b === last.type) - Number(a === last.type));
  for (const type of order) {
    const start = type === 'donate' ? 0
      : last?.reason === 'disc' ? Math.max(MIN_DISCOUNT, last.discount - 10)
      : Math.max(MIN_DISCOUNT, rules.maxDiscount - 5);
    for (let discount = start; discount === 0 || discount >= MIN_DISCOUNT; discount -= 5) {
      const plan = buildPlan(stock, { type, discount, units });
      if (!planProblem(stock, rules, plan) && !feedbackProblem(rules, last, plan)) return { type, discount, units };
      if (type === 'donate') break;
    }
  }
  return null;
}
