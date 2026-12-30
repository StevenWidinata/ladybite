/** Runs the agent on this computer until it moves to Supabase. Start with `npm run agent`. */
import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import type { ReadableStream as NodeStream } from 'node:stream/web';

import { gemini } from './functions/agent/gemini.ts';
import { createHandler } from './functions/agent/handler.ts';

const { AI_API_KEY, AI_MODEL, ALLOWED_ORIGINS, HOST = '127.0.0.1', PORT = '8787' } = process.env;
const name = AI_MODEL || 'gemini-3.8-flash';
const handle = createHandler({
  model: AI_API_KEY ? gemini({ apiKey: AI_API_KEY, model: name }) : null,
  origins: (ALLOWED_ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean),
});

createServer(async (req, res) => {
  const left = new AbortController();
  res.on('close', () => left.abort());
  try {
    if (new URL(req.url ?? '/', 'http://local').pathname !== '/agent') return void res.writeHead(404).end();
    const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
    const response = await handle(new Request('http://local/agent', {
      method: req.method,
      headers: Object.entries(req.headers).flatMap(([k, v]) => typeof v === 'string' ? [[k, v] as [string, string]] : []),
      body: hasBody ? Readable.toWeb(req) as ReadableStream : undefined,
      signal: left.signal,
      // Node needs this to send a body as a stream.
      duplex: 'half',
    } as RequestInit), req.socket.remoteAddress ?? '');
    res.writeHead(response.status, Object.fromEntries(response.headers));
    if (!response.body) return void res.end();
    Readable.fromWeb(response.body as NodeStream).on('error', () => res.destroy()).pipe(res);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
}).listen(Number(PORT), HOST, () => {
  console.log(`Agen siap di http://${HOST}:${PORT}/agent, ${AI_API_KEY ? `model ${name}` : 'tetapi AI_API_KEY belum diisi'}`);
});
