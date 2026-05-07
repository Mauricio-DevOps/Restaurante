do $$
begin
  create type public.restaurant_tab_status as enum ('ABERTA', 'FECHADA');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.operational_event_status as enum ('PENDENTE', 'EM_ATENDIMENTO', 'RESOLVIDO');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.service_request_type as enum ('CHAMAR_GARCOM', 'PEDIR_CONTA');
exception
  when duplicate_object then null;
end
$$;

create unique index if not exists restaurant_tables_id_restaurant_id_idx
on public.restaurant_tables (id, restaurant_id);

create table if not exists public.restaurant_tabs (
  id uuid primary key default extensions.gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  table_id uuid not null,
  status public.restaurant_tab_status not null default 'ABERTA',
  total_cents integer not null default 0 check (total_cents >= 0),
  opened_at timestamptz not null default timezone('utc', now()),
  closed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint restaurant_tabs_table_restaurant_fk
    foreign key (table_id, restaurant_id)
    references public.restaurant_tables (id, restaurant_id)
    on delete restrict
);

create unique index if not exists restaurant_tabs_one_open_per_table_idx
on public.restaurant_tabs (restaurant_id, table_id)
where status = 'ABERTA';

create index if not exists restaurant_tabs_restaurant_opened_idx
on public.restaurant_tabs (restaurant_id, opened_at desc);

create table if not exists public.orders (
  id uuid primary key default extensions.gen_random_uuid(),
  tab_id uuid not null references public.restaurant_tabs (id) on delete cascade,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  table_id uuid not null,
  assigned_waiter_id uuid references public.restaurant_waiters (id) on delete set null,
  handled_by_waiter_id uuid references public.restaurant_waiters (id) on delete set null,
  status public.operational_event_status not null default 'PENDENTE',
  total_cents integer not null default 0 check (total_cents >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  acknowledged_at timestamptz,
  resolved_at timestamptz,
  updated_at timestamptz not null default timezone('utc', now()),
  constraint orders_table_restaurant_fk
    foreign key (table_id, restaurant_id)
    references public.restaurant_tables (id, restaurant_id)
    on delete restrict
);

create index if not exists orders_restaurant_created_idx
on public.orders (restaurant_id, created_at desc);

create index if not exists orders_tab_id_idx
on public.orders (tab_id);

create index if not exists orders_status_created_idx
on public.orders (status, created_at desc);

create table if not exists public.order_items (
  id uuid primary key default extensions.gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  menu_item_id uuid references public.menu_items (id) on delete set null,
  quantity integer not null check (quantity > 0),
  item_name_snapshot text not null,
  item_price_cents_snapshot integer not null check (item_price_cents_snapshot >= 0),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists order_items_order_id_idx
on public.order_items (order_id);

create table if not exists public.service_requests (
  id uuid primary key default extensions.gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  table_id uuid not null,
  assigned_waiter_id uuid references public.restaurant_waiters (id) on delete set null,
  handled_by_waiter_id uuid references public.restaurant_waiters (id) on delete set null,
  type public.service_request_type not null,
  status public.operational_event_status not null default 'PENDENTE',
  created_at timestamptz not null default timezone('utc', now()),
  acknowledged_at timestamptz,
  resolved_at timestamptz,
  updated_at timestamptz not null default timezone('utc', now()),
  constraint service_requests_table_restaurant_fk
    foreign key (table_id, restaurant_id)
    references public.restaurant_tables (id, restaurant_id)
    on delete restrict
);

create index if not exists service_requests_restaurant_created_idx
on public.service_requests (restaurant_id, created_at desc);

create index if not exists service_requests_status_created_idx
on public.service_requests (status, created_at desc);

drop trigger if exists set_restaurant_tabs_updated_at on public.restaurant_tabs;
create trigger set_restaurant_tabs_updated_at
before update on public.restaurant_tabs
for each row
execute procedure public.set_current_timestamp_updated_at();

drop trigger if exists set_orders_updated_at on public.orders;
create trigger set_orders_updated_at
before update on public.orders
for each row
execute procedure public.set_current_timestamp_updated_at();

drop trigger if exists set_service_requests_updated_at on public.service_requests;
create trigger set_service_requests_updated_at
before update on public.service_requests
for each row
execute procedure public.set_current_timestamp_updated_at();

alter table public.restaurant_tabs enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.service_requests enable row level security;

drop policy if exists "read restaurant tabs by profile" on public.restaurant_tabs;
create policy "read restaurant tabs by profile"
on public.restaurant_tabs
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
        or profile.restaurant_id = restaurant_tabs.restaurant_id
      )
  )
);

drop policy if exists "read orders by profile" on public.orders;
create policy "read orders by profile"
on public.orders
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
        or profile.restaurant_id = orders.restaurant_id
      )
  )
);

drop policy if exists "read order items by profile" on public.order_items;
create policy "read order items by profile"
on public.order_items
for select
to authenticated
using (
  exists (
    select 1
    from public.orders "order"
    join public.profiles profile
      on profile.status = 'ACTIVE'
     and profile.id = auth.uid()
    where "order".id = order_items.order_id
      and (
        profile.role = 'MASTER'
        or profile.restaurant_id = "order".restaurant_id
      )
  )
);

drop policy if exists "read service requests by profile" on public.service_requests;
create policy "read service requests by profile"
on public.service_requests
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
        or profile.restaurant_id = service_requests.restaurant_id
      )
  )
);

grant select on public.restaurant_tabs to authenticated;
grant select on public.orders to authenticated;
grant select on public.order_items to authenticated;
grant select on public.service_requests to authenticated;
