/** Stands in for the AI in tests: fixed rules, but the same events as the server. */
import type { AgentClient } from '../agent/protocol.ts';
import { backupChoice } from './rules.ts';

export const testAgent: AgentClient = async function* (shop) {
  yield { type: 'step', tool: 'get_leftovers', input: '', result: 'dibaca', ok: true };
  const choice = backupChoice(shop.stock, shop.rules, !!shop.offer, shop.rejections.at(-1));
  if (choice) yield { type: 'plan', choice, why: 'Alasan dari tes' };
  else yield { type: 'none', why: 'Tidak ada rencana' };
};
