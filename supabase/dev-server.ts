/** Runs the agent on this computer until it moves to Supabase. Start with `npm run agent`. */
import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import type { ReadableStream as NodeStream } from 'node:stream/web';

import { listOf } from './functions/_shared/http.ts';
import { geminis } from './functions/agent/gemini.ts';
import { createHandler } from './functions/agent/handler.ts';

const { AI_API_KEY, AI_MODEL, ALLOWED_ORIGINS, HOST = '127.0.0.1', PORT = '8787' } = process.env;
const handle = createHandler({ models: geminis(AI_API_KEY, AI_MODEL), origins: listOf(ALLOWED_ORIGINS) });

createServer(async (req, res) => {
  const left = new AbortController();
  res.on('close', () => left.abort());
  try {
    const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
    const response = await handle(new Request(new URL(req.url ?? '/', 'http://local'), {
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
  console.log(`Agen siap di http://${HOST}:${PORT}/agent, ${AI_API_KEY ? 'kunci AI terisi' : 'tetapi AI_API_KEY belum diisi'}`);
});
