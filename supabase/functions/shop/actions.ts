/** Who may do what in the shared shop, and with which values. */
import * as z from 'zod';

import { DESCRIPTION_MAX, Evening, type Order } from '../../../src/features/evening/evening.ts';
import type { ShopSnapshot } from '../../../src/features/agent/protocol.ts';

export type ShopRole = 'pemilik' | 'staf' | 'pembeli';
export type Who = { user: string; role: ShopRole };

const PAY_WITHIN = 15 * 60_000;
const RUN_WITHIN = 120_000;
const MAX_PRODUCTS = 60;

const nobody = async function* () {};

/** The evening on the server. It asks for the agent instead of running it, so each change is saved quickly. */
export class SharedEvening extends Evening {
  wanted: { runId: number; shop: ShopSnapshot } | null = null;
  protected override simulates = false;

  constructor() {
    super(0, nobody, async () => ({ type: 'error', code: 'setup' }));
  }

  override async think() {
    this.stopWork();
    this.wanted = { runId: this.beginThinking().id, shop: this.snapshot };
  }

  /** Ends what nobody finished: unpaid orders that keep bread away from others, and an agent that never came back. */
  tidy(now = Date.now()) {
    let changed = false;
    for (const order of this.s.orders) {
      if (order.status !== 'bayar' || now - (order.at ?? 0) < PAY_WITHIN) continue;
      this.cancelOrder(order.id, true);
      changed = true;
    }
    const { run } = this.s;
    if (run?.status === 'jalan' && now - run.startedAt > RUN_WITHIN) {
      this.agentEvent(run.id, { type: 'error', code: 'timeout' });
      changed = true;
    }
    return changed;
  }
}

const number = z.number().int();
const id = number.min(1).max(1e9);
const key = z.string().min(1).max(40);
const by = number.min(-10_000).max(10_000);
const offerType = z.enum(['pack', 'closed', 'donate', 'open']);
const icon = z.string().regex(/^[a-z]{1,20}$/).optional();
const none = z.strictObject({});

type Result = Order | null | void;
type Action<T> = { roles: ShopRole[]; input: z.ZodType<T>; run: (e: SharedEvening, input: T, who: Who) => Result };
const action = <T>(roles: ShopRole[], input: z.ZodType<T>, run: Action<T>['run']) => ({ roles, input, run }) as unknown as Action<unknown>;

const owner: ShopRole[] = ['pemilik'];
const crew: ShopRole[] = ['pemilik', 'staf'];
const buyer: ShopRole[] = ['pembeli'];

/** A product id that exists, or a polite no. */
const known = (e: SharedEvening, product: string) => {
  if (e.s.products.some((p) => p.id === product)) return true;
  e.say('Roti ini sudah tidak ada');
  return false;
};
const own = (e: SharedEvening, order: number, who: Who) => {
  const found = e.order(order);
  if (found?.buyer === who.user) return found;
  e.say('Pesanannya tidak ketemu');
  return null;
};

export const actions = {
  confirmCount: action(crew, z.strictObject({
    by: z.enum(['ai', 'tangan']),
    breads: z.array(z.strictObject({ id: key, count: number.min(0).max(99), fit: z.boolean() })).max(MAX_PRODUCTS),
  }), (e, input) => {
    if (e.closed) return e.say('Toko sudah tutup');
    if (e.s.count === 'done') return e.say('Etalasenya sudah dihitung');
    e.countByHand();
    for (const bread of input.breads) {
      const p = e.activeProducts.find((x) => x.id === bread.id);
      if (p) Object.assign(p, { count: bread.count, fit: bread.fit });
    }
    e.s.countedBy = input.by;
    e.confirmCount();
    // Still open when nothing was counted.
    if (e.s.count as string !== 'done') e.s.count = 'none';
  }),
  recount: action(crew, none, (e) => {
    if (!e.closed) e.recount();
  }),
  handOver: action(crew, z.strictObject({ code: z.string().max(20) }), (e, { code }) => void e.handOver(code)),

  think: action(owner, none, (e) => {
    if (e.phase === 'failed' || e.phase === 'stuck') void e.think();
  }),
  useBackupPlan: action(owner, none, (e) => {
    if (!e.closed) e.useBackupPlan();
  }),
  approve: action(owner, z.strictObject({ id }), (e, input) => {
    if (e.s.proposal?.id !== input.id) return e.say('Usulannya sudah berganti. Cek lagi dulu.');
    e.approve();
  }),
  editProposal: action(owner, z.strictObject({ id, type: offerType, discount: number.min(0).max(100), units: number.min(1).max(9_999) }), (e, input) => {
    if (e.s.proposal?.id !== input.id) return e.say('Usulannya sudah berganti. Cek lagi dulu.');
    e.editProposal(input.type, input.discount, input.units);
  }),
  reject: action(owner, z.strictObject({ id, reason: z.enum(['disc', 'type', 'donate', 'sell']) }), (e, input) => {
    if (e.s.proposal?.id !== input.id) return e.say('Usulannya sudah berganti. Cek lagi dulu.');
    e.reject(input.reason);
  }),
  decideRefund: action(owner, z.strictObject({ id, approve: z.boolean() }), (e, input) => e.decideRefund(input.id, input.approve)),
  changeMaxDiscount: action(owner, z.strictObject({ by }), (e, input) => e.changeMaxDiscount(input.by)),
  changeFloor: action(owner, z.strictObject({ by }), (e, input) => e.changeFloor(input.by)),
  toggleOfferType: action(owner, z.strictObject({ type: offerType }), (e, input) => e.toggleOfferType(input.type)),
  changePrice: action(owner, z.strictObject({ id: key, by }), (e, input) => { if (known(e, input.id)) e.changePrice(input.id, input.by); }),
  changeMade: action(owner, z.strictObject({ id: key, by }), (e, input) => { if (known(e, input.id)) e.changeMade(input.id, input.by); }),
  toggleProduct: action(owner, z.strictObject({ id: key }), (e, input) => { if (known(e, input.id)) e.toggleProduct(input.id); }),
  addProduct: action(owner, z.strictObject({
    name: z.string().max(100), price: z.string().max(20), description: z.string().max(DESCRIPTION_MAX * 2), icon,
  }), (e, input) => {
    if (e.s.products.length >= MAX_PRODUCTS) return e.say(`Paling banyak ${MAX_PRODUCTS} roti`);
    e.addProduct(input.name, input.price, input.description, input.icon as never);
  }),
  changeAdvice: action(owner, z.strictObject({ id: key, by }), (e, input) => e.changeAdvice(input.id, input.by)),
  approveAdvice: action(owner, none, (e) => e.approveAdvice()),
  advanceClock: action(owner, none, (e) => e.advanceClock()),
  startNextNight: action(owner, none, (e) => void e.startNextNight()),
  clearHistory: action(owner, none, (e) => e.clearHistory()),

  placeOrder: action(buyer, z.strictObject({
    offer: id,
    cart: z.record(key, number.min(0).max(99)),
    boxes: z.array(number.min(1).max(999)).max(99),
  }), (e, input, who) => {
    const { offer } = e.s;
    const no = (text: string) => { e.say(text); return null; };
    if (!offer || offer.no !== input.offer || !e.offerIsLive) return no('Penawaran sudah tidak tersedia');
    if (e.s.orders.some((o) => o.buyer === who.user && o.status === 'bayar')) return no('Bayar atau batalkan pesananmu yang tadi dulu');
    const cart = Object.fromEntries(Object.entries(input.cart).filter(([, qty]) => qty > 0));
    if (offer.type === 'pack') {
      const free = new Set(e.boxes.filter((b) => b.status === 'free').map((b) => b.no));
      const boxes = [...new Set(input.boxes)];
      const gone = boxes.find((n) => !free.has(n));
      if (gone) return no(`Kotak nomor ${gone} baru saja diambil orang. Pilih yang lain, ya.`);
      e.s.cartBoxes = boxes;
      e.s.cart = boxes.length ? { pack: boxes.length } : {};
    } else {
      for (const [bread, qty] of Object.entries(cart)) {
        const item = offer.items.find((i) => i.id === bread);
        if (!item || qty > item.left) return no(`Sisa ${item ? e.product(bread).name : 'roti itu'} tinggal ${item?.left ?? 0}`);
      }
      e.s.cart = cart;
    }
    const member = e.s.member;
    e.s.member = true;
    const order = e.placeOrder();
    Object.assign(e.s, { member, cart: {}, cartBoxes: [] });
    if (order) {
      order.buyer = who.user;
      // The demo's codes follow a pattern. Here a guessed code would give away someone's bread.
      do order.code = `LB-${100_000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900_000}`;
      while (e.s.orders.some((o) => o !== order && o.code === order.code));
    }
    return order;
  }),
  cancelOrder: action(buyer, z.strictObject({ id }), (e, input, who) => { if (own(e, input.id, who)) e.cancelOrder(input.id); }),
  askRefund: action(buyer, z.strictObject({ id }), (e, input, who) => { if (own(e, input.id, who)) e.askRefund(input.id); }),
};
export type ActionName = keyof typeof actions;

/** What one person may see, in the shape that `Evening.load` reads. */
export function viewFor(e: SharedEvening, { role, user }: Who) {
  const data = JSON.parse(e.save());
  const { s } = data;
  s.member = true;
  const offers = data.offers as object[];
  if (role === 'pembeli') {
    const mine = (s.orders as (Omit<Order, 'offer'> & { offer: number })[]).filter((o) => o.buyer === user);
    const used = [...new Set([...(s.offer === null ? [] : [0]), ...mine.map((o) => o.offer)])];
    data.offers = used.map((i) => offers[i]);
    if (s.offer !== null) data.offers[0] = { ...offers[0], taken: e.boxes.filter((b) => b.status === 'taken').map((b) => b.no) };
    const blank = JSON.parse(new Evening(0, nobody, async () => ({ type: 'error', code: 'setup' })).save());
    data.s = {
      ...blank.s,
      clock: s.clock,
      member: true,
      products: s.products.map((p: Record<string, unknown>) => ({ ...p, made: 0, count: 0, expected: 0, fit: true })),
      offer: s.offer,
      donation: s.donation && { items: [], status: s.donation.status },
      orders: mine.map((o) => ({ ...o, offer: used.indexOf(o.offer), buyer: undefined })),
      log: [],
    };
    Object.assign(data, { history: [], recorded: false, next: [1, 1, 1, 1] });
  } else {
    s.orders.forEach((o: Order) => {
      delete o.buyer;
      delete o.payUrl;
    });
    if (role === 'staf') {
      s.revenue = 0;
      Object.assign(data, { history: [], recorded: false });
    }
  }
  return data;
}
