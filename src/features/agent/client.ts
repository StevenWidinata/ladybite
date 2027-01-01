import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { askTwice } from './ask-twice.ts';
import { readEvents } from './events.ts';
import { AgentError, type AgentClient, type CountAnswer, type CountClient, type CountRequest, type PhotoToCount } from './protocol.ts';
import { send, sendApart } from './send.ts';

/** Only the address is public. The AI key stays on the server. */
const supabase = process.env.EXPO_PUBLIC_SUPABASE_URL;
const base = (process.env.EXPO_PUBLIC_AGENT_URL || (supabase ? `${supabase}/functions/v1/agent` : __DEV__ ? 'http://localhost:8787/agent' : '')).replace(/\/+$/, '');
/** Big enough to tell breads apart, small enough for a slow connection. */
const PHOTO_SIDE = 1280;

async function post(path: string, body: unknown, signal: AbortSignal, again: boolean) {
  if (!base) throw new AgentError('setup');
  let response;
  try {
    response = await (again ? sendApart : send)(`${base}/${path}`, JSON.stringify(body), signal);
  } catch {
    throw new AgentError('offline');
  }
  if (response.status === 429) throw new AgentError('quota');
  if (response.status === 503) throw new AgentError('setup');
  if (!response.ok) throw new AgentError('invalid');
  return response;
}

export const agentClient: AgentClient = async function* (shop, signal) {
  const response = await askTwice((s, again) => post('plan', shop, s, again), signal);
  if (!response.body) throw new AgentError('invalid');
  yield* readEvents(response.body);
};

/** A small copy of the photo as base64. */
export async function shrink(photo: PhotoToCount) {
  // Saving it again also drops the location that phones store in photos.
  const image = ImageManipulator.manipulate(photo.uri);
  if (Math.max(photo.width, photo.height) > PHOTO_SIDE) {
    image.resize(photo.width >= photo.height ? { width: PHOTO_SIDE } : { height: PHOTO_SIDE });
  }
  const small = await (await image.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.75, base64: true });
  if (!small.base64) throw new AgentError('invalid');
  return small.base64.replace(/^data:[^,]*,/, '');
}

export const countClient: CountClient = async (photo, breads, signal) => {
  const request: CountRequest = { photo: await shrink(photo), breads };
  return askTwice(async (s, again) => await (await post('count', request, s, again)).json() as CountAnswer, signal);
};
