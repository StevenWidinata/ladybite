/** The evening of the shared shop on one phone. The server decides; this copy shows what it said last. */
import { Evening, type OfferType, type Order, type RejectReason, type BreadIcon } from '../evening/evening.ts';
import type { CountClient } from '../agent/protocol.ts';
import type { ActionName, ShopRole } from '../../../supabase/functions/shop/actions.ts';

export type Account = { name: string; role: ShopRole; shop: string };
export type OnlineRequest =
  | { do: 'view' }
  | { do: 'act'; name: ActionName; input: object }
  | { do: 'pay'; order: number };
export type OnlineAnswer = { version: number; message: string; view: object; order?: number };
export type OnlineProblem = 'offline' | 'signed-out' | 'forbidden' | 'limit' | 'server';

export class OnlineError extends Error {
  problem: OnlineProblem;
  constructor(problem: OnlineProblem) {
    super(problem);
    this.problem = problem;
  }
}

const problems: Record<OnlineProblem, string> = {
  offline: 'Server tidak bisa dihubungi. Cek internetmu.',
  'signed-out': 'Sesimu habis. Masuk lagi, ya.',
  forbidden: 'Akunmu tidak bisa melakukan ini',
  limit: 'Terlalu cepat. Tunggu sebentar, ya.',
  server: 'Server sedang bermasalah. Coba lagi sebentar.',
};

const nobody = async function* () {};

export class OnlineEvening extends Evening {
  account: Account;
  /** The last request did not reach the server, so this may be old. */
  offline = false;
  onSignedOut?: () => void;
  onAlertsChanged?: (on: boolean) => void;
  protected override simulates = false;
  private send: (request: OnlineRequest) => Promise<OnlineAnswer>;
  private seen = -1;
  private pending = 0;
  private queue: Promise<unknown> = Promise.resolve();
  /** Buttons that wait for an answer. Tapping them twice does nothing. */
  private waiting = new Set<string>();

  constructor(account: Account, send: (request: OnlineRequest) => Promise<OnlineAnswer>, counter: CountClient) {
    super(1, nobody, counter);
    this.account = account;
    this.send = send;
  }

  /** Takes over what the server said, but keeps what only this phone knows. */
  apply({ version, view }: OnlineAnswer) {
    if (version < this.seen) return;
    const first = this.seen < 0;
    const old = this.s;
    const { alerts, offerSeen } = this;
    if (!this.read(JSON.stringify(view))) throw new OnlineError('server');
    this.seen = version;
    this.alerts = alerts;
    const { s } = this;
    s.toast = old.toast;
    if (['loading', 'failed', 'review'].includes(old.count) && s.count === 'none' && !this.closed) {
      const { count, countedBy, unsure, others, countError, photo, camera } = old;
      Object.assign(s, { count, countedBy, unsure, others, countError, photo, camera });
      for (const p of s.products) {
        const mine = old.products.find((x) => x.id === p.id);
        if (mine) Object.assign(p, { count: mine.count, fit: mine.fit });
      }
    } else {
      if (old.count === 'loading') this.stopWork();
      if (old.camera === 'pickup' || s.count === 'none') s.camera = old.camera;
    }
    const fresh = s.offer?.no !== old.offer?.no;
    if (!fresh && s.offer) {
      if (s.offer.type === 'pack') {
        const free = new Set(this.boxes.filter((b) => b.status === 'free').map((b) => b.no));
        s.cartBoxes = old.cartBoxes.filter((no) => free.has(no));
        s.cart = s.cartBoxes.length ? { pack: s.cartBoxes.length } : {};
      } else {
        s.cart = Object.fromEntries(s.offer.items.map((i) => [i.id, Math.min(old.cart[i.id] ?? 0, i.left)]));
      }
    }
    this.offerSeen = fresh ? !this.offerIsLive : offerSeen;
    if (fresh && !first && this.alerts && this.newOffer && this.account.role === 'pembeli') {
      const alert = this.offerAlert;
      if (alert) this.onOffer?.(alert);
    }
    this.changed();
  }

  /** One request at a time and in order. Only the last answer is shown, so quick taps do not jump back. */
  private ask(request: OnlineRequest): Promise<OnlineAnswer | null> {
    this.pending++;
    const job = this.queue.then(async () => {
      try {
        const answer = await this.send(request);
        this.pending--;
        this.offline = false;
        if (!this.pending) this.apply(answer);
        if (answer.message) this.say(answer.message);
        return answer;
      } catch (error) {
        const problem = error instanceof OnlineError ? error.problem : 'server';
        this.pending = Math.max(0, this.pending - 1);
        if (problem === 'offline') this.offline = true;
        if (problem === 'signed-out') this.onSignedOut?.();
        if (request.do !== 'view') {
          this.say(problems[problem]);
          // The screen may show a change that never arrived.
          if (!this.pending && problem !== 'signed-out') {
            this.seen = Math.min(this.seen, 0);
            void this.refresh();
          }
        } else this.changed();
        return null;
      }
    });
    this.queue = job;
    return job;
  }

  /** Looks for news, unless an answer is already on its way. */
  async refresh() {
    if (!this.pending) await this.ask({ do: 'view' });
  }

  private async act(name: ActionName, input: object = {}) {
    if (this.waiting.has(name)) return null;
    this.waiting.add(name);
    try {
      return await this.ask({ do: 'act', name, input });
    } finally {
      this.waiting.delete(name);
    }
  }

  /** For steppers and switches: the screen changes at once. */
  private actNow(name: ActionName, input: object) {
    void this.ask({ do: 'act', name, input });
  }

  // ---- staff

  override confirmCount() {
    if (this.s.count !== 'review') return;
    if (!this.totalCount) return this.say('Isi jumlah roti dulu');
    void this.act('confirmCount', {
      by: this.s.countedBy,
      breads: this.activeProducts.map(({ id, count, fit }) => ({ id, count, fit })),
    });
  }
  override recount() { void this.act('recount'); }
  override async submitHandOver(code = '') {
    const wanted = code.trim().toUpperCase().slice(0, 20);
    await this.act('handOver', { code: wanted });
    return this.s.orders.some((o) => o.code === wanted && o.status === 'selesai');
  }
  override async submitScan(data: string) {
    if (/^LB-\d{1,12}$/i.test(data.trim())) return this.submitHandOver(data);
    this.say('Itu bukan kode Ladybite');
    return false;
  }

  // ---- owner

  override async think() { await this.act('think'); }
  override useBackupPlan() { void this.act('useBackupPlan'); }
  override approve() {
    if (this.s.proposal) void this.act('approve', { id: this.s.proposal.id });
  }
  override editProposal(type: OfferType, discount: number, units: number) {
    const id = this.s.proposal?.id;
    if (!super.editProposal(type, discount, units)) return false;
    void this.act('editProposal', { id, type, discount, units });
    return true;
  }
  override reject(reason: RejectReason) {
    if (this.s.proposal) void this.act('reject', { id: this.s.proposal.id, reason });
  }
  override decideRefund(id: number, approve: boolean) { void this.act('decideRefund', { id, approve }); }
  override changeMaxDiscount(by: number) { super.changeMaxDiscount(by); this.actNow('changeMaxDiscount', { by }); }
  override changeFloor(by: number) { super.changeFloor(by); this.actNow('changeFloor', { by }); }
  override toggleOfferType(type: OfferType) { super.toggleOfferType(type); this.actNow('toggleOfferType', { type }); }
  override changePrice(id: string, by: number) { super.changePrice(id, by); this.actNow('changePrice', { id, by }); }
  override changeMade(id: string, by: number) { super.changeMade(id, by); this.actNow('changeMade', { id, by }); }
  override changeAdvice(id: string, by: number) { super.changeAdvice(id, by); this.actNow('changeAdvice', { id, by }); }
  override toggleProduct(id: string) { this.actNow('toggleProduct', { id }); }
  override addProduct(name: string, price: string, description = '', icon?: BreadIcon) {
    if (!super.addProduct(name, price, description, icon)) return false;
    this.actNow('addProduct', { name: name.slice(0, 100), price: price.slice(0, 20), description: description.slice(0, 120), ...(icon && { icon }) });
    return true;
  }
  override approveAdvice() { void this.act('approveAdvice'); }
  override advanceClock() { void this.act('advanceClock'); }
  override startNextNight() {
    void this.act('startNextNight');
    return true;
  }
  override clearHistory() { void this.act('clearHistory'); }

  // ---- buyer

  override setAlerts(on: boolean) {
    super.setAlerts(on);
    this.onAlertsChanged?.(on);
  }
  override async submitOrder(): Promise<Order | null> {
    const { offer, cart, cartBoxes } = this.s;
    if (!offer?.no || !this.offerIsVisible || !this.cartUnits) {
      this.say(this.cartUnits ? 'Penawaran sudah tidak tersedia' : 'Pilih jumlah dulu');
      return null;
    }
    const answer = await this.act('placeOrder', { offer: offer.no, cart, boxes: cartBoxes });
    return (answer?.order && this.order(answer.order)) || null;
  }
  /** The page where the buyer pays, or nothing when it is not possible now. */
  async paymentPage(id: number) {
    const known = this.order(id)?.payUrl;
    if (known) return known;
    if (this.waiting.has('pay')) return undefined;
    this.waiting.add('pay');
    await this.ask({ do: 'pay', order: id });
    this.waiting.delete('pay');
    return this.order(id)?.payUrl;
  }
  override cancelOrder(id: number) { void this.act('cancelOrder', { id }); }
  override askRefund(id: number) { void this.act('askRefund', { id }); }
}
