create table if not exists public.restaurant_waiters (
  id uuid primary key default extensions.gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint restaurant_waiters_name_check check (char_length(trim(name)) > 0),
  constraint restaurant_waiters_restaurant_name_key unique (restaurant_id, name)
);

create table if not exists public.restaurant_tables (
  id uuid primary key default extensions.gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  table_number text not null,
  assigned_waiter_id uuid references public.restaurant_waiters (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint restaurant_tables_number_check check (char_length(trim(table_number)) > 0),
  constraint restaurant_tables_restaurant_number_key unique (restaurant_id, table_number)
);

create table if not exists public.restaurant_waiter_logins (
  restaurant_id uuid primary key references public.restaurants (id) on delete cascade,
  user_id uuid not null unique references auth.users (id) on delete cascade,
  email text not null,
  status public.entity_status not null default 'ACTIVE',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists restaurant_waiters_restaurant_id_idx
on public.restaurant_waiters (restaurant_id);

create index if not exists restaurant_tables_restaurant_id_idx
on public.restaurant_tables (restaurant_id);

create index if not exists restaurant_tables_assigned_waiter_id_idx
on public.restaurant_tables (assigned_waiter_id);

drop trigger if exists set_restaurant_waiters_updated_at on public.restaurant_waiters;
create trigger set_restaurant_waiters_updated_at
before update on public.restaurant_waiters
for each row
execute procedure public.set_current_timestamp_updated_at();

drop trigger if exists set_restaurant_tables_updated_at on public.restaurant_tables;
create trigger set_restaurant_tables_updated_at
before update on public.restaurant_tables
for each row
execute procedure public.set_current_timestamp_updated_at();

drop trigger if exists set_restaurant_waiter_logins_updated_at on public.restaurant_waiter_logins;
create trigger set_restaurant_waiter_logins_updated_at
before update on public.restaurant_waiter_logins
for each row
execute procedure public.set_current_timestamp_updated_at();

alter table public.restaurant_waiters enable row level security;
alter table public.restaurant_tables enable row level security;
alter table public.restaurant_waiter_logins enable row level security;

drop policy if exists "read restaurant waiters by profile" on public.restaurant_waiters;
create policy "read restaurant waiters by profile"
on public.restaurant_waiters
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
        or profile.restaurant_id = restaurant_waiters.restaurant_id
      )
  )
);

drop policy if exists "read restaurant tables by profile" on public.restaurant_tables;
create policy "read restaurant tables by profile"
on public.restaurant_tables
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
        or profile.restaurant_id = restaurant_tables.restaurant_id
      )
  )
);

drop policy if exists "read waiter login by profile" on public.restaurant_waiter_logins;
create policy "read waiter login by profile"
on public.restaurant_waiter_logins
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
        or profile.restaurant_id = restaurant_waiter_logins.restaurant_id
      )
  )
);

grant select on public.restaurant_waiters to authenticated;
grant select on public.restaurant_tables to authenticated;
grant select on public.restaurant_waiter_logins to authenticated;

insert into public.restaurant_waiter_logins (restaurant_id, user_id, email, status)
select distinct on (profile.restaurant_id)
  profile.restaurant_id,
  profile.id,
  profile.email,
  profile.status
from public.profiles profile
where profile.role = 'GARCOM'
  and profile.restaurant_id is not null
order by profile.restaurant_id, profile.created_at
on conflict (restaurant_id) do update
set
  user_id = excluded.user_id,
  email = excluded.email,
  status = excluded.status;
