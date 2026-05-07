create unique index if not exists profiles_unique_active_restaurant_admin_idx
on public.profiles (restaurant_id)
where role = 'ADMIN_RESTAURANTE' and status = 'ACTIVE';

