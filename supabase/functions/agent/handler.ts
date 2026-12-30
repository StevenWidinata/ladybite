/** The agent's web address: checks the request, then streams one JSON event per line. */
import * as z from 'zod';

import { AgentError, type AgentEvent, type ShopSnapshot } from '../../../src/features/agent/protocol.ts';
import { runAgent } from './agent.ts';
import type { Model } from './gemini.ts';

const MAX_BODY = 20_000;
const RUN_TIMEOUT = 90_000;
const MINUTE = 60_000;

const count = z.number().int().min(0).max(9_999);
const offerType = z.enum(['pack', 'closed', 'donate', 'open']);
const name = z.string().trim().min(1).max(40);
const percent = z.number().int().min(0).max(100);
const choice = { type: offerType, discount: percent, units: count };
const snapshot = z.strictObject({
  time: z.string().regex(/^\d\d\.\d\d$/),
  minutesLeft: z.number().int().min(0).max(1_440),
  counted: count,
  stock: z.array(z.strictObject({ id: name, name, qty: count, price: z.number().int().min(0).max(10_000_000) })).min(1).max(60),
  usualSales: z.array(z.strictObject({ name, qty: count })).max(60),
  rules: z.strictObject({
    maxDiscount: percent,
    floor: z.number().int().min(0).max(10_000_000),
    types: z.strictObject({ pack: z.boolean(), closed: z.boolean(), donate: z.boolean(), open: z.boolean() }),
  }),
  offer: z.strictObject({ ...choice, sold: count }).nullable(),
  rejections: z.array(z.strictObject({ ...choice, reason: z.enum(['disc', 'type', 'donate', 'sell']) })).max(20),
}) satisfies z.ZodType<ShopSnapshot>;

type Options = {
  /** Empty when the server has no AI key yet. */
  model: Model | null;
  /** Web pages that may call this. Phones send no origin. */
  origins: string[];
  perMinute?: number;
};

const local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

/** `ip` must come from the connection or a trusted proxy, never straight from a header. */
export function createHandler({ model, origins, perMinute = 6 }: Options) {
  const recent = new Map<string, number[]>();
  const tooMany = (ip: string) => {
    const now = Date.now();
    for (const [key, times] of recent) if (now - times.at(-1)! > MINUTE) recent.delete(key);
    const times = (recent.get(ip) ?? []).filter((t) => now - t < MINUTE);
    if (times.length >= perMinute) return true;
    recent.set(ip, [...times, now]);
    return false;
  };

  return async (request: Request, ip: string): Promise<Response> => {
    const origin = request.headers.get('origin');
    const welcome = !origin || (origins.length ? origins.includes(origin) : local.test(origin));
    const headers: Record<string, string> = { Vary: 'Origin', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
    if (origin && welcome) {
      headers['Access-Control-Allow-Origin'] = origin;
      headers['Access-Control-Allow-Headers'] = 'content-type';
      headers['Access-Control-Allow-Methods'] = 'POST';
    }
    const fail = (status: number) => new Response(null, { status, headers });

    if (!welcome) return fail(403);
    if (request.method === 'OPTIONS') return fail(204);
    if (request.method !== 'POST') return fail(405);
    if (!model) return fail(503);
    if (tooMany(ip)) return fail(429);
    const shop = await readShop(request);
    if (!shop) return fail(400);

    const gone = new AbortController();
    const signal = AbortSignal.any([gone.signal, request.signal, AbortSignal.timeout(RUN_TIMEOUT)]);
    const events = answer(shop, model, signal);
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      async pull(controller) {
        const next = await events.next();
        if (next.done) controller.close();
        else controller.enqueue(encoder.encode(`${JSON.stringify(next.value)}\n`));
      },
      cancel: () => gone.abort(),
    });
    return new Response(body, { headers: { ...headers, 'Content-Type': 'application/x-ndjson' } });
  };
}

async function* answer(shop: ShopSnapshot, model: Model, signal: AbortSignal): AsyncGenerator<AgentEvent> {
  try {
    yield* runAgent({ shop, model, signal });
  } catch (error) {
    if (!(error instanceof AgentError)) console.error(error);
    yield { type: 'error', code: error instanceof AgentError ? error.code : 'invalid' };
  }
}

async function readShop(request: Request): Promise<ShopSnapshot | null> {
  if (Number(request.headers.get('content-length')) > MAX_BODY || !request.body) return null;
  const decoder = new TextDecoder();
  let text = '';
  let size = 0;
  const reader = request.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_BODY) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
  try {
    return snapshot.parse(JSON.parse(text + decoder.decode()));
  } catch {
    return null;
  }
}
