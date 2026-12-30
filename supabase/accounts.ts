/**
 * Makes the shop's demo accounts: an owner, a staff member and a buyer.
 * Safe to run again: it sets the passwords and roles anew.
 *
 *   npm run accounts
 *
 * Needs SUPABASE_URL, SUPABASE_SECRET_KEY and DEMO_PASSWORD (at least 12 characters) in `supabase/.env`.
 */
import { createClient } from '@supabase/supabase-js';

const SHOP = '5b0f7c1e-2d43-4c8a-9a51-6f1f3c0a7e10';
const { SUPABASE_URL, SUPABASE_SECRET_KEY, DEMO_PASSWORD = '' } = process.env;
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY || DEMO_PASSWORD.length < 12) {
  console.error('Isi SUPABASE_URL, SUPABASE_SECRET_KEY dan DEMO_PASSWORD (minimal 12 karakter) di supabase/.env');
  process.exit(1);
}
const db = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });

const people = [
  { email: 'pemilik@ladybite.example', name: 'Bu Kenanga', role: 'pemilik' },
  { email: 'staf@ladybite.example', name: 'Mas Raka', role: 'staf' },
  { email: 'pembeli@ladybite.example', name: 'Ayu', role: null },
];

const { data: known, error } = await db.auth.admin.listUsers({ perPage: 1000 });
if (error) throw error;
for (const { email, name, role } of people) {
  const fields = { password: DEMO_PASSWORD, email_confirm: true, user_metadata: { name } };
  const old = known.users.find((u) => u.email === email);
  const { data, error: failed } = old ? await db.auth.admin.updateUserById(old.id, fields) : await db.auth.admin.createUser({ email, ...fields });
  if (failed) throw failed;
  const members = db.from('members');
  const { error: refused } = role
    ? await members.upsert({ user_id: data.user.id, shop_id: SHOP, role })
    : await members.delete().eq('user_id', data.user.id).eq('shop_id', SHOP);
  if (refused) throw refused;
  console.log(`${email} siap sebagai ${role ?? 'pembeli'}`);
}
