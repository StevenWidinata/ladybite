-- One shop, its people, its running evening and its payments.
-- Phones never write here. They ask the `shop` function, which checks the role and the shop rules.

create table public.shops (
  id uuid primary key,
  name text not null check (char_length(name) between 1 and 60)
);

-- Owners and staff. Anyone else who signs in is a buyer.
create table public.members (
  user_id uuid not null references auth.users (id) on delete cascade,
  shop_id uuid not null references public.shops (id) on delete cascade,
  role text not null check (role in ('pemilik', 'staf')),
  primary key (user_id, shop_id)
);
create index members_shop_id_idx on public.members (shop_id);

-- The evening as the app saves it. `version` goes up with every change, so two phones cannot overwrite each other.
create table public.evenings (
  shop_id uuid primary key references public.shops (id) on delete cascade,
  version bigint not null default 0,
  state jsonb
);

create table public.payments (
  id text primary key,
  shop_id uuid not null references public.shops (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  order_id bigint not null,
  amount integer not null check (amount > 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'late')),
  redirect_url text not null,
  created_at timestamptz not null default now()
);
create index payments_order_idx on public.payments (shop_id, order_id);
create index payments_user_id_idx on public.payments (user_id);

-- Counts requests, so nobody can use up the free AI quota.
create table public.usage (
  key text primary key,
  since timestamptz not null default now(),
  used integer not null default 1
);
create index usage_since_idx on public.usage (since);

alter table public.shops enable row level security;
alter table public.members enable row level security;
alter table public.evenings enable row level security;
alter table public.payments enable row level security;
alter table public.usage enable row level security;

revoke all on public.shops, public.members, public.evenings, public.payments, public.usage from public, anon, authenticated;
grant select on public.shops, public.members, public.payments to authenticated;
grant select, insert, update, delete on public.shops, public.members, public.evenings, public.payments, public.usage to service_role;

create policy "signed in people see shops" on public.shops
  for select to authenticated using (true);
create policy "people see their own role" on public.members
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "buyers see their own payments" on public.payments
  for select to authenticated using ((select auth.uid()) = user_id);

-- True when this request still fits in the limit. One statement, so parallel requests cannot slip through.
create function public.take_ticket(p_key text, p_max integer, p_seconds integer) returns boolean
language sql security invoker set search_path = ''
as $$
  -- Clears a few old counters each time. No limit lasts longer than a day.
  delete from public.usage where key in (
    select key from public.usage where since < now() - interval '2 days' limit 20 for update skip locked
  );
  insert into public.usage as u (key) values (p_key)
  on conflict (key) do update set
    since = case when u.since < now() - make_interval(secs => p_seconds) then now() else u.since end,
    used = case when u.since < now() - make_interval(secs => p_seconds) then 1 else least(u.used, p_max) + 1 end
  returning used <= p_max;
$$;
revoke execute on function public.take_ticket(text, integer, integer) from public, anon, authenticated;
grant execute on function public.take_ticket(text, integer, integer) to service_role;

-- Tells every open phone that something changed. They ask for their own view, so nothing private is in here.
create function public.evening_changed() returns trigger
language plpgsql security invoker set search_path = ''
as $$
begin
  perform realtime.send(jsonb_build_object('version', new.version), 'changed', 'shop:' || new.shop_id::text, true);
  return null;
end;
$$;
revoke execute on function public.evening_changed() from public, anon, authenticated;

create trigger evening_changed after update of version on public.evenings
  for each row execute function public.evening_changed();

create policy "signed in people hear about changes" on realtime.messages
  for select to authenticated
  using (
    realtime.messages.extension = 'broadcast'
    and exists (select 1 from public.shops where 'shop:' || id::text = (select realtime.topic()))
  );

insert into public.shops (id, name) values ('5b0f7c1e-2d43-4c8a-9a51-6f1f3c0a7e10', 'Toko Roti Kenanga');
insert into public.evenings (shop_id) values ('5b0f7c1e-2d43-4c8a-9a51-6f1f3c0a7e10');
