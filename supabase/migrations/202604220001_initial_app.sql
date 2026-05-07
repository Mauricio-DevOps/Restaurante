create extension if not exists pgcrypto with schema extensions;

do $$
begin
  create type public.app_role as enum ('MASTER', 'ADMIN_RESTAURANTE', 'GARCOM');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.entity_status as enum ('ACTIVE', 'INACTIVE');
exception
  when duplicate_object then null;
end
$$;

create or replace function public.set_current_timestamp_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.restaurants (
  id uuid primary key default extensions.gen_random_uuid(),
  name text not null,
  slug text not null unique,
  status public.entity_status not null default 'ACTIVE',
  cover_image_url text,
  primary_color text not null default '#B14623',
  secondary_color text not null default '#F2D0B8',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role public.app_role not null,
  status public.entity_status not null default 'ACTIVE',
  restaurant_id uuid references public.restaurants (id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint profiles_role_restaurant_check check (
    (role = 'MASTER' and restaurant_id is null)
    or
    (role in ('ADMIN_RESTAURANTE', 'GARCOM') and restaurant_id is not null)
  )
);

create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists profiles_restaurant_id_idx on public.profiles (restaurant_id);
create index if not exists restaurants_status_idx on public.restaurants (status);

drop trigger if exists set_restaurants_updated_at on public.restaurants;
create trigger set_restaurants_updated_at
before update on public.restaurants
for each row
execute procedure public.set_current_timestamp_updated_at();

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
before update on public.profiles
for each row
execute procedure public.set_current_timestamp_updated_at();

alter table public.restaurants enable row level security;
alter table public.profiles enable row level security;

drop policy if exists "public can read active restaurants" on public.restaurants;
create policy "public can read active restaurants"
on public.restaurants
for select
to anon, authenticated
using (status = 'ACTIVE');

drop policy if exists "authenticated users can read own restaurant or master all" on public.restaurants;
create policy "authenticated users can read own restaurant or master all"
on public.restaurants
for select
to authenticated
using (
  exists (
    select 1
    from public.profiles profile
    where profile.id = auth.uid()
      and profile.status = 'ACTIVE'
      and (
        profile.role = 'MASTER'
        or profile.restaurant_id = restaurants.id
      )
  )
);

drop policy if exists "users can read own profile" on public.profiles;
create policy "users can read own profile"
on public.profiles
for select
to authenticated
using (id = auth.uid());

grant usage on schema public to anon, authenticated;
grant select on public.restaurants to anon, authenticated;
grant select on public.profiles to authenticated;

