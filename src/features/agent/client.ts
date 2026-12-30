import { fetch } from 'expo/fetch';

import { readEvents } from './events.ts';
import { AgentError, type AgentClient } from './protocol.ts';

/** Only the address is public. The AI key stays on the server. */
const url = process.env.EXPO_PUBLIC_AGENT_URL || (__DEV__ ? 'http://localhost:8787/agent' : '');

export const agentClient: AgentClient = async function* (shop, signal) {
  if (!url) throw new AgentError('setup');
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(shop),
      signal,
    });
  } catch {
    throw new AgentError('offline');
  }
  if (response.status === 429) throw new AgentError('quota');
  if (response.status === 503) throw new AgentError('setup');
  if (!response.ok || !response.body) throw new AgentError('invalid');
  yield* readEvents(response.body);
};
