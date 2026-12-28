import { useSyncExternalStore } from 'react';

import { Evening } from './evening';

const evening = new Evening();
const version = () => evening.version;

/** The shared evening. The screen draws again after every change. */
export function useEvening() {
  useSyncExternalStore(evening.subscribe, version, version);
  return evening;
}
