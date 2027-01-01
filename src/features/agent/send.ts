import { fetch } from 'expo/fetch';
import { Platform } from 'react-native';

type Answer = Pick<Response, 'ok' | 'status' | 'body' | 'json'>;
type Send = (url: string, body: string, signal: AbortSignal) => Promise<Answer>;

const headers = { 'Content-Type': 'application/json' };

export const send: Send = (url, body, signal) => fetch(url, { method: 'POST', headers, body, signal });

/**
 * For asking a second time. On phones `fetch` keeps using one connection, even a dead one that never answers.
 * XMLHttpRequest opens its own. A browser finds out by itself. The answer arrives in one piece.
 */
export const sendApart: Send = Platform.OS === 'web' ? send : (url, body, signal) => new Promise((done, fail) => {
  const request = new XMLHttpRequest();
  request.open('POST', url);
  Object.entries(headers).forEach(([name, value]) => request.setRequestHeader(name, value));
  request.onload = () => {
    const { status, responseText } = request;
    done({
      ok: status >= 200 && status < 300,
      status,
      json: async () => JSON.parse(responseText),
      body: new ReadableStream({
        start(stream) {
          stream.enqueue(new TextEncoder().encode(responseText));
          stream.close();
        },
      }),
    });
  };
  request.onerror = request.onabort = () => fail(new Error('No answer'));
  signal.addEventListener('abort', () => request.abort());
  if (signal.aborted) fail(new Error('Stopped'));
  else request.send(body);
});
