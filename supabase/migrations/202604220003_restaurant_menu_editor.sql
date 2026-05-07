alter table public.restaurants
add column if not exists cover_image_path text;

create table if not exists public.menu_categories (
  id uuid primary key default extensions.gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  name text not null,
  status public.entity_status not null default 'ACTIVE',
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create unique index if not exists menu_categories_id_restaurant_id_idx
on public.menu_categories (id, restaurant_id);

create table if not exists public.menu_items (
  id uuid primary key default extensions.gen_random_uuid(),
  restaurant_id uuid not null,
  category_id uuid not null,
  name text not null,
  description text not null,
  price_cents integer not null default 0 check (price_cents >= 0),
  image_url text,
  image_path text,
  status public.entity_status not null default 'ACTIVE',
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint menu_items_category_restaurant_fk
    foreign key (category_id, restaurant_id)
    references public.menu_categories (id, restaurant_id)
    on delete restrict,
  constraint menu_items_restaurant_fk
    foreign key (restaurant_id)
    references public.restaurants (id)
    on delete cascade
);

create index if not exists menu_categories_restaurant_id_idx
on public.menu_categories (restaurant_id);

create index if not exists menu_categories_restaurant_sort_idx
on public.menu_categories (restaurant_id, sort_order);

create index if not exists menu_items_restaurant_id_idx
on public.menu_items (restaurant_id);

create index if not exists menu_items_category_id_idx
on public.menu_items (category_id);

create index if not exists menu_items_category_sort_idx
on public.menu_items (category_id, sort_order);

drop trigger if exists set_menu_categories_updated_at on public.menu_categories;
create trigger set_menu_categories_updated_at
before update on public.menu_categories
for each row
execute procedure public.set_current_timestamp_updated_at();

drop trigger if exists set_menu_items_updated_at on public.menu_items;
create trigger set_menu_items_updated_at
before update on public.menu_items
for each row
execute procedure public.set_current_timestamp_updated_at();

alter table public.menu_categories enable row level security;
alter table public.menu_items enable row level security;

drop policy if exists "public can read active menu categories" on public.menu_categories;
create policy "public can read active menu categories"
on public.menu_categories
for select
to anon, authenticated
using (
  status = 'ACTIVE'
  and exists (
    select 1
    from public.restaurants restaurant
    where restaurant.id = menu_categories.restaurant_id
      and restaurant.status = 'ACTIVE'
  )
);

drop policy if exists "authenticated users can read own menu categories or master all" on public.menu_categories;
create policy "authenticated users can read own menu categories or master all"
on public.menu_categories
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
        or profile.restaurant_id = menu_categories.restaurant_id
      )
  )
);

drop policy if exists "public can read active menu items" on public.menu_items;
create policy "public can read active menu items"
on public.menu_items
for select
to anon, authenticated
using (
  status = 'ACTIVE'
  and exists (
    select 1
    from public.restaurants restaurant
    where restaurant.id = menu_items.restaurant_id
      and restaurant.status = 'ACTIVE'
  )
  and exists (
    select 1
    from public.menu_categories category
    where category.id = menu_items.category_id
      and category.restaurant_id = menu_items.restaurant_id
      and category.status = 'ACTIVE'
  )
);

drop policy if exists "authenticated users can read own menu items or master all" on public.menu_items;
create policy "authenticated users can read own menu items or master all"
on public.menu_items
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
        or profile.restaurant_id = menu_items.restaurant_id
      )
  )
);

grant select on public.menu_categories to anon, authenticated;
grant select on public.menu_items to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'restaurant-assets',
  'restaurant-assets',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public can read restaurant assets" on storage.objects;
create policy "public can read restaurant assets"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'restaurant-assets');

