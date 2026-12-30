/** Stand in for the AI in tests: fixed answers, in the same shape as the server's. */
import { AgentError, type AgentClient, type CountClient } from '../agent/protocol.ts';
import { backupChoice } from './rules.ts';

export const testAgent: AgentClient = async function* (shop) {
  yield { type: 'step', tool: 'get_leftovers', input: '', result: 'dibaca', ok: true };
  const choice = backupChoice(shop.stock, shop.rules, !!shop.offer, shop.rejections.at(-1));
  if (choice) yield { type: 'plan', choice, why: 'Alasan dari tes' };
  else yield { type: 'none', why: 'Tidak ada rencana' };
};

export const samplePhoto = { uri: 'contoh', width: 4, height: 3 };
export const darkPhoto = { uri: 'gelap', width: 4, height: 3 };
const onShelf: Record<string, number> = { sobek: 6, croissant: 8, donat: 5, cokelat: 5 };

export const testCounter: CountClient = async (photo, breads) => {
  if (photo === darkPhoto) return { type: 'unreadable', problem: 'dark' };
  if (photo !== samplePhoto) throw new AgentError('offline');
  return { type: 'counted', others: 0, breads: breads.map(({ id }) => ({ id, count: onShelf[id] ?? 0, sure: id !== 'donat' })) };
};
