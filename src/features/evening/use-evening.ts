import { useSyncExternalStore } from 'react';

import { agentClient, countClient } from '@/features/agent/client';

import { Evening } from './evening';

const evening = new Evening(1, agentClient, countClient);
const version = () => evening.version;

/** The shared evening. The screen draws again after every change. */
export function useEvening() {
  useSyncExternalStore(evening.subscribe, version, version);
  return evening;
}
