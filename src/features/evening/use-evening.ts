import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { agentClient, countClient } from '@/features/agent/client';
import { showAlert } from '@/features/alerts/notify';
import { OnlineError, OnlineEvening } from '@/features/shop/online';
import { accounts, follow, openShop, signOut } from '@/features/shop/session';

import { Evening } from './evening';

/** The demo lives on this device. Signing in shows the shared shop instead. */
const demo = new Evening(1, agentClient, countClient);
let current: Evening = demo;
let turn = 0;
let stopFollowing = () => {};
let unreachable = false;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((f) => f());

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
const version = () => `${turn}:${current.version}:${unreachable}`;

demo.onOffer = (alert) => {
  // The notice inside the app is there either way.
  showAlert(alert).catch(() => {});
};
demo.subscribe(() => { if (current === demo) tell(); });

/** The evening on the screen. The screen draws again after every change. */
export function useEvening() {
  useSyncExternalStore(subscribe, version, version);
  return current;
}

/** Who is signed in. `unreachable` means they are, but the shared shop did not answer. */
export function useAccount() {
  useSyncExternalStore(subscribe, version, version);
  const online = current instanceof OnlineEvening ? current : null;
  return { account: online?.account ?? null, offline: online?.offline ?? false, unreachable };
}

function show(next: Evening) {
  stopFollowing();
  stopFollowing = () => {};
  current = next;
  turn++;
  tell();
}

/** Opens the shared shop, or stays in the demo when nobody is signed in. */
export async function enterShop() {
  try {
    const online = await openShop();
    unreachable = false;
    if (!online) {
      show(demo);
      return null;
    }
    online.alerts = demo.alerts;
    online.onAlertsChanged = (on) => demo.setAlerts(on);
    online.onOffer = demo.onOffer;
    online.onSignedOut = () => void leaveShop();
    online.subscribe(() => { if (current === online) tell(); });
    show(online);
    stopFollowing = follow(online);
    return online.account.role;
  } catch (error) {
    if (error instanceof OnlineError && error.problem === 'signed-out') await signOut();
    else unreachable = true;
    show(demo);
    throw error;
  }
}

/** The "Coba lagi" buttons. Says so when the shared shop still does not answer. */
export function retryShop() {
  enterShop().catch(() => { if (unreachable) demo.say('Masih belum tersambung'); });
}

export async function leaveShop() {
  unreachable = false;
  show(demo);
  await signOut().catch(() => {});
}

/** Null until Supabase is connected. */
export const authClient = accounts(async () => {
  const role = await enterShop();
  if (!role) throw new OnlineError('server');
  return role;
});

const KEY = 'ladybite';
const PAUSE = 300;
let saved = '';
let timer: ReturnType<typeof setTimeout> | undefined;
let warned = false;

async function save() {
  clearTimeout(timer);
  timer = undefined;
  const text = demo.save();
  if (text === saved) return;
  try {
    await AsyncStorage.setItem(KEY, text);
    saved = text;
  } catch {
    if (!warned) demo.say('Data tidak bisa disimpan di perangkat ini');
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
      .then((text) => { if (text) demo.load(text); })
      .catch(() => {})
      .then(() => enterShop())
      .catch(() => {})
      .then(() => {
        if (gone) return;
        const unsubscribe = demo.subscribe(() => { timer ??= setTimeout(save, PAUSE); });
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
  await leaveShop();
  demo.wipe();
  await AsyncStorage.removeItem(KEY).catch(() => {});
}
