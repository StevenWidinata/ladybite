/** The parts that only exist on Supabase: settings, the database and background work. */
import { createClient } from '@supabase/supabase-js';

import { gemini } from '../agent/gemini.ts';
import type { Payment, Store } from '../shop/shop.ts';
import { listOf } from './http.ts';

declare const Deno: { env: { get(name: string): string | undefined }; serve(handler: (request: Request) => Response | Promise<Response>): void };
declare const EdgeRuntime: { waitUntil(work: Promise<unknown>): void };

export const env = (name: string) => Deno.env.get(name) || undefined;
export const serve = (handler: (request: Request) => Response | Promise<Response>) => Deno.serve(handler);
export const background = (work: Promise<unknown>) => EdgeRuntime.waitUntil(work);
export const origins = listOf(env('ALLOWED_ORIGINS'));

function secretKey() {
  const keys = env('SUPABASE_SECRET_KEYS');
  const key = (keys && JSON.parse(keys).default) || env('SUPABASE_SERVICE_ROLE_KEY');
  if (!key) throw new Error('No Supabase secret key');
  return key as string;
}

/** Skips row level security, so every use below picks its rows by shop or by user. */
export const admin = createClient(env('SUPABASE_URL')!, secretKey(), { auth: { persistSession: false, autoRefreshToken: false } });

const DEFAULT_MODELS = 'gemini-3-flash-preview,gemini-3.1-flash-lite,gemini-3.5-flash-lite';
export function models() {
  const apiKey = env('AI_API_KEY');
  return apiKey ? listOf(env('AI_MODEL') ?? DEFAULT_MODELS).map((model) => gemini({ apiKey, model })) : [];
}

export async function takeTicket(key: string, max: number, seconds: number) {
  const { data, error } = await admin.rpc('take_ticket', { p_key: key, p_max: max, p_seconds: seconds });
  if (error) throw error;
  return data === true;
}

/** All visitors and shops together, so the free quota lasts the whole day. */
const AI_PER_DAY = 400;
export const aiAllowed = async (who: string, perMinute: number) =>
  await takeTicket(`ai:${who}`, perMinute, 60) && await takeTicket('ai:all', AI_PER_DAY, 86_400);

export const store: Store = {
  async load(shop) {
    const { data, error } = await admin.from('evenings').select('version, state').eq('shop_id', shop).single();
    if (error) throw error;
    return data;
  },
  async save(shop, version, state) {
    const { data, error } = await admin.from('evenings').update({ version: version + 1, state })
      .eq('shop_id', shop).eq('version', version).select('version');
    if (error) throw error;
    return data.length === 1;
  },
  async addPayment({ id, shop, user, order, amount, url }) {
    const { error } = await admin.from('payments').insert({ id, shop_id: shop, user_id: user, order_id: order, amount, redirect_url: url });
    if (error) throw error;
  },
  async payment(id) {
    const { data, error } = await admin.from('payments').select('id, shop_id, order_id, amount').eq('id', id).maybeSingle();
    if (error) throw error;
    return data && { id: data.id, shop: data.shop_id, order: data.order_id, amount: data.amount };
  },
  async settle(id, status) {
    const { error } = await admin.from('payments').update({ status }).eq('id', id)
      .in('status', status === 'failed' ? ['pending'] : ['pending', 'failed']);
    if (error) throw error;
  },
};

export type { Payment };
