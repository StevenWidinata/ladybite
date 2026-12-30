export type AuthProblem = 'wrong' | 'taken' | 'offline';
/** What the server must offer. It decides the role, never the person who signs up. */
export type AuthClient = {
  signIn(email: string, password: string): Promise<{ role: 'pemilik' | 'staf' | 'pembeli' } | { problem: AuthProblem }>;
  /** Always makes a buyer. */
  signUp(name: string, email: string, password: string): Promise<{ role: 'pembeli' } | { problem: AuthProblem }>;
};

/** Empty until Supabase is connected. Nothing typed in the forms is sent or saved before that. */
export const authClient = null as AuthClient | null;

export type AccountFields = { name?: string; email: string; password: string };
export type AccountErrors = Partial<Record<keyof AccountFields, string>>;

export const PASSWORD_MIN = 8;

export function accountErrors({ name, email, password }: AccountFields): AccountErrors {
  const errors: AccountErrors = {};
  if (name !== undefined && !name.trim()) errors.name = 'Tulis namamu dulu';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = 'Emailnya belum lengkap, contoh: nama@toko.com';
  if (!password) errors.password = 'Isi kata sandinya';
  // Only for new accounts. An old password that is too short is for the server to judge.
  else if (name !== undefined && password.length < PASSWORD_MIN) errors.password = `Minimal ${PASSWORD_MIN} karakter`;
  return errors;
}
