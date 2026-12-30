/**
 * One closing evening at a sample bakery.
 *
 * The AI and payment are simulated here so every screen can be tried.
 * The rules are real: discount limit, price floor, stock and owner approval are
 * checked in code. Later phases move this logic to the server.
 */

import { guessBread, type BreadIcon } from './breads.ts';

export type { BreadIcon } from './breads.ts';
export type OfferType = 'pack' | 'closed' | 'donate' | 'open';
export type RejectReason = 'disc' | 'type' | 'donate' | 'sell';
export type OrderStatus = 'bayar' | 'proses' | 'dibayar' | 'refund' | 'kembali' | 'selesai' | 'batal';
export type UnitStatus = 'offer' | 'donate' | 'risk' | 'base' | 'sold';
export type Phase = 'wait' | 'think' | 'proposal' | 'stuck' | 'running' | 'calm' | 'closed';

export type Product = {
  id: string;
  icon: BreadIcon;
  name: string;
  /** Optional, for names that do not say what the bread is, like "Roti awan". */
  description?: string;
  price: number;
  made: number;
  /** What the photo count returns. */
  seen: number;
  count: number;
  fit: boolean;
  /** Units that usually still sell before closing. */
  expected: number;
  active: boolean;
};
export type Item = { id: string; qty: number };
export type OfferItem = Item & { left: number };
export type Plan = {
  type: OfferType;
  discount: number;
  items: Item[];
  units: number;
  perPack: number;
  price: number;
  normalPrice: number;
};
export type Proposal = Plan & { id: number; followUp: boolean };
export type Offer = {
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
};
/** A numbered surprise box. Its bread is chosen when the order is placed. */
export type Box = { no: number; status: 'free' | 'taken' | 'picked' };
export type Photo = { uri: string; width: number; height: number };
/** The two places that use the camera. Only one can have it at a time. */
export type CameraUse = 'shelf' | 'pickup';
export type AgentStep = { tool: string; name: string; result: string; rejected: boolean };
export type LogEntry = { time: string; who: string; text: string };
export type Advice = { id: string; from: number; to: number };

type State = {
  clock: 0 | 1 | 2;
  member: boolean;
  photoFails: boolean;
  count: 'none' | 'loading' | 'failed' | 'review' | 'done';
  countedByHand: boolean;
  /** A real photo of the shelf. Empty when the sample photo was used. */
  photo: Photo | null;
  camera: CameraUse | null;
  products: Product[];
  rules: { maxDiscount: number; floor: number; types: Record<OfferType, boolean> };
  run: { steps: AgentStep[]; done: number; status: 'jalan' | 'siap' | 'buntu' | 'selesai' } | null;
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
  revenue: number;
  log: LogEntry[];
  advice: Advice[];
  adviceStatus: 'none' | 'usulan' | 'acc' | 'kosong';
  toast: string;
};

const CLOCK = [19 * 60, 20 * 60 + 15, 21 * 60] as const;
const CLOSING = 21 * 60;
const PACK_SIZE = 3;

export const SHOP = 'Toko Roti Kenanga';
export const PARTNER = 'Rumah Singgah Melati';
/** Made up for the demo, like the partner itself. */
export const PARTNER_ADDRESS = 'Jl. Melati Ujung No. 7, Bogor';
export const PARTNER_NOTE = 'Alamat rekaan untuk demo';
export const OFFER_TYPES: Record<OfferType, string> = {
  pack: 'Paket kejutan',
  closed: 'Penawaran tertutup',
  donate: 'Donasi',
  open: 'Diskon terbuka',
};
export const OFFER_NOTES: Record<OfferType, string> = {
  pack: 'Isi acak, jenis roti tidak disebut',
  closed: 'Hanya pelanggan terdaftar',
  donate: `Ke ${PARTNER}`,
  open: 'Terlihat semua pembeli',
};
export const REJECT_REASONS: Record<RejectReason, string> = {
  disc: 'Diskon terlalu besar',
  type: 'Jenisnya tidak cocok',
  donate: 'Lebih baik donasi',
  sell: 'Coba jual lagi',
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

export const rupiah = (n: number) =>
  (n < 0 ? '-' : '') + 'Rp' + String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const clockText = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}`;
export const DESCRIPTION_MAX = 60;

/** "kotak nomor 3", "kotak nomor 2 dan 5", "kotak nomor 1, 2 dan 4". */
export function boxNames(boxes: number[]) {
  const list = boxes.length > 1 ? `${boxes.slice(0, -1).join(', ')} dan ${boxes.at(-1)}` : String(boxes[0] ?? '');
  return `kotak nomor ${list}`;
}

const nearest500 = (n: number) => Math.round(n / 500) * 500;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const sum = <T>(list: T[], pick: (item: T) => number) => list.reduce((t, x) => t + pick(x), 0);

const product = (id: BreadIcon, name: string, price: number, made: number, seen: number): Product => ({
  id, icon: id, name, price, made, seen, count: seen, fit: true, expected: 2, active: true,
});

const freshState = (): State => ({
  clock: 0,
  member: true,
  photoFails: false,
  count: 'none',
  countedByHand: false,
  photo: null,
  camera: null,
  products: [
    product('sobek', 'Roti sobek', 18000, 20, 6),
    product('croissant', 'Croissant', 22000, 24, 8),
    product('donat', 'Donat', 9000, 30, 5),
    product('cokelat', 'Roti cokelat', 12000, 24, 5),
  ],
  rules: { maxDiscount: 40, floor: 5000, types: { pack: true, closed: true, donate: true, open: false } },
  run: null,
  proposal: null,
  approved: null,
  offer: null,
  donation: null,
  orders: [],
  cart: {},
  cartBoxes: [],
  soldBy: {},
  offerSold: 0,
  revenue: 0,
  log: [{ time: clockText(CLOCK[0]), who: 'Toko', text: 'Toko siap, tutup pukul 21.00' }],
  advice: [],
  adviceStatus: 'none',
  toast: '',
});

export class Evening {
  s: State = freshState();
  /** Bumped on every change, so React knows when to draw again. */
  version = 0;
  private listeners = new Set<() => void>();
  /** Bumped when running agent work must stop. */
  private generation = 0;
  private nextOrder = 1;
  private nextProposal = 1;
  private nextProduct = 1;
  private toastTimer?: ReturnType<typeof setTimeout>;
  private speed: number;

  constructor(speed = 1) {
    this.speed = speed;
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private changed() {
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

  private later(ms: number, run: () => void) {
    const generation = this.generation;
    setTimeout(() => generation === this.generation && run(), ms * this.speed);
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
  get cartUnits() {
    return this.s.offer ? sum(Object.values(this.s.cart), (n) => n) * this.s.offer.perPack : 0;
  }
  get cartTotal() {
    const offer = this.s.offer;
    if (!offer) return 0;
    return sum(Object.entries(this.s.cart), ([id, qty]) =>
      qty * (id === 'pack' ? offer.price : this.discounted(this.product(id), offer.discount)));
  }
  get phase(): Phase {
    const { count, run, proposal, offer, donation } = this.s;
    if (this.closed) return 'closed';
    if (count !== 'done') return 'wait';
    if (run?.status === 'jalan') return 'think';
    if (proposal) return 'proposal';
    if (run?.status === 'buntu') return 'stuck';
    return offer || donation ? 'running' : 'calm';
  }

  product(id: string) {
    const found = this.s.products.find((p) => p.id === id);
    if (!found) throw new Error(`Unknown product ${id}`);
    return found;
  }

  order(id: number) { return this.s.orders.find((o) => o.id === id); }

  discounted(p: Product, discount: number) { return nearest500(p.price * (1 - discount / 100)); }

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

  /** No AI reads real photos yet, so staff count from the picture. */
  usePhoto(photo: Photo) {
    if (this.closed || this.s.count === 'loading' || this.s.count === 'done') return;
    this.s.camera = null;
    this.countByHand();
    this.s.photo = photo;
    this.note('Staf', 'Memotret etalase');
    this.changed();
  }

  /** Uses the sample photo, with a simulated count. */
  takePhoto() {
    const s = this.s;
    if (s.count === 'loading' || s.count === 'done') return;
    s.count = 'loading';
    s.photo = null;
    s.camera = null;
    this.changed();
    this.later(1500, () => {
      if (s.photoFails) {
        s.count = 'failed';
        this.note('Agen', 'Foto gagal dibaca');
      } else {
        s.countedByHand = false;
        s.products.forEach((p) => { p.count = p.seen; p.fit = true; });
        s.count = 'review';
        this.note('Agen', `Menghitung ${this.totalCount} roti dari foto`);
      }
      this.changed();
    });
  }

  countByHand() {
    this.s.countedByHand = true;
    this.s.photo = null;
    this.s.camera = null;
    this.s.products.forEach((p) => { p.count = 0; });
    this.s.count = 'review';
    this.changed();
  }

  changeCount(id: string, by: number) {
    const p = this.product(id);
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
    if (this.atRisk) return this.think();
    this.note('Agen', 'Tidak ada roti berisiko sisa');
    this.changed();
  }

  recount() {
    if (this.s.offer || this.s.donation) return this.say('Rencana sudah berjalan, hitungan dikunci');
    this.generation++;
    Object.assign(this.s, { proposal: null, run: null, count: 'none', photo: null });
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
    const { maxDiscount, floor, types } = this.s.rules;
    if (!types[plan.type]) return `${OFFER_TYPES[plan.type]} tidak diizinkan aturan toko`;
    if (plan.type === 'donate') return '';
    if (plan.discount > maxDiscount) return `Diskon ${plan.discount}% melewati batas ${maxDiscount}%`;
    const tooCheap = plan.items.find((i) => this.discounted(this.product(i.id), plan.discount) < floor);
    return tooCheap ? `Harga ${this.product(tooCheap.id).name} di bawah ${rupiah(floor)}` : '';
  }

  private get available(): Item[] {
    return this.s.offer
      ? this.s.offer.items.map((i) => ({ id: i.id, qty: i.left }))
      : this.activeProducts.map((p) => ({ id: p.id, qty: this.surplus(p) }));
  }

  get maxUnits() { return sum(this.available, (i) => i.qty); }

  plan(type: OfferType, discount: number, units: number): Plan {
    // Take from the biggest pile first, so the shelf empties evenly.
    const piles = this.available.map((i) => ({ ...i, taken: 0 }));
    for (let n = 0; n < units; n++) {
      const biggest = piles.filter((x) => x.taken < x.qty).sort((a, b) => (b.qty - b.taken) - (a.qty - a.taken))[0];
      if (!biggest) break;
      biggest.taken++;
    }
    const items = piles.filter((x) => x.taken).map((x) => ({ id: x.id, qty: x.taken }));
    const total = sum(items, (i) => i.qty);
    const average = sum(items, (i) => i.qty * this.product(i.id).price) / (total || 1);
    const perPack = type === 'pack' ? clamp(total, 1, PACK_SIZE) : 1;
    const free = type === 'donate';
    return {
      type,
      items,
      units: total,
      perPack,
      discount: free ? 0 : discount,
      price: free ? 0 : nearest500(average * perPack * (1 - discount / 100)),
      normalPrice: nearest500(average * perPack),
    };
  }

  titleOf(plan: Plan) {
    return plan.type === 'donate' ? `Donasikan ${plan.units} roti` : `${OFFER_TYPES[plan.type]}, ${plan.units} roti`;
  }

  reasonsFor(plan: Plan) {
    if (plan.type === 'donate') {
      return [
        `${this.minutesLeft} menit lagi tutup dan ${plan.units} roti belum terjual`,
        `Dijemput ${PARTNER} pukul 21.15`,
        'Harga di etalase tidak berubah',
      ];
    }
    return [
      `${plan.units} roti kemungkinan tidak laku sampai tutup`,
      plan.type === 'open'
        ? 'Terlihat semua pembeli, jadi lebih banyak yang bisa beli'
        : 'Hanya terlihat pelanggan terdaftar, jadi harga etalase tetap',
      `Diskon ${plan.discount}%, batas toko ${this.s.rules.maxDiscount}%`,
    ];
  }

  think(hint: { want?: OfferType; avoid?: OfferType; discount?: number } = {}) {
    const s = this.s;
    const generation = ++this.generation;
    const followUp = !!s.offer;
    const { maxDiscount, types } = s.rules;
    const units = this.maxUnits;
    s.proposal = null;

    let order: OfferType[] = followUp ? ['donate', 'closed', 'pack', 'open'] : ['pack', 'closed', 'donate', 'open'];
    if (hint.want) order = [hint.want, ...order.filter((t) => t !== hint.want)];
    if (hint.avoid) order = [...order.filter((t) => t !== hint.avoid), hint.avoid];
    const type = order.find((t) => types[t]);

    const steps: AgentStep[] = [];
    const step = (tool: string, name: string, result: string, rejected = false) =>
      steps.push({ tool, name, result, rejected });
    step('get_time_to_close', 'Cek waktu tutup', `${this.minutesLeft} menit lagi`);
    step('get_leftovers', 'Baca sisa etalase',
      followUp ? `${units} roti belum terjual` : `${units} dari ${this.totalCount} roti berisiko sisa`);
    step('get_brand_rules', 'Baca aturan toko', `Diskon maksimum ${maxDiscount}%`);
    if (followUp) step('get_offer_status', 'Cek penawaran berjalan', `${s.offerSold} roti terjual`);
    else step('get_sales_history', 'Lihat riwayat penjualan',
      `Biasanya laku ${sum(this.activeProducts, (p) => p.expected)} roti lagi`);

    let ready: Plan | null = null;
    if (!type) {
      step('propose_plan', 'Susun usulan', 'Semua jenis penawaran dimatikan di aturan toko', true);
    } else {
      let discount = hint.discount ?? Math.max(5, maxDiscount - 5);
      let plan = this.plan(type, discount, units);
      if (type === 'donate') {
        step('list_donation_partners', 'Cari penerima donasi', `${PARTNER} bisa menjemput 21.15`);
      } else if (hint.discount == null) {
        // Shows that the rules stop the agent, and that it corrects itself.
        const tooFar = this.plan(type, maxDiscount + 5, units);
        step('propose_plan', `Usulkan diskon ${maxDiscount + 5}%`, this.problemWith(tooFar), true);
      }
      while (type !== 'donate' && this.problemWith(plan) && discount > 5) {
        discount -= 5;
        plan = this.plan(type, discount, units);
      }
      const problem = this.problemWith(plan);
      if (problem) step('propose_plan', 'Susun usulan', problem, true);
      else {
        ready = plan;
        step('propose_plan',
          type === 'donate' ? `Usulkan donasi ${plan.units} roti` : `Usulkan ${OFFER_TYPES[type].toLowerCase()} ${plan.discount}%`,
          'Lolos aturan, menunggu ACC');
      }
    }

    const run: NonNullable<State['run']> = { steps, done: 0, status: 'jalan' };
    s.run = run;
    this.note('Agen', followUp ? 'Menyusun rencana baru' : 'Menyusun rencana');
    this.changed();

    const advance = () => {
      if (generation !== this.generation) return;
      run.done++;
      if (run.done < steps.length) this.later(650, advance);
      else if (ready) {
        run.status = 'siap';
        s.proposal = { ...ready, id: this.nextProposal++, followUp };
        this.note('Agen', `Usulan: ${this.titleOf(ready)}`);
      } else {
        run.status = 'buntu';
        this.note('Agen', 'Tidak ada rencana yang lolos aturan');
      }
      this.changed();
    };
    this.later(650, advance);
  }

  // ---- owner

  approve() {
    const s = this.s;
    const p = s.proposal;
    if (!p) return;
    if (this.closed) return this.say('Toko sudah tutup');
    const problem = this.problemWith(p) || (p.units > this.maxUnits ? `Sisa roti tinggal ${this.maxUnits}` : '');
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
        type: p.type, discount: p.discount, perPack: p.perPack, price: p.price, normalPrice: p.normalPrice,
        units: p.units, moved: 0, status: 'live', items: p.items.map((i) => ({ ...i, left: i.qty })),
      };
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
    Object.assign(this.s.proposal, plan);
    this.note('Pemilik', `Mengubah usulan: ${this.titleOf(plan).toLowerCase()}`);
    this.say('Usulan diperbarui, tinggal ACC');
    return true;
  }

  reject(reason: RejectReason) {
    const p = this.s.proposal;
    if (!p) return;
    const { types } = this.s.rules;
    this.note('Pemilik', `Tolak: ${REJECT_REASONS[reason].toLowerCase()}`);
    if (reason === 'disc') this.think({ want: p.type, discount: Math.max(5, p.discount - 10) });
    else if (reason === 'type') this.think({ avoid: p.type });
    else if (reason === 'donate') this.think({ want: 'donate' });
    else this.think({ want: types.closed ? 'closed' : types.pack ? 'pack' : 'open' });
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
      price, made: 10, seen: 0, count: 0, fit: true, expected: 2, active: true,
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
    const taken = new Set(this.s.orders
      .filter((o) => o.offer === offer && o.status !== 'batal' && o.status !== 'kembali')
      .flatMap((o) => o.boxes ?? []));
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
      order.status = 'dibayar';
      this.s.revenue += order.total;
      this.note('Pembeli', `Membayar ${order.units} roti, kode ${order.code}`);
      this.say(order.boxes
        ? 'Pembayaran uji berhasil. Yeay! Kotakmu resmi punya pemilik baru.'
        : `Pembayaran uji berhasil. Terima kasih! Kamu baru saja bikin ${order.units} roti bahagia.`);
    }, 900 * this.speed);
  }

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
    if (!this.offerLeft) offer.status = 'habis';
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
    this.s.revenue += nearest500(offer.perPack > 1
      ? (units / offer.perPack) * offer.price
      : sum(items, (i) => i.qty * this.discounted(this.product(i.id), offer.discount)));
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
    if (s.offer?.status === 'live') {
      // Other customers bring sales to about 60% of the offer.
      const target = Math.round((s.offer.units * 0.6) / s.offer.perPack) * s.offer.perPack;
      this.sellFromOffer(s.offer, clamp(target - s.offerSold, 0, this.offerLeft));
      if (this.offerLeft) this.think();
      else {
        s.offer.status = 'habis';
        this.note('Agen', 'Penawaran habis terjual');
      }
    } else if (s.count === 'done' && !s.offer && !s.donation && this.atRisk) this.think();
  }

  private closeShop() {
    const s = this.s;
    this.generation++;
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
      s.advice = this.activeProducts.map((p) => ({
        id: p.id, from: p.made, to: Math.max(0, p.made - Math.round(this.surplus(p) * 0.6)),
      }));
    }
    s.adviceStatus = s.advice.length ? 'usulan' : 'kosong';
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
    this.generation++;
    this.s = freshState();
    this.say('Demo diulang dari 19.00');
  }
}
