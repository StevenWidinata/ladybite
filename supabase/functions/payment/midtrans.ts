/** Midtrans in test mode. Only the sandbox address is used, so real money can never move. */
import * as z from 'zod';

const SANDBOX = 'https://app.sandbox.midtrans.com';

export const createSnap = (serverKey: string, base = SANDBOX) => async ({ id, amount }: { id: string; amount: number }) => {
  const response = await fetch(`${base}/snap/v1/transactions`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', Authorization: `Basic ${btoa(`${serverKey}:`)}` },
    body: JSON.stringify({
      transaction_details: { order_id: id, gross_amount: amount },
      // As long as an unpaid order is kept.
      expiry: { unit: 'minutes', duration: 15 },
    }),
    signal: AbortSignal.timeout(15_000),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || typeof body.redirect_url !== 'string' || !body.redirect_url.startsWith(`${base}/`)) {
    throw new Error(`Midtrans ${response.status}: ${JSON.stringify(body.error_messages ?? '').slice(0, 300)}`);
  }
  return body.redirect_url as string;
};

export const notification = z.object({
  order_id: z.string().max(60),
  status_code: z.string().max(10),
  gross_amount: z.string().regex(/^\d{1,12}(\.\d{2})?$/),
  signature_key: z.string().regex(/^[0-9a-f]{128}$/i),
  transaction_status: z.string().max(40),
  fraud_status: z.string().max(40).optional(),
});
export type Notification = z.infer<typeof notification>;

/** Only Midtrans and this server know the key, so nobody else can make this signature. */
export async function isGenuine(n: Notification, signatureKey: string) {
  const text = new TextEncoder().encode(n.order_id + n.status_code + n.gross_amount + signatureKey);
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-512', text));
  const given = n.signature_key.toLowerCase();
  let different = 0;
  // Looks at every byte, so the time it takes tells nothing.
  hash.forEach((byte, i) => { different |= byte ^ parseInt(given.slice(i * 2, i * 2 + 2), 16); });
  return different === 0;
}

/** Null when the payment is still open. After "deny" the buyer can try another card on the same page. */
export function isPaid(n: Notification): boolean | null {
  if (n.transaction_status === 'settlement') return true;
  if (n.transaction_status === 'capture') return n.fraud_status === 'accept' ? true : null;
  return ['cancel', 'expire', 'failure'].includes(n.transaction_status) ? false : null;
}
