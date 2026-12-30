/** The shared shop. Everything goes through here: load, check, change, save, or try again when another phone was first. */
import * as z from 'zod';

import { AgentError, type AgentEvent, type CountAnswer, type CountRequest, type ShopSnapshot } from '../../../src/features/agent/protocol.ts';
import type { Order } from '../../../src/features/evening/evening.ts';
import { actions, SharedEvening, viewFor, type ActionName, type Who } from './actions.ts';

export type Payment = { id: string; shop: string; order: number; amount: number };
export type Store = {
  load(shop: string): Promise<{ version: number; state: unknown }>;
  /** False when `version` is no longer the latest. */
  save(shop: string, version: number, state: unknown): Promise<boolean>;
  addPayment(payment: Payment & { user: string; url: string }): Promise<void>;
  payment(id: string): Promise<Payment | null>;
  settle(id: string, status: 'paid' | 'failed' | 'late'): Promise<void>;
};
type Parts = {
  store: Store;
  /** Null while the payment key is missing. */
  createPayment: ((payment: { id: string; amount: number }) => Promise<string>) | null;
  agent: (shop: ShopSnapshot, signal: AbortSignal) => AsyncIterable<AgentEvent>;
  count: (request: CountRequest, signal: AbortSignal) => Promise<CountAnswer>;
  aiAllowed: (user: string) => Promise<boolean>;
  background: (work: Promise<unknown>) => void;
};

const TRIES = 8;
const AGENT_TIMEOUT = 100_000;
const name = z.string().trim().min(1).max(40);

export const shopRequest = z.discriminatedUnion('do', [
  z.strictObject({ do: z.literal('view') }),
  z.strictObject({ do: z.literal('act'), name: z.string().max(40), input: z.unknown() }),
  z.strictObject({ do: z.literal('pay'), order: z.number().int().positive() }),
  z.strictObject({
    do: z.literal('count'),
    // Every JPEG starts like this.
    photo: z.string().max(3_000_000).regex(/^\/9j\/[A-Za-z0-9+/]+={0,2}$/),
    breads: z.array(z.strictObject({ id: name, name, description: z.string().max(60).optional() })).min(1).max(60),
  }),
]);
export type ShopRequest = z.infer<typeof shopRequest>;
export type ShopAnswer = { status: number; body?: unknown };

export function createShop({ store, createPayment, agent, count, aiAllowed, background }: Parts) {
  async function change<T>(shop: string, edit: (e: SharedEvening) => T) {
    for (let attempt = 0; attempt < TRIES; attempt++) {
      // Phones that were first need a moment. A bit of chance keeps the others from colliding again.
      if (attempt) await new Promise((next) => setTimeout(next, Math.random() * 40 * attempt));
      const { version, state } = await store.load(shop);
      const e = new SharedEvening();
      if (state && !e.load(JSON.stringify(state), false)) throw new Error('The saved evening cannot be read');
      // Not the stored text: the database puts the fields in another order.
      const before = state ? e.save() : '';
      e.tidy();
      const result = edit(e);
      const message = e.s.toast;
      const after = e.save();
      if (after !== before) {
        if (!(await store.save(shop, version, JSON.parse(after)))) continue;
        if (e.wanted) background(runAgent(shop, e.wanted));
        return { e, result, message, version: version + 1 };
      }
      return { e, result, message, version };
    }
    throw new Error('Too many people at once');
  }

  /** Runs after the answer went out. Every step is saved, so the owner can watch it. */
  async function runAgent(shop: string, { runId, shop: snapshot }: NonNullable<SharedEvening['wanted']>) {
    const report = async (event: AgentEvent) => (await change(shop, (e) => e.agentEvent(runId, event))).result;
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), AGENT_TIMEOUT);
    try {
      if (!(await aiAllowed(shop))) throw new AgentError('quota');
      for await (const event of agent(snapshot, stop.signal)) {
        if (await report(event)) return;
      }
      throw new AgentError('invalid');
    } catch (error) {
      if (!(error instanceof AgentError)) console.error(error);
      await report({ type: 'error', code: error instanceof AgentError ? error.code : 'invalid' }).catch(console.error);
    } finally {
      clearTimeout(timer);
      stop.abort();
    }
  }

  const answer = (who: Who, { e, message, version }: { e: SharedEvening; message: string; version: number }, order?: Order | null): ShopAnswer =>
    ({ status: 200, body: { version, message, view: viewFor(e, who), ...(order && { order: order.id }) } });

  async function handle(shop: string, who: Who, request: ShopRequest, signal: AbortSignal): Promise<ShopAnswer> {
    switch (request.do) {
      case 'view':
        return answer(who, await change(shop, () => {}));
      case 'act': {
        const action = Object.hasOwn(actions, request.name) ? actions[request.name as ActionName] : null;
        if (!action) return { status: 404 };
        if (!action.roles.includes(who.role)) return { status: 403 };
        const input = action.input.safeParse(request.input);
        if (!input.success) return { status: 400 };
        const done = await change(shop, (e) => action.run(e, input.data, who));
        return answer(who, done, done.result || null);
      }
      case 'pay': {
        if (who.role !== 'pembeli') return { status: 403 };
        const find = (e: SharedEvening) => e.s.orders.find((o) => o.id === request.order && o.buyer === who.user);
        const now = await change(shop, (e) => {
          const order = find(e);
          if (order?.status !== 'bayar') e.say('Pesanan ini tidak menunggu pembayaran');
          else if (!order.payUrl && !createPayment) e.say('Pembayaran belum dipasang di server');
          return order;
        });
        const order = now.result;
        if (order?.status !== 'bayar' || order.payUrl || !createPayment) return answer(who, now);
        // The amount comes from the saved order, never from the phone.
        const id = `ladybite-${crypto.randomUUID()}`;
        const url = await createPayment({ id, amount: order.total });
        await store.addPayment({ id, shop, order: order.id, amount: order.total, user: who.user, url });
        return answer(who, await change(shop, (e) => {
          const same = find(e);
          if (same?.status === 'bayar') same.payUrl ??= url;
        }));
      }
      case 'count': {
        if (who.role === 'pembeli') return { status: 403 };
        if (!(await aiAllowed(shop))) return { status: 200, body: { type: 'error', code: 'quota' } satisfies CountAnswer };
        const { photo, breads } = request;
        return { status: 200, body: await count({ photo, breads }, signal) };
      }
    }
  }

  /** Called after the payment provider's signature was checked. */
  async function settle(id: string, amount: number, paid: boolean): Promise<number> {
    const payment = await store.payment(id);
    if (!payment) return 404;
    if (payment.amount !== amount) return 400;
    if (!paid) {
      await store.settle(id, 'failed');
      // The buyer can start a new payment.
      await change(payment.shop, (e) => {
        const order = e.order(payment.order);
        if (order?.status === 'bayar') delete order.payUrl;
      });
      return 200;
    }
    const { result } = await change(payment.shop, (e) => e.markPaid(payment.order));
    await store.settle(id, result === 'paid' || result === 'known' ? 'paid' : 'late');
    return 200;
  }

  return { handle, settle };
}
