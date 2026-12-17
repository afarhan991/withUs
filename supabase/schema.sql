-- Run this in Supabase SQL Editor.
create table if not exists public.site_content (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.site_content enable row level security;

drop policy if exists "Public can read site content" on public.site_content;
create policy "Public can read site content"
  on public.site_content for select
  to anon
  using (true);

insert into public.site_content (key, value)
values ('letters', '[
  ["When you miss me", "I hope the little things in your day remind you that someone is thinking of you."],
  ["When the world feels heavy", "You do not have to figure everything out today. Rest a little. I am rooting for you."],
  ["When you cannot sleep", "Imagine us sitting by this window, listening to the rain. No rush, nowhere else to be."],
  ["When you need a smile", "Somehow, even an ordinary day feels a little less ordinary with you in it."],
  ["When you are mad at me", "I would rather understand you than win an argument. We can talk when you are ready."]
]')
on conflict (key) do nothing;

-- Username aliases let the frontend accept username login while Supabase Auth
-- continues to securely validate the underlying email/password credentials.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (username = lower(username)),
  email text not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Public can resolve usernames" on public.profiles;
create policy "Public can resolve usernames"
  on public.profiles for select
  to anon, authenticated
  using (true);

create or replace function public.create_profile_for_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.raw_user_meta_data->>'username' is not null then
    insert into public.profiles (id, username, email)
    values (new.id, lower(new.raw_user_meta_data->>'username'), new.email)
    on conflict (id) do update set username = excluded.username, email = excluded.email;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert or update of email, raw_user_meta_data on auth.users
  for each row execute procedure public.create_profile_for_user();

create table if not exists public.pets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null default 'Toha',
  born_at timestamptz not null default now(),
  last_updated timestamptz not null default now(),
  hunger integer not null default 100 check (hunger between 0 and 100),
  thirst integer not null default 100 check (thirst between 0 and 100)
);

alter table public.pets enable row level security;

drop policy if exists "Users can read their pet" on public.pets;
create policy "Users can read their pet" on public.pets for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users can create their pet" on public.pets;
create policy "Users can create their pet" on public.pets for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users can update their pet" on public.pets;
create policy "Users can update their pet" on public.pets for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
