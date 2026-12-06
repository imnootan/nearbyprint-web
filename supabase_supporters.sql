-- NearbyPrint Supporters / Donors Wall Schema
-- Run this in Supabase SQL Editor

create table if not exists public.supporters (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  shop_or_city text,
  created_at timestamptz default now() not null
);

-- Enable Row Level Security
alter table public.supporters enable row level security;

-- Allow anyone (public website & desktop app) to read supporters
drop policy if exists "Public read supporters" on public.supporters;
create policy "Public read supporters"
  on public.supporters
  for select
  using (true);

-- Allow only Super Admin (menootankumar@gmail.com) to insert supporters
drop policy if exists "Admin insert supporters" on public.supporters;
create policy "Admin insert supporters"
  on public.supporters
  for insert
  to authenticated
  with check (lower(auth.jwt() ->> 'email') = 'menootankumar@gmail.com');

-- Allow only Super Admin (menootankumar@gmail.com) to delete supporters
drop policy if exists "Admin delete supporters" on public.supporters;
create policy "Admin delete supporters"
  on public.supporters
  for delete
  to authenticated
  using (lower(auth.jwt() ->> 'email') = 'menootankumar@gmail.com');
