import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { fetch } from 'expo/fetch';

import { readEvents } from './events.ts';
import { AgentError, type AgentClient, type CountAnswer, type CountClient, type CountRequest } from './protocol.ts';

/** Only the address is public. The AI key stays on the server. */
const base = (process.env.EXPO_PUBLIC_AGENT_URL || (__DEV__ ? 'http://localhost:8787/agent' : '')).replace(/\/+$/, '');
/** Big enough to tell breads apart, small enough for a slow connection. */
const PHOTO_SIDE = 1280;

async function post(path: string, body: unknown, signal: AbortSignal) {
  if (!base) throw new AgentError('setup');
  let response;
  try {
    response = await fetch(`${base}/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    });
  } catch {
    throw new AgentError('offline');
  }
  if (response.status === 429) throw new AgentError('quota');
  if (response.status === 503) throw new AgentError('setup');
  if (!response.ok) throw new AgentError('invalid');
  return response;
}

export const agentClient: AgentClient = async function* (shop, signal) {
  const response = await post('plan', shop, signal);
  if (!response.body) throw new AgentError('invalid');
  yield* readEvents(response.body);
};

export const countClient: CountClient = async (photo, breads, signal) => {
  // Saving it again also drops the location that phones store in photos.
  const image = ImageManipulator.manipulate(photo.uri);
  if (Math.max(photo.width, photo.height) > PHOTO_SIDE) {
    image.resize(photo.width >= photo.height ? { width: PHOTO_SIDE } : { height: PHOTO_SIDE });
  }
  const small = await (await image.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.75, base64: true });
  if (!small.base64) throw new AgentError('invalid');
  const request: CountRequest = { photo: small.base64.replace(/^data:[^,]*,/, ''), breads };
  const response = await post('count', request, signal);
  return await response.json() as CountAnswer;
};
