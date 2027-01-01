/** Who is signed in, and the connection to the shared shop while they are. */
import { AppState } from 'react-native';

import type { AuthClient, AuthProblem } from '@/features/auth/auth';
import { askTwice } from '@/features/agent/ask-twice';
import { shrink } from '@/features/agent/client';
import { AgentError, type CountAnswer, type CountClient } from '@/features/agent/protocol';

import type { ShopRole } from '../../../supabase/functions/shop/actions.ts';
import { OnlineError, OnlineEvening, type OnlineAnswer } from './online.ts';
import { askShop, supabase } from './supabase.ts';

type Welcome = OnlineAnswer & { role: ShopRole; shop: string };

/** Live news can get lost, so the phone also looks by itself now and then. */
const LOOK_EVERY = 20_000;

const count: CountClient = async (photo, breads, signal) => {
  try {
    const request = { do: 'count', photo: await shrink(photo), breads };
    return await askTwice((s) => askShop<CountAnswer>(request, s), signal);
  } catch (error) {
    if (error instanceof AgentError) throw error;
    const problem = error instanceof OnlineError ? error.problem : 'server';
    throw new AgentError(problem === 'offline' ? 'offline' : problem === 'limit' ? 'quota' : 'invalid');
  }
};

/** Opens the shared shop for whoever is signed in. */
export async function openShop(): Promise<OnlineEvening | null> {
  const user = (await supabase?.auth.getSession())?.data.session?.user;
  if (!user) return null;
  const first = await askShop<Welcome>({ do: 'view' }, AbortSignal.timeout(10_000));
  // The name is only for greeting. The role comes from the server.
  const name = String(user.user_metadata.name ?? '').trim().slice(0, 40) || user.email || 'Kamu';
  const evening = new OnlineEvening({ name, role: first.role, shop: first.shop }, askShop, count);
  evening.apply(first);
  return evening;
}

/** Keeps the evening up to date. Returns how to stop. */
export function follow(evening: OnlineEvening) {
  if (!supabase) return () => {};
  const client = supabase;
  let soon: ReturnType<typeof setTimeout> | undefined;
  const look = () => {
    clearTimeout(soon);
    // A little apart, so not every phone asks at the same moment.
    soon = setTimeout(() => void evening.refresh(), 50 + Math.random() * 250);
  };
  const channel = client.channel(`shop:${evening.account.shop}`, { config: { private: true } })
    .on('broadcast', { event: 'changed' }, look)
    .subscribe();
  const timer = setInterval(() => { if (AppState.currentState === 'active') look(); }, LOOK_EVERY);
  const state = AppState.addEventListener('change', (now) => { if (now === 'active') look(); });
  return () => {
    clearTimeout(soon);
    clearInterval(timer);
    state.remove();
    void client.removeChannel(channel);
  };
}

export const signOut = async () => { await supabase?.auth.signOut({ scope: 'local' }); };

const problemOf = (code?: string, status?: number): AuthProblem =>
  code === 'user_already_exists' || code === 'email_exists' ? 'taken'
  : code === 'email_not_confirmed' ? 'confirm'
  : code === 'weak_password' ? 'weak'
  : status === 429 ? 'limit'
  : code === 'invalid_credentials' || code === 'email_address_invalid' || code === 'validation_failed' ? 'wrong'
  : 'offline';

/** `enter` opens the shared shop and tells the role. */
export function accounts(enter: () => Promise<ShopRole>): AuthClient | null {
  if (!supabase) return null;
  const { auth } = supabase;
  return {
    async signIn(email, password) {
      const { error } = await auth.signInWithPassword({ email, password });
      return error ? { problem: problemOf(error.code, error.status) } : { role: await enter() };
    },
    async signUp(name, email, password) {
      const { data, error } = await auth.signUp({ email, password, options: { data: { name } } });
      if (error) return { problem: problemOf(error.code, error.status) };
      if (!data.session) return { problem: 'confirm' };
      return { role: await enter() };
    },
  };
}
