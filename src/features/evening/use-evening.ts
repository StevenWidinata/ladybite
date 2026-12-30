import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { agentClient, countClient } from '@/features/agent/client';
import { showAlert } from '@/features/alerts/notify';

import { Evening } from './evening';

const evening = new Evening(1, agentClient, countClient);
const version = () => evening.version;

/** The shared evening. The screen draws again after every change. */
export function useEvening() {
  useSyncExternalStore(evening.subscribe, version, version);
  return evening;
}

evening.onOffer = (alert) => {
  // The notice inside the app is there either way.
  showAlert(alert).catch(() => {});
};

const KEY = 'ladybite';
const PAUSE = 300;
let saved = '';
let timer: ReturnType<typeof setTimeout> | undefined;
let warned = false;

async function save() {
  clearTimeout(timer);
  timer = undefined;
  const text = evening.save();
  if (text === saved) return;
  try {
    await AsyncStorage.setItem(KEY, text);
    saved = text;
  } catch {
    if (!warned) evening.say('Data tidak bisa disimpan di perangkat ini');
    warned = true;
  }
}

/** Loads the saved evening once, then saves after every change. True when screens may open. */
export function useSavedEvening() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let stop = () => {};
    let gone = false;
    AsyncStorage.getItem(KEY)
      .then((text) => { if (text) evening.load(text); })
      .catch(() => {})
      .then(() => {
        if (gone) return;
        const unsubscribe = evening.subscribe(() => { timer ??= setTimeout(save, PAUSE); });
        const state = AppState.addEventListener('change', (now) => { if (now !== 'active' && timer) void save(); });
        stop = () => { unsubscribe(); state.remove(); };
        setReady(true);
      });
    return () => { gone = true; stop(); };
  }, []);
  return ready;
}

/** The way out when saved data keeps breaking a screen. */
export async function forgetEverything() {
  evening.wipe();
  await AsyncStorage.removeItem(KEY).catch(() => {});
}
