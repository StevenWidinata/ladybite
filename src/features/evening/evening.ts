/**
 * One closing evening at a sample bakery.
 *
 * The agent and the photo count are real and run on a server (see
 * `features/agent`). Payment is still simulated. Discount limit, price floor,
 * stock and owner approval are checked here in code, whatever the agent says.
 */

import { AgentError, TOOL_TITLES, type AgentClient, type AgentEvent, type AgentErrorCode, type CountClient, type PhotoProblem, type ShopSnapshot, type ToolName } from '../agent/protocol.ts';
import { guessBread, type BreadIcon } from './breads.ts';
import { isoDate, MAX_NIGHTS, suggestMade, type Night } from './history.ts';
import {
  backupChoice, buildPlan, discountedPrice, nearest500, OFFER_TYPES, PARTNER, planProblem, REJECT_REASONS, rupiah, sum,
  type Choice, type Item, type OfferType, type Plan, type Rejection, type RejectReason, type Rules, type Stock,
} from './rules.ts';

export type { BreadIcon } from './breads.ts';
export { OFFER_TYPES, PARTNER, REJECT_REASONS, rupiah } from './rules.ts';
export type { Item, OfferType, Plan, RejectReason } from './rules.ts';
export type OrderStatus = 'bayar' | 'proses' | 'dibayar' | 'refund' | 'kembali' | 'selesai' | 'batal';
export type UnitStatus = 'offer' | 'donate' | 'risk' | 'base' | 'sold';
export type Phase = 'wait' | 'think' | 'proposal' | 'stuck' | 'failed' | 'running' | 'calm' | 'closed';

export type Product = {
  id: string;
  icon: BreadIcon;
  name: string;
  /** Optional, for names that do not say what the bread is, like "Roti awan". */
  description?: string;
  price: number;
  made: number;
  count: number;
  fit: boolean;
  /** Units that usually still sell before closing. */
  expected: number;
  active: boolean;
};
/** `price` is the normal price when the owner approved. Evenings saved before it existed have none. */
export type OfferItem = Item & { left: number; price?: number };
export type Proposal = Plan & {
  id: number;
  followUp: boolean;
  /** The agent's own words. Gone once the owner changes the plan. */
  why?: string;
};
export type Offer = {
  /** The number of the approved plan. */
  no?: number;
  /** Boxes that others took, when their orders are not shown to this phone. */
  taken?: number[];
  type: OfferType;
  discount: number;
  perPack: number;
  price: number;
  normalPrice: number;
  units: number;
  /** Units taken out of the offer again, for example for a donation. */
  moved: number;
  items: OfferItem[];
  status: 'live' | 'habis' | 'ditutup';
};
export type Order = {
  id: number;
  code: string;
  items: Item[];
  units: number;
  total: number;
  status: OrderStatus;
  type: OfferType;
  offer: Offer;
  /** For surprise packs: the box numbers the buyer chose. */
  boxes?: number[];
  /** How many boxes the pack had when the buyer chose. */
  boxCount?: number;
  /** When it was placed, in milliseconds. */
  at?: number;
  /** The account that ordered. Only the server knows it. */
  buyer?: string;
  /** Where to pay. Only for orders in the shared shop. */
  payUrl?: string;
};
/** A numbered surprise box. Its bread is chosen when the order is placed. */
export type Box = { no: number; status: 'free' | 'taken' | 'picked' };
export type Photo = { uri: string; width: number; height: number };
/** The two places that use the camera. Only one can have it at a time. */
export type CameraUse = 'shelf' | 'pickup';
export type AgentStep = { tool: string; name: string; input: string; result: string; rejected: boolean };
export type AgentRun = {
  id: number;
  startedAt: number;
  steps: AgentStep[];
  status: 'jalan' | 'siap' | 'buntu' | 'gagal' | 'selesai';
  /** Whether the AI or the fixed backup rules made the plan. */
  by: 'ai' | 'aturan';
  /** The free AI quota is full for a moment. */
  waiting: boolean;
  error?: AgentErrorCode;
  /** Why the agent found no plan. */
  why?: string;
};
export type LogEntry = { time: string; who: string; text: string };
export type Advice = { id: string; from: number; to: number };

export type State = {
  clock: 0 | 1 | 2;
  member: boolean;
  photoFails: boolean;
  count: 'none' | 'loading' | 'failed' | 'review' | 'done';
  countedBy: 'ai' | 'tangan';
  /** Breads whose AI count staff should check first. */
  unsure: string[];
  /** Breads in the photo that the shop does not list. */
  others: number;
  countError: PhotoProblem | AgentErrorCode | null;
  photo: Photo | null;
  camera: CameraUse | null;
  products: Product[];
  rules: Rules;
  run: AgentRun | null;
  /** Plans the owner turned down tonight, oldest first. */
  rejections: Rejection[];
  proposal: Proposal | null;
  approved: (Proposal & { at: string }) | null;
  offer: Offer | null;
  donation: { items: Item[]; status: 'dijadwalkan' | 'diserahkan' } | null;
  orders: Order[];
  cart: Record<string, number>;
  /** Box numbers picked for the surprise packs in the cart. */
  cartBoxes: number[];
  soldBy: Record<string, number>;
  offerSold: number;
  /** Part of `offerSold` bought by the demo's made-up buyers. */
  simulatedSold: number;
  revenue: number;
  log: LogEntry[];
  advice: Advice[];
  adviceStatus: 'none' | 'usulan' | 'acc' | 'kosong';
  toast: string;
};

const CLOCK = [19 * 60, 20 * 60 + 15, 21 * 60] as const;
const CLOSING = 21 * 60;
/** The server gives up after 90 seconds, so this only catches a lost connection. */
const AGENT_TIMEOUT = 100_000;
/** Staff are standing at the shelf, so after this they count themselves. */
const COUNT_TIMEOUT = 50_000;

export const SHOP = 'Toko Roti Kenanga';
/** Made up for the demo, like the partner itself. */
export const PARTNER_ADDRESS = 'Jl. Melati Ujung No. 7, Bogor';
export const PARTNER_NOTE = 'Alamat rekaan untuk demo';
export const OFFER_NOTES: Record<OfferType, string> = {
  pack: 'Isi acak, pembeli hanya tahu kemungkinannya',
  closed: 'Hanya pelanggan terdaftar',
  donate: `Ke ${PARTNER}`,
  open: 'Terlihat semua pembeli',
};
export const ORDER_STATUS: Record<OrderStatus, string> = {
  bayar: 'Menunggu pembayaran',
  proses: 'Memproses pembayaran uji…',
  dibayar: 'Siap diambil',
  refund: 'Menunggu ACC refund',
  kembali: 'Dana dikembalikan',
  selesai: 'Sudah diambil',
  batal: 'Dibatalkan',
};

const clockText = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}`;
export const DESCRIPTION_MAX = 60;

/** "kotak nomor 3", "kotak nomor 2 dan 5", "kotak nomor 1, 2 dan 4". */
export function boxNames(boxes: number[]) {
  const list = boxes.length > 1 ? `${boxes.slice(0, -1).join(', ')} dan ${boxes.at(-1)}` : String(boxes[0] ?? '');
  return `kotak nomor ${list}`;
}

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

const product = (id: BreadIcon, name: string, price: number, made: number): Product => ({
  id, icon: id, name, price, made, count: 0, fit: true, expected: 2, active: true,
});

const freshState = (): State => ({
  clock: 0,
  member: true,
  photoFails: false,
  count: 'none',
  countedBy: 'tangan',
  unsure: [],
  others: 0,
  countError: null,
  photo: null,
  camera: null,
  products: [
    product('sobek', 'Roti sobek', 18000, 20),
    product('croissant', 'Croissant', 22000, 24),
    product('donat', 'Donat', 9000, 30),
    product('cokelat', 'Roti cokelat', 12000, 24),
  ],
  rules: { maxDiscount: 40, floor: 5000, types: { pack: true, closed: true, donate: true, open: false } },
  run: null,
  rejections: [],
  proposal: null,
  approved: null,
  offer: null,
  donation: null,
  orders: [],
  cart: {},
  cartBoxes: [],
  soldBy: {},
  offerSold: 0,
  simulatedSold: 0,
  revenue: 0,
  log: [{ time: clockText(CLOCK[0]), who: 'Toko', text: 'Toko siap, tutup pukul 21.00' }],
  advice: [],
  adviceStatus: 'none',
  toast: '',
});

/** Raise this when saved evenings of an older version no longer fit. */
const SAVE_VERSION = 1;

/** A quick look at saved data: every field is there and has the right kind of value. */
function looksLikeState(value: unknown): value is State {
  if (!value || typeof value !== 'object') return false;
  const kind = (v: unknown) => (Array.isArray(v) ? 'array' : typeof v);
  const saved = value as Record<string, unknown>;
  const fits = Object.entries(freshState()).every(([key, v]) => key in saved && (v === null || kind(v) === kind(saved[key])));
  return fits && (saved.products as Product[]).length > 0
    && (saved.products as Product[]).every((p) => typeof p?.id === 'string' && typeof p.name === 'string'
      && [p.price, p.made, p.count, p.expected].every(Number.isFinite));
}

export class Evening {
  s: State = freshState();
  /** Finished evenings, oldest first. Starting over keeps them. */
  history: Night[] = [];
  /** The buyer wants a phone alert for new offers. */
  alerts = false;
  /** Shows the phone alert. Set by the app, so tests stay silent. */
  onOffer?: (alert: { title: string; body: string }) => void;
  /** The buyer has looked at the current offer. */
  protected offerSeen = true;
  /** This evening's entry in `history`, once the shop is closed. */
  private tonight: Night | null = null;
  /** Bumped on every change, so React knows when to draw again. */
  version = 0;
  private listeners = new Set<() => void>();
  /** Bumped when running agent work must stop. */
  private generation = 0;
  private nextOrder = 1;
  private nextProposal = 1;
  private nextProduct = 1;
  private nextRun = 1;
  /** Made-up buyers join in when the demo clock moves. */
  protected simulates = true;
  private toastTimer?: ReturnType<typeof setTimeout>;
  private agentStop?: AbortController;
  private speed: number;
  private agent: AgentClient;
  private counter: CountClient;

  constructor(speed: number, agent: AgentClient, counter: CountClient) {
    this.speed = speed;
    this.agent = agent;
    this.counter = counter;
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  protected changed() {
    this.updateTonight();
    this.version++;
    this.listeners.forEach((f) => f());
  }

  say(message: string) {
    this.s.toast = message;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.s.toast = '';
      this.changed();
    }, 3600 * this.speed);
    this.changed();
  }

  private note(who: string, text: string) {
    this.s.log.push({ time: this.now, who, text });
  }

  // ---- what the screens read

  get now() { return clockText(CLOCK[this.s.clock]); }
  get minutesLeft() { return CLOSING - CLOCK[this.s.clock]; }
  get closed() { return this.s.clock === 2; }
  get activeProducts() { return this.s.products.filter((p) => p.active); }
  get totalCount() { return sum(this.activeProducts, (p) => p.count); }
  get atRisk() { return sum(this.activeProducts, (p) => this.surplus(p)); }
  get offerLeft() { return this.s.offer ? sum(this.s.offer.items, (i) => i.left) : 0; }
  /** Sold from the current offer only. */
  get soldFromOffer() { return this.s.offer ? this.s.offer.units - this.offerLeft - this.s.offer.moved : 0; }
  get donated() { return this.s.donation ? sum(this.s.donation.items, (i) => i.qty) : 0; }
  get wasted() {
    return this.s.count === 'done' ? Math.max(0, this.atRisk - this.s.offerSold - this.donated) : 0;
  }
  get refunds() { return this.s.orders.filter((o) => o.status === 'refund'); }
  get readyOrders() { return this.s.orders.filter((o) => o.status === 'dibayar'); }
  get waitingForOwner() { return (this.s.proposal ? 1 : 0) + this.refunds.length; }
  get offerIsLive() { return this.s.offer?.status === 'live' && !this.closed; }
  get offerIsVisible() { return this.offerIsLive && (this.s.member || this.s.offer?.type === 'open'); }
  /** A visible offer that the buyer has not looked at yet. */
  get newOffer() { return this.offerIsVisible && !this.offerSeen; }
  get offerAlert() {
    const offer = this.s.offer;
    if (!offer) return null;
    const what = offer.type === 'pack'
      ? `${Math.floor(this.offerLeft / offer.perPack)} paket kejutan isi ${offer.perPack} roti, ${rupiah(offer.price)} per paket.`
      : `${this.offerLeft} roti diskon ${offer.discount}%.`;
    return { title: `Ada roti murah di ${SHOP}`, body: `${what} Ambil sebelum pukul ${clockText(CLOSING)}.` };
  }
  get cartUnits() {
    return this.s.offer ? sum(Object.values(this.s.cart), (n) => n) * this.s.offer.perPack : 0;
  }
  get cartTotal() {
    const offer = this.s.offer;
    if (!offer) return 0;
    return sum(Object.entries(this.s.cart), ([id, qty]) =>
      qty * (id === 'pack' ? offer.price : this.offerPrice(offer, id)));
  }
  /** Money in when everything in the plan sells. Loose bread that fills no box is not in the offer's price. */
  moneyIn(plan: Plan) {
    if (plan.type === 'donate') return 0;
    if (plan.type === 'pack') return Math.floor(plan.units / plan.perPack) * plan.price;
    return sum(plan.items, (i) => i.qty * this.discounted(this.product(i.id), plan.discount));
  }
  /** Every bread a surprise box may hold. It never shrinks, because that would give away the last boxes. */
  get mayContain() {
    const offer = this.s.offer;
    return offer?.type === 'pack' ? offer.items.map((i) => this.product(i.id).name) : [];
  }
  get phase(): Phase {
    const { count, run, proposal, offer, donation } = this.s;
    if (this.closed) return 'closed';
    if (count !== 'done') return 'wait';
    if (run?.status === 'jalan') return 'think';
    if (proposal) return 'proposal';
    if (run?.status === 'buntu') return 'stuck';
    if (run?.status === 'gagal') return 'failed';
    return offer || donation ? 'running' : 'calm';
  }

  product(id: string) {
    const found = this.s.products.find((p) => p.id === id);
    if (!found) throw new Error(`Unknown product ${id}`);
    return found;
  }

  order(id: number) { return this.s.orders.find((o) => o.id === id); }

  discounted(p: Product, discount: number) { return discountedPrice(p.price, discount); }

  /** An offer sells at the prices the owner approved, even if a normal price changes later. */
  normalPriceIn(offer: Offer, id: string) { return offer.items.find((i) => i.id === id)?.price ?? this.product(id).price; }
  offerPrice(offer: Offer, id: string) { return discountedPrice(this.normalPriceIn(offer, id), offer.discount); }

  private surplus(p: Product) { return p.active && p.fit ? Math.max(0, p.count - p.expected) : 0; }

  /** One status per counted bread, unsold first. */
  unitsOf(p: Product): UnitStatus[] {
    if (!p.active) return [];
    const { offer, donation, clock, soldBy } = this.s;
    const sold = soldBy[p.id] ?? 0;
    const offered = offer?.status === 'live' ? offer.items.find((i) => i.id === p.id)?.left ?? 0 : 0;
    const given = donation?.items.find((i) => i.id === p.id)?.qty ?? 0;
    const surplus = this.surplus(p);
    const base = p.count - surplus;
    const usualSales = [0, Math.ceil(p.expected / 2), p.expected][clock];
    const soldNormally = p.fit ? Math.min(base, usualSales) : 0;
    const many = (status: UnitStatus, n: number) => Array<UnitStatus>(Math.max(0, n)).fill(status);
    return [
      ...many('offer', offered),
      ...many('donate', given),
      ...many('risk', surplus - sold - offered - given),
      ...many('base', base - soldNormally),
      ...many('sold', sold + soldNormally),
    ];
  }

  // ---- staff

  openCamera(use: CameraUse) {
    this.s.camera = use;
    this.changed();
  }

  closeCamera() {
    if (!this.s.camera) return;
    this.s.camera = null;
    this.changed();
  }

  /** Lets the AI count the photo. Its numbers only fill in the form for staff. */
  async usePhoto(photo: Photo) {
    if (this.closed || this.s.count === 'loading' || this.s.count === 'done') return;
    const generation = this.stopWork();
    const stop = new AbortController();
    this.agentStop = stop;
    this.clearCount();
    Object.assign(this.s, { camera: null, photo, count: 'loading' });
    this.note('Staf', 'Memotret etalase');
    this.changed();

    const breads = this.activeProducts.map(({ id, name, description }) => ({ id, name, ...(description && { description }) }));
    const timer = setTimeout(() => stop.abort(), COUNT_TIMEOUT);
    let error: State['countError'] = null;
    try {
      const answer = await this.counter(photo, breads, stop.signal);
      if (generation !== this.generation) return;
      if (answer.type === 'counted') {
        for (const found of answer.breads) {
          const p = this.activeProducts.find((x) => x.id === found.id);
          if (!p) continue;
          p.count = clamp(Math.round(found.count) || 0, 0, 99);
          if (!found.sure) this.s.unsure.push(p.id);
        }
        this.s.others = answer.others;
      } else error = answer.type === 'unreadable' ? answer.problem : answer.code;
    } catch (e) {
      if (generation !== this.generation) return;
      error = stop.signal.aborted ? 'timeout' : e instanceof AgentError ? e.code : 'invalid';
    } finally {
      clearTimeout(timer);
    }
    this.s.countError = error;
    this.s.count = error ? 'failed' : 'review';
    if (!error) this.s.countedBy = 'ai';
    this.note('Agen', error ? 'Foto gagal dihitung' : `Menghitung ${this.totalCount} roti dari foto`);
    this.changed();
  }

  private clearCount() {
    Object.assign(this.s, { countedBy: 'tangan', unsure: [], others: 0, countError: null });
    this.s.products.forEach((p) => {
      p.count = 0;
      p.fit = true;
    });
  }

  /** Keeps the photo, so staff can count from it. */
  countByHand() {
    if (this.closed || this.s.count === 'done') return;
    this.stopWork();
    this.clearCount();
    this.s.camera = null;
    this.s.count = 'review';
    this.changed();
  }

  /** Back to the start, to take another photo. */
  retakePhoto() {
    if (this.closed || this.s.count === 'done') return;
    this.stopWork();
    this.clearCount();
    Object.assign(this.s, { count: 'none', photo: null });
    this.changed();
  }

  changeCount(id: string, by: number) {
    const p = this.product(id);
    this.s.unsure = this.s.unsure.filter((u) => u !== id);
    p.count = clamp(p.count + by, 0, 99);
    this.changed();
  }

  toggleFit(id: string) {
    const p = this.product(id);
    p.fit = !p.fit;
    this.changed();
  }

  confirmCount() {
    if (this.s.count !== 'review') return;
    if (!this.totalCount) return this.say('Isi jumlah roti dulu');
    this.s.count = 'done';
    this.note('Staf', `Memastikan ${this.totalCount} roti dan kelayakannya`);
    if (this.atRisk) return void this.think();
    this.note('Agen', 'Tidak ada roti berisiko sisa');
    this.changed();
  }

  recount() {
    if (this.s.offer || this.s.donation) return this.say('Rencana sudah berjalan, hitungan dikunci');
    this.stopWork();
    Object.assign(this.s, { proposal: null, run: null, rejections: [], count: 'none', photo: null });
    this.changed();
  }

  /** A scanned QR code can hold anything, so only our own codes are looked up. */
  scanned(data: string) {
    if (/^LB-\d+$/i.test(data.trim())) return this.handOver(data);
    this.say('Itu bukan kode Ladybite');
    return false;
  }

  /** Without a code, takes the first order that is ready. */
  handOver(code?: string) {
    const wanted = code?.trim().toUpperCase();
    const order = wanted !== undefined ? this.s.orders.find((o) => o.code === wanted) : this.readyOrders[0];
    if (!order) {
      this.say(wanted !== undefined ? `Kode ${wanted} tidak ditemukan` : 'Belum ada pesanan yang siap diambil');
      return false;
    }
    if (order.status !== 'dibayar') {
      this.say(order.status === 'selesai' ? 'Kode ini sudah dipakai' : 'Pesanan ini belum bisa diambil');
      return false;
    }
    order.status = 'selesai';
    this.note('Staf', `Menyerahkan pesanan ${order.code}`);
    this.say(`Pesanan ${order.code} selesai`);
    return true;
  }

  // ---- agent

  /** Why a plan breaks the shop rules, or an empty string. */
  problemWith(plan: Plan) {
    return planProblem(this.stock, this.s.rules, plan);
  }

  /** Bread that a plan may use: what is left of the offer, or what is at risk. */
  private get stock(): Stock[] {
    const { offer } = this.s;
    const items = offer
      ? offer.items.map((i) => ({ id: i.id, qty: i.left }))
      : this.activeProducts.map((p) => ({ id: p.id, qty: this.surplus(p) }));
    return items.map((i) => {
      const { name, price } = this.product(i.id);
      return { ...i, name, price };
    });
  }

  get maxUnits() { return sum(this.stock, (i) => i.qty); }

  /** Buyers keep ordering while the owner decides, so each bread is checked again, not only the total. */
  private shortOf(plan: Plan) {
    const stock = this.stock;
    const short = plan.items.find((i) => i.qty > (stock.find((x) => x.id === i.id)?.qty ?? 0));
    if (!short) return '';
    const left = stock.find((x) => x.id === short.id)?.qty ?? 0;
    return `${this.product(short.id).name} tinggal ${left}`;
  }

  plan(type: OfferType, discount: number, units: number): Plan {
    return buildPlan(this.stock, { type, discount, units });
  }

  titleOf(plan: Plan) {
    return plan.type === 'donate' ? `Donasikan ${plan.units} roti` : `${OFFER_TYPES[plan.type]}, ${plan.units} roti`;
  }

  reasonsFor(plan: Plan) {
    if (plan.type === 'donate') {
      return [
        `${this.minutesLeft} menit lagi tutup dan ${this.maxUnits} roti belum terjual`,
        `Dijemput ${PARTNER} pukul 21.15`,
        'Harga di etalase tidak berubah',
      ];
    }
    return [
      `${this.maxUnits} roti kemungkinan tidak laku sampai tutup`,
      plan.type === 'open'
        ? 'Terlihat semua pembeli, jadi lebih banyak yang bisa beli'
        : 'Hanya terlihat pelanggan terdaftar, jadi harga etalase tetap',
      `Diskon ${plan.discount}%, batas toko ${this.s.rules.maxDiscount}%`,
    ];
  }

  /** What the agent may know. Buyers and their orders stay out of it. */
  protected get snapshot(): ShopSnapshot {
    const { offer, rules, rejections } = this.s;
    return {
      time: this.now,
      minutesLeft: this.minutesLeft,
      counted: this.totalCount,
      stock: this.stock,
      usualSales: this.activeProducts.map((p) => ({ name: p.name, qty: p.expected })),
      rules,
      offer: offer && { type: offer.type, discount: offer.discount, units: offer.units, sold: this.soldFromOffer },
      rejections,
    };
  }

  /** Ends running work, so a late answer cannot change anything. */
  protected stopWork() {
    this.agentStop?.abort();
    this.agentStop = undefined;
    return ++this.generation;
  }

  protected startRun(by: AgentRun['by']) {
    const run: AgentRun = { id: this.nextRun++, startedAt: Date.now(), steps: [], status: 'jalan', by, waiting: false };
    this.s.proposal = null;
    this.s.run = run;
    return run;
  }

  /** Asks the AI for a plan and shows every tool it uses while it works. */
  async think() {
    const generation = this.stopWork();
    const run = this.beginThinking();
    const stop = new AbortController();
    this.agentStop = stop;

    const timer = setTimeout(() => stop.abort(), AGENT_TIMEOUT);
    try {
      for await (const event of this.agent(this.snapshot, stop.signal)) {
        if (generation !== this.generation) return;
        if (this.agentEvent(run.id, event)) return;
      }
      throw new AgentError('invalid');
    } catch (error) {
      if (generation !== this.generation) return;
      this.fail(run, stop.signal.aborted ? 'timeout' : error instanceof AgentError ? error.code : 'invalid');
    } finally {
      clearTimeout(timer);
    }
  }

  protected beginThinking() {
    const run = this.startRun('ai');
    this.note('Agen', this.s.offer ? 'Menyusun rencana baru' : 'Menyusun rencana');
    this.changed();
    return run;
  }

  /** Takes in one thing the agent did. True when that run is over, also when a newer one replaced it. */
  agentEvent(runId: number, event: AgentEvent) {
    const { run } = this.s;
    if (run?.id !== runId || run.status !== 'jalan') return true;
    run.waiting = event.type === 'wait';
    if (event.type === 'plan') this.receive(run, event.choice, event.why);
    else if (event.type === 'none') this.giveUp(run, event.why);
    else if (event.type === 'error') this.fail(run, event.code);
    else {
      if (event.type === 'step') {
        run.steps.push({
          tool: event.tool, name: TOOL_TITLES[event.tool as ToolName] ?? event.tool,
          input: event.input, result: event.result, rejected: !event.ok,
        });
      }
      this.changed();
    }
    return event.type !== 'step' && event.type !== 'wait';
  }

  /** Makes a plan from fixed rules when the AI cannot be reached. */
  useBackupPlan() {
    if (this.s.run?.status !== 'gagal') return;
    this.stopWork();
    const run = this.startRun('aturan');
    const choice = backupChoice(this.stock, this.s.rules, !!this.s.offer, this.s.rejections.at(-1));
    if (choice) this.receive(run, choice);
    else this.giveUp(run);
  }

  /** The agent's plan is checked again here. Its word alone is never enough. */
  private receive(run: AgentRun, choice: Choice, why?: string) {
    const plan = choice.type in OFFER_TYPES ? this.plan(choice.type, choice.discount, choice.units) : null;
    if (!plan?.units || this.problemWith(plan)) return this.fail(run, 'invalid');
    run.status = 'siap';
    this.s.proposal = { ...plan, id: this.nextProposal++, followUp: !!this.s.offer, ...(why && { why }) };
    this.note(run.by === 'ai' ? 'Agen' : 'Rencana cadangan', `Usulan: ${this.titleOf(plan)}`);
    this.changed();
  }

  private giveUp(run: AgentRun, why?: string) {
    run.status = 'buntu';
    run.why = why;
    this.note(run.by === 'ai' ? 'Agen' : 'Rencana cadangan', 'Tidak ada rencana yang lolos aturan');
    this.changed();
  }

  private fail(run: AgentRun, code: AgentErrorCode) {
    run.status = 'gagal';
    run.waiting = false;
    run.error = code;
    this.note('Agen', 'Gagal menyusun rencana');
    this.changed();
  }

  // ---- owner

  approve() {
    const s = this.s;
    const p = s.proposal;
    if (!p) return;
    if (this.closed) return this.say('Toko sudah tutup');
    const problem = this.problemWith(p) || this.shortOf(p);
    if (problem) return this.say(`${problem}. Ubah usulan dulu.`);

    if (s.offer) s.offer.status = 'ditutup';
    if (p.type === 'donate') {
      s.donation = { items: p.items.map((i) => ({ ...i })), status: 'dijadwalkan' };
      for (const item of p.items) {
        const offered = s.offer?.items.find((i) => i.id === item.id);
        if (!s.offer || !offered) continue;
        offered.left -= item.qty;
        s.offer.moved += item.qty;
      }
    } else {
      s.offer = {
        no: p.id, type: p.type, discount: p.discount, perPack: p.perPack, price: p.price, normalPrice: p.normalPrice,
        units: p.units, moved: 0, status: 'live', items: p.items.map((i) => ({ ...i, left: i.qty, price: this.product(i.id).price })),
      };
      this.offerSeen = false;
      const alert = this.offerAlert;
      if (alert && this.alerts && this.offerIsVisible) this.onOffer?.(alert);
    }
    s.cart = {};
    s.cartBoxes = [];
    s.approved = { ...p, at: this.now };
    s.proposal = null;
    if (s.run) s.run.status = 'selesai';
    this.note('Pemilik', `ACC ${this.titleOf(p).toLowerCase()}`);
    this.say(p.type === 'donate'
      ? 'Donasi dijadwalkan'
      : `Penawaran tayang untuk ${p.type === 'open' ? 'semua pembeli' : 'pelanggan terdaftar'}`);
  }

  editProposal(type: OfferType, discount: number, units: number) {
    if (!this.s.proposal) return false;
    const plan = this.plan(type, discount, Math.min(units, this.maxUnits));
    const problem = this.problemWith(plan);
    if (problem) {
      this.say(problem);
      return false;
    }
    Object.assign(this.s.proposal, plan, { why: undefined });
    this.note('Pemilik', `Mengubah usulan: ${this.titleOf(plan).toLowerCase()}`);
    this.say('Usulan diperbarui, tinggal ACC');
    return true;
  }

  reject(reason: RejectReason) {
    const p = this.s.proposal;
    if (!p) return;
    this.s.rejections.push({ type: p.type, discount: p.discount, units: p.units, reason });
    this.note('Pemilik', `Tolak: ${REJECT_REASONS[reason].toLowerCase()}`);
    void this.think();
    this.say('Agen menyusun usulan baru');
  }

  decideRefund(id: number, approve: boolean) {
    const order = this.order(id);
    if (order?.status !== 'refund') return;
    order.status = approve ? 'kembali' : 'dibayar';
    if (approve) {
      this.s.revenue -= order.total;
      this.returnStock(order);
    }
    this.note('Pemilik', `${approve ? 'ACC' : 'Tolak'} refund ${order.code}`);
    this.say(approve ? 'Refund disetujui' : 'Refund ditolak, pesanan tetap berlaku');
  }

  changeMaxDiscount(by: number) {
    this.s.rules.maxDiscount = clamp(this.s.rules.maxDiscount + by, 10, 70);
    this.changed();
  }

  changeFloor(by: number) {
    this.s.rules.floor = clamp(this.s.rules.floor + by, 0, 20000);
    this.changed();
  }

  toggleOfferType(type: OfferType) {
    this.s.rules.types[type] = !this.s.rules.types[type];
    this.changed();
  }

  changePrice(id: string, by: number) {
    const p = this.product(id);
    p.price = Math.max(1000, p.price + by);
    this.changed();
  }

  changeMade(id: string, by: number) {
    const p = this.product(id);
    p.made = Math.max(0, p.made + by);
    this.changed();
  }

  toggleProduct(id: string) {
    if (this.s.count === 'done' && !this.closed) return this.say('Produk dikunci sampai toko tutup');
    const p = this.product(id);
    if (p.active && this.activeProducts.length === 1) return this.say('Minimal satu produk aktif');
    p.active = !p.active;
    this.changed();
  }

  /** Without an icon, Pak Kum guesses one from the name and description. */
  addProduct(rawName: string, rawPrice: string, rawDescription = '', icon?: BreadIcon) {
    const name = rawName.trim().slice(0, 24);
    const description = rawDescription.trim().replace(/\s+/g, ' ').slice(0, DESCRIPTION_MAX);
    const price = Number(rawPrice.replace(/\D/g, ''));
    if (!name) {
      this.say('Tulis nama roti dulu');
      return false;
    }
    if (price < 1000 || price > 500000) {
      this.say('Harga antara Rp1.000 dan Rp500.000');
      return false;
    }
    this.s.products.push({
      id: `baru-${this.nextProduct++}`,
      icon: icon ?? guessBread(name, description)?.icon ?? 'polos',
      name,
      ...(description && { description }),
      price, made: 10, count: 0, fit: true, expected: 2, active: true,
    });
    this.say(`${name} ditambahkan`);
    return true;
  }

  changeAdvice(id: string, by: number) {
    const advice = this.s.advice.find((a) => a.id === id);
    if (!advice) return;
    advice.to = Math.max(0, advice.to + by);
    this.changed();
  }

  approveAdvice() {
    if (this.s.adviceStatus !== 'usulan') return;
    this.s.adviceStatus = 'acc';
    this.s.advice.forEach((a) => { this.product(a.id).made = a.to; });
    this.note('Pemilik', 'ACC produksi besok');
    this.say('Produksi besok disimpan');
  }

  // ---- buyer

  seeOffer() {
    if (!this.newOffer) return;
    this.offerSeen = true;
    this.changed();
  }

  setAlerts(on: boolean) {
    this.alerts = on;
    this.changed();
  }

  join() {
    this.s.member = true;
    this.say('Kamu terdaftar sebagai pelanggan');
  }

  /** `id` is a product, or "pack" for surprise packs. */
  changeCart(id: string, by: number) {
    const offer = this.s.offer;
    if (!offer) return;
    const most = id === 'pack'
      ? Math.floor(this.offerLeft / offer.perPack)
      : offer.items.find((i) => i.id === id)?.left ?? 0;
    this.s.cart[id] = clamp((this.s.cart[id] ?? 0) + by, 0, most);
    this.changed();
  }

  /** Every box of tonight's surprise pack, numbered from 1. Sold boxes keep their number. */
  get boxes(): Box[] {
    const offer = this.s.offer;
    if (!offer || offer.type !== 'pack') return [];
    const taken = new Set([...(offer.taken ?? []), ...this.s.orders
      .filter((o) => o.offer === offer && o.status !== 'batal' && o.status !== 'kembali')
      .flatMap((o) => o.boxes ?? [])]);
    const free = Math.floor(this.offerLeft / offer.perPack);
    const last = Math.max(0, ...taken);
    const list: Box[] = [];
    for (let no = 1, open = 0; open < free || no <= last; no++) {
      if (taken.has(no)) list.push({ no, status: 'taken' });
      else if (open < free) {
        list.push({ no, status: this.s.cartBoxes.includes(no) ? 'picked' : 'free' });
        open++;
      }
    }
    return list;
  }

  /** Picks a box, or puts it back when it was already picked. */
  pickBox(no: number) {
    const box = this.boxes.find((b) => b.no === no);
    if (!box || box.status === 'taken') return;
    const s = this.s;
    s.cartBoxes = box.status === 'picked' ? s.cartBoxes.filter((n) => n !== no) : [...s.cartBoxes, no];
    s.cart.pack = s.cartBoxes.length;
    if (box.status === 'free') this.say(no % 2 ? `Nomor ${no}? Wah, feelingmu tajam juga.` : `Pilihan bagus! Kotak nomor ${no} kelihatannya jodoh sama kamu.`);
    else this.changed();
  }

  placeOrder(): Order | null {
    const s = this.s;
    const offer = s.offer;
    const problem = !offer || !this.offerIsVisible ? 'Penawaran sudah tidak tersedia'
      : !this.cartUnits ? 'Pilih jumlah dulu'
      : this.cartUnits > this.offerLeft ? `Stok tinggal ${this.offerLeft} roti` : '';
    if (!offer || problem) {
      this.say(problem);
      return null;
    }
    const total = this.cartTotal;
    const boxes = offer.type === 'pack' ? this.chosenBoxes(s.cart.pack ?? 0) : undefined;
    const boxCount = this.boxes.length;
    const items = Object.entries(s.cart).flatMap(([id, qty]) =>
      this.takeStock(offer, qty * offer.perPack, id === 'pack' ? undefined : id));
    const id = this.nextOrder++;
    const order: Order = {
      id, code: `LB-${4170 + id * 37}`, items, units: sum(items, (i) => i.qty), total, status: 'bayar', type: offer.type, offer,
      at: Date.now(),
      ...(boxes && { boxes, boxCount }),
    };
    s.orders.unshift(order);
    s.cart = {};
    s.cartBoxes = [];
    this.changed();
    return order;
  }

  /** The boxes the buyer picked, topped up with the lowest free numbers when the count was set without picking. */
  private chosenBoxes(count: number) {
    const picked = this.s.cartBoxes.slice(0, count);
    const free = this.boxes.filter((b) => b.status === 'free').map((b) => b.no);
    return [...picked, ...free.slice(0, count - picked.length)].sort((a, b) => a - b);
  }

  pay(id: number) {
    const order = this.order(id);
    if (order?.status !== 'bayar') return;
    order.status = 'proses';
    this.changed();
    // Not tied to the agent: a payment finishes even when a new plan starts.
    setTimeout(() => {
      if (order.status !== 'proses' || !this.s.orders.includes(order)) return;
      this.markPaid(order.id);
      this.say(order.boxes
        ? 'Pembayaran uji berhasil. Yeay! Kotakmu resmi punya pemilik baru.'
        : `Pembayaran uji berhasil. Terima kasih! Kamu baru saja bikin ${order.units} roti bahagia.`);
    }, 900 * this.speed);
  }

  /** Safe to call twice, because payment providers repeat themselves. */
  markPaid(id: number): 'paid' | 'late' | 'known' | 'gone' {
    const order = this.order(id);
    if (!order) return 'gone';
    if (order.status === 'batal') {
      // The bread is back in the offer, so the money goes back too.
      order.status = 'kembali';
      this.note('Toko', `Pembayaran ${order.code} datang terlambat, dananya dikembalikan`);
      this.changed();
      return 'late';
    }
    if (order.status !== 'bayar' && order.status !== 'proses') return 'known';
    order.status = 'dibayar';
    this.s.revenue += order.total;
    this.note('Pembeli', `Membayar ${order.units} roti, kode ${order.code}`);
    this.changed();
    return 'paid';
  }

  // The shared shop answers these from the server. Here the answer is there at once.

  async submitOrder(): Promise<Order | null> { return this.placeOrder(); }
  async submitHandOver(code?: string): Promise<boolean> { return this.handOver(code); }
  async submitScan(data: string): Promise<boolean> { return this.scanned(data); }

  cancelOrder(id: number, quiet = false) {
    const order = this.order(id);
    if (order?.status !== 'bayar') return;
    if (order.offer === this.s.offer && order.offer.status === 'habis') order.offer.status = 'live';
    order.status = 'batal';
    this.returnStock(order);
    if (!quiet) this.say('Pesanan dibatalkan');
  }

  askRefund(id: number) {
    const order = this.order(id);
    if (order?.status !== 'dibayar') return;
    if (this.closed) return this.say('Toko sudah tutup, refund tidak bisa diajukan');
    order.status = 'refund';
    this.note('Pembeli', `Meminta refund ${order.code}`);
    this.say('Permintaan refund dikirim ke pemilik');
  }

  private takeStock(offer: Offer, units: number, only?: string): Item[] {
    const taken: Record<string, number> = {};
    for (let n = 0; n < units; n++) {
      const biggest = offer.items.filter((i) => i.left && (!only || i.id === only)).sort((a, b) => b.left - a.left)[0];
      if (!biggest) break;
      biggest.left--;
      taken[biggest.id] = (taken[biggest.id] ?? 0) + 1;
      this.s.soldBy[biggest.id] = (this.s.soldBy[biggest.id] ?? 0) + 1;
      this.s.offerSold++;
    }
    // A few loose bread are not enough for one more box, so buyers see it as sold out.
    if (this.offerLeft < offer.perPack) offer.status = 'habis';
    return Object.entries(taken).map(([id, qty]) => ({ id, qty }));
  }

  private returnStock(order: Order) {
    const offer = order.offer;
    for (const item of order.items) {
      this.s.soldBy[item.id] -= item.qty;
      this.s.offerSold -= item.qty;
      const offered = offer.items.find((i) => i.id === item.id);
      if (offer === this.s.offer && offer.status === 'live' && offered) offered.left += item.qty;
    }
  }

  // ---- demo controls

  private sellFromOffer(offer: Offer, units: number) {
    const items = this.takeStock(offer, units);
    this.s.simulatedSold += units;
    this.s.revenue += nearest500(offer.perPack > 1
      ? (units / offer.perPack) * offer.price
      : sum(items, (i) => i.qty * this.offerPrice(offer, i.id)));
    if (units) this.note('Pembeli', `${units} roti terjual lewat penawaran`);
  }

  advanceClock() {
    const s = this.s;
    if (this.closed) return;
    if (s.count === 'loading' || s.run?.status === 'jalan') return this.say('Tunggu agen selesai dulu');
    s.orders.filter((o) => o.status === 'bayar').forEach((o) => this.cancelOrder(o.id, true));
    if (s.clock === 0) this.goToSecondCheck();
    else this.closeShop();
    this.changed();
  }

  private goToSecondCheck() {
    const s = this.s;
    s.clock = 1;
    this.note('Toko', `Jam menunjukkan ${this.now}`);
    if (s.offer?.status === 'live' && !this.simulates) {
      if (this.offerLeft) void this.think();
    } else if (s.offer?.status === 'live') {
      // Other customers bring sales to about 60% of the offer.
      const target = Math.round((s.offer.units * 0.6) / s.offer.perPack) * s.offer.perPack;
      this.sellFromOffer(s.offer, clamp(target - s.offerSold, 0, this.offerLeft));
      if (this.offerLeft) void this.think();
      else {
        s.offer.status = 'habis';
        this.note('Agen', 'Penawaran habis terjual');
      }
    } else if (s.offer?.status === 'habis' && this.offerLeft && !s.donation) {
      // Every box is gone, but the bread that did not fit in one still needs a plan.
      void this.think();
    } else if (s.count === 'done' && !s.offer && !s.donation && this.atRisk) void this.think();
  }

  private closeShop() {
    const s = this.s;
    this.stopWork();
    s.clock = 2;
    if (s.proposal) {
      s.proposal = null;
      this.note('Agen', 'Usulan kedaluwarsa karena toko tutup');
    }
    if (s.offer?.status === 'live') s.offer.status = 'ditutup';
    if (s.donation) s.donation.status = 'diserahkan';
    if (s.run) s.run.status = 'selesai';
    this.note('Toko', 'Toko tutup');
    if (s.count === 'done') {
      this.recordNight();
      s.advice = this.activeProducts.map((p) => ({ id: p.id, from: p.made, to: suggestMade(this.history, p.id) ?? p.made }));
    }
    s.adviceStatus = s.advice.length ? 'usulan' : 'kosong';
  }

  private recordNight() {
    this.tonight = {
      date: isoDate(new Date()),
      counted: this.totalCount, atRisk: this.atRisk, donated: this.donated,
      sold: 0, wasted: 0, revenue: 0, simulated: 0,
      breads: this.activeProducts.map((p) => ({ id: p.id, name: p.name, icon: p.icon, made: p.made, over: this.surplus(p) })),
    };
    this.history = [...this.history, this.tonight].slice(-MAX_NIGHTS);
    this.updateTonight();
  }

  /** Refunds and late payments can still change the money after closing. */
  private updateTonight() {
    const night = this.tonight;
    if (!night) return;
    night.sold = this.s.offerSold;
    night.revenue = this.s.revenue;
    night.simulated = this.s.simulatedSold;
    night.wasted = Math.max(0, night.atRisk - night.sold - night.donated);
  }

  clearHistory() {
    this.tonight = null;
    this.history = [];
    this.say('Riwayat dihapus');
  }

  /** The next evening keeps the breads, the baking plan and the shop rules. */
  startNextNight() {
    if (!this.closed) return false;
    if (this.refunds.length) {
      this.say('Putuskan refund dulu');
      return false;
    }
    const { products, rules, member } = this.s;
    this.stopWork();
    this.tonight = null;
    this.offerSeen = true;
    this.s = { ...freshState(), rules, member, products: products.map((p) => ({ ...p, count: 0, fit: true })) };
    this.say('Malam baru dimulai');
    return true;
  }

  // ---- saving

  /** Everything to continue later. The photo stays out: it is large and only needed while counting. */
  save() {
    const { s } = this;
    const offers = [...new Set([...(s.offer ? [s.offer] : []), ...s.orders.map((o) => o.offer)])];
    return JSON.stringify({
      v: SAVE_VERSION,
      s: {
        ...s, photo: null, camera: null, toast: '',
        count: s.count === 'loading' || s.count === 'failed' ? 'none' : s.count,
        offer: s.offer ? 0 : null,
        // A payment that was still running did not finish.
        orders: s.orders.map((o) => ({ ...o, offer: offers.indexOf(o.offer), status: o.status === 'proses' ? 'bayar' : o.status })),
      },
      offers,
      history: this.history,
      recorded: !!this.tonight,
      alerts: this.alerts,
      offerSeen: this.offerSeen,
      next: [this.nextOrder, this.nextProposal, this.nextProduct, this.nextRun],
    });
  }

  /** False when there is nothing usable, and then nothing changes. */
  load(text: string, resume = true) {
    if (!this.read(text)) return false;
    this.stopWork();
    // The agent was cut off halfway, so it starts again. Leaving a page also breaks
    // the connection, and the browser may still save that as "offline".
    const { run } = this.s;
    const cutOff = run?.status === 'jalan' || (run?.status === 'gagal' && run.error === 'offline');
    if (resume && cutOff && !this.closed) void this.think();
    else this.changed();
    return true;
  }

  protected read(text: string) {
    try {
      const data = JSON.parse(text);
      if (data?.v !== SAVE_VERSION || !looksLikeState(data.s) || !Array.isArray(data.history)) return false;
      const offers: Offer[] = data.offers;
      const orders: Order[] = data.s.orders.map((o: Order) => ({ ...o, offer: offers[Number(o.offer)] }));
      if (orders.some((o) => !o.offer) || !data.next.every(Number.isInteger)) return false;
      this.s = { ...data.s, orders, offer: data.s.offer === null ? null : offers[0] };
      this.history = data.history;
      this.tonight = data.recorded ? this.history.at(-1) ?? null : null;
      this.alerts = data.alerts === true;
      this.offerSeen = data.offerSeen !== false;
      [this.nextOrder, this.nextProposal, this.nextProduct, this.nextRun = 1] = data.next;
      return true;
    } catch {
      return false;
    }
  }

  /** Forgets everything, also the history. */
  wipe() {
    this.stopWork();
    this.s = freshState();
    this.history = [];
    this.tonight = null;
    this.alerts = false;
    this.offerSeen = true;
    this.changed();
  }

  sellOut() {
    if (!this.s.offer || !this.offerIsLive) return this.say('Belum ada penawaran yang tayang');
    this.sellFromOffer(this.s.offer, this.offerLeft);
    this.say('Semua roti penawaran terjual');
  }

  setPhotoFails(on: boolean) {
    this.s.photoFails = on;
    this.changed();
  }

  setMember(on: boolean) {
    this.s.member = on;
    this.changed();
  }

  reset() {
    this.stopWork();
    this.tonight = null;
    this.offerSeen = true;
    this.s = freshState();
    this.say('Demo diulang dari 19.00');
  }
}
