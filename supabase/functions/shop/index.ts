import { crossOrigin, readBody } from '../_shared/http.ts';
import { admin, origins, serve, takeTicket } from '../_shared/runtime.ts';
import type { ShopRole } from './actions.ts';
import { shop } from './parts.ts';
import { shopRequest } from './shop.ts';

/** There is one shop for now. */
const SHOP = '5b0f7c1e-2d43-4c8a-9a51-6f1f3c0a7e10';
const PER_MINUTE = 120;

async function whoIs(request: Request) {
  const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return null;
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return null;
  const member = await admin.from('members').select('role').eq('user_id', data.user.id).eq('shop_id', SHOP).maybeSingle();
  if (member.error) throw member.error;
  return { user: data.user.id, role: (member.data?.role ?? 'pembeli') as ShopRole };
}

serve(async (request) => {
  const { welcome, headers } = crossOrigin(request, origins, 'authorization, content-type, apikey, x-client-info');
  const reply = (status: number, body?: unknown) =>
    body === undefined ? new Response(null, { status, headers }) : Response.json(body, { status, headers });
  if (!welcome) return reply(403);
  if (request.method === 'OPTIONS') return reply(204);
  if (request.method !== 'POST') return reply(405);
  try {
    const who = await whoIs(request);
    if (!who) return reply(401);
    if (!(await takeTicket(`shop:${who.user}`, PER_MINUTE, 60))) return reply(429);
    const body = await readBody(request, shopRequest, 3_100_000);
    if (!body) return reply(400);
    const answer = await shop.handle(SHOP, who, body, AbortSignal.any([request.signal, AbortSignal.timeout(90_000)]));
    return reply(answer.status, answer.body === undefined ? undefined
      : body.do === 'view' || body.do === 'act' || body.do === 'pay' ? { ...answer.body as object, role: who.role, shop: SHOP } : answer.body);
  } catch (error) {
    console.error(error);
    return reply(500);
  }
});
