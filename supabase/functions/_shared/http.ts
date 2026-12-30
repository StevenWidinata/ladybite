import type * as z from 'zod';

const local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

/** Browsers may only call from our own web addresses. Phones send no origin. */
export function crossOrigin(request: Request, origins: string[], allowHeaders: string) {
  const origin = request.headers.get('origin');
  const welcome = !origin || (origins.length ? origins.includes(origin) : local.test(origin));
  const headers: Record<string, string> = { Vary: 'Origin', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
  if (origin && welcome) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Headers'] = allowHeaders;
    headers['Access-Control-Allow-Methods'] = 'POST';
  }
  return { welcome, headers };
}

export const listOf = (text?: string) => (text ?? '').split(',').map((o) => o.trim()).filter(Boolean);

/** Null when the body is too large, not JSON, or not what the schema expects. */
export async function readBody<T>(request: Request, schema: z.ZodType<T>, most: number): Promise<T | null> {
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
