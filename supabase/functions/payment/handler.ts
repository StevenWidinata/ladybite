import { readBody } from '../_shared/http.ts';
import { isGenuine, isPaid, notification } from './midtrans.ts';

/** Midtrans signs its messages with the Signature Secret Key. Older accounts have none apart from the server key. */
type Options = { serverKey?: string; signatureKey?: string; settle: (id: string, amount: number, paid: boolean) => Promise<number> };

export const createPaymentHandler = ({ serverKey, signatureKey = serverKey, settle }: Options) => async (request: Request) => {
  const reply = (status: number) => new Response(null, { status });
  if (request.method !== 'POST') return reply(405);
  if (!serverKey || !signatureKey) return reply(503);
  const message = await readBody(request, notification, 20_000);
  if (!message) return reply(400);
  if (!(await isGenuine(message, signatureKey))) return reply(403);
  const paid = isPaid(message);
  if (paid === null) return reply(200);
  try {
    return reply(await settle(message.order_id, Number(message.gross_amount), paid));
  } catch (error) {
    // Midtrans sends it again after an error.
    console.error(error);
    return reply(500);
  }
};
