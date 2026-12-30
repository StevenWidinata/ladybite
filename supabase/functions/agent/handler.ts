/** The agent's web address. `/plan` streams one JSON event per line, `/count` reads a shelf photo. */
import * as z from 'zod';

import { AgentError, type AgentEvent, type CountAnswer, type CountRequest, type ShopSnapshot } from '../../../src/features/agent/protocol.ts';
import { runAgent } from './agent.ts';
import { countPhoto } from './count.ts';
import { withBackup, type Model } from './gemini.ts';

const MAX_PLAN_BODY = 20_000;
const MAX_PHOTO_BODY = 3_000_000;
const RUN_TIMEOUT = 90_000;
const MINUTE = 60_000;

const amount = z.number().int().min(0).max(9_999);
const offerType = z.enum(['pack', 'closed', 'donate', 'open']);
const name = z.string().trim().min(1).max(40);
const percent = z.number().int().min(0).max(100);
const choice = { type: offerType, discount: percent, units: amount };
const snapshot = z.strictObject({
  time: z.string().regex(/^\d\d\.\d\d$/),
  minutesLeft: z.number().int().min(0).max(1_440),
  counted: amount,
  stock: z.array(z.strictObject({ id: name, name, qty: amount, price: z.number().int().min(0).max(10_000_000) })).min(1).max(60),
  usualSales: z.array(z.strictObject({ name, qty: amount })).max(60),
  rules: z.strictObject({
    maxDiscount: percent,
    floor: z.number().int().min(0).max(10_000_000),
    types: z.strictObject({ pack: z.boolean(), closed: z.boolean(), donate: z.boolean(), open: z.boolean() }),
  }),
  offer: z.strictObject({ ...choice, sold: amount }).nullable(),
  rejections: z.array(z.strictObject({ ...choice, reason: z.enum(['disc', 'type', 'donate', 'sell']) })).max(20),
}) satisfies z.ZodType<ShopSnapshot>;

const photoCount = z.strictObject({
  // Every JPEG starts like this.
  photo: z.string().max(MAX_PHOTO_BODY).regex(/^\/9j\/[A-Za-z0-9+/]+={0,2}$/),
  breads: z.array(z.strictObject({ id: name, name, description: z.string().max(60).optional() })).min(1).max(60),
}) satisfies z.ZodType<CountRequest>;

type Options = {
  /** Best first. Empty when the server has no AI key yet. */
  models: Model[];
  /** Web pages that may call this. Phones send no origin. */
  origins: string[];
  perMinute?: number;
};

const local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

/** `ip` must come from the connection or a trusted proxy, never straight from a header. */
export function createHandler({ models, origins, perMinute = 6 }: Options) {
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
    const job = new URL(request.url).pathname.split('/').at(-1);
    if (job !== 'plan' && job !== 'count') return fail(404);
    if (!models.length) return fail(503);
    if (tooMany(ip)) return fail(429);
    const gone = new AbortController();
    const signal = AbortSignal.any([gone.signal, request.signal, AbortSignal.timeout(RUN_TIMEOUT)]);
    const model = withBackup(models);

    if (job === 'count') {
      const photo = await readBody(request, photoCount, MAX_PHOTO_BODY);
      return photo ? Response.json(await count(photo, model, signal), { headers }) : fail(400);
    }
    const shop = await readBody(request, snapshot, MAX_PLAN_BODY);
    if (!shop) return fail(400);
    const events = plan(shop, model, signal);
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

function codeOf(error: unknown) {
  if (error instanceof AgentError) return error.code;
  console.error(error);
  return 'invalid';
}

async function count(photo: CountRequest, model: Model, signal: AbortSignal): Promise<CountAnswer> {
  try {
    return await countPhoto(photo, model, signal);
  } catch (error) {
    return { type: 'error', code: codeOf(error) };
  }
}

async function* plan(shop: ShopSnapshot, model: Model, signal: AbortSignal): AsyncGenerator<AgentEvent> {
  try {
    yield* runAgent({ shop, model, signal });
  } catch (error) {
    yield { type: 'error', code: codeOf(error) };
  }
}

async function readBody<T>(request: Request, schema: z.ZodType<T>, most: number): Promise<T | null> {
  if (Number(request.headers.get('content-length')) > most || !request.body) return null;
  const decoder = new TextDecoder();
  let text = '';
  let size = 0;
  const reader = request.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > most) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
  try {
    return schema.parse(JSON.parse(text + decoder.decode()));
  } catch {
    return null;
  }
}
