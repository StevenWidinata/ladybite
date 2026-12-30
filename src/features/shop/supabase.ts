import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { OnlineError } from './online.ts';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
/** Made to be public. What it may read is limited in the database. */
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Null until a Supabase project is connected. The demo works without it. */
export const supabase = url && key ? createClient(url, key, {
  auth: {
    ...(Platform.OS !== 'web' && { storage: AsyncStorage }),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
}) : null;

if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void supabase.auth.startAutoRefresh();
    else void supabase.auth.stopAutoRefresh();
  });
}

/** Asks the shared shop. The session goes along by itself. */
export async function askShop<T>(body: object, signal: AbortSignal = AbortSignal.timeout(20_000)): Promise<T> {
  if (!supabase) throw new OnlineError('server');
  const { data, error } = await supabase.functions.invoke('shop', { body, signal });
  if (!error) return data as T;
  if (error instanceof FunctionsFetchError) throw new OnlineError('offline');
  const status = error instanceof FunctionsHttpError ? (error.context as Response).status : 0;
  throw new OnlineError(status === 401 ? 'signed-out' : status === 403 ? 'forbidden' : status === 429 ? 'limit' : 'server');
}
