insert into public.restaurants (
  id,
  name,
  slug,
  status,
  cover_image_url,
  primary_color,
  secondary_color
)
values (
  '11111111-1111-1111-1111-111111111111',
  'Bistrô da Praça',
  'bistro-da-praca',
  'ACTIVE',
  null,
  '#B14623',
  '#F2D0B8'
);

insert into auth.users (
  id,
  instance_id,
  role,
  aud,
  email,
  raw_app_meta_data,
  raw_user_meta_data,
  is_super_admin,
  encrypted_password,
  created_at,
  updated_at,
  last_sign_in_at,
  email_confirmed_at,
  confirmation_sent_at,
  confirmation_token,
  recovery_token,
  email_change_token_new,
  email_change
)
values
  (
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'master@restaurantes.local',
    '{"provider":"email","providers":["email"],"role":"MASTER"}',
    '{"full_name":"Master Operacional"}',
    false,
    extensions.crypt('DevPass@123', extensions.gen_salt('bf')),
    now(),
    now(),
    now(),
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'admin@restaurantes.local',
    '{"provider":"email","providers":["email"],"role":"ADMIN_RESTAURANTE"}',
    '{"full_name":"Admin do Restaurante"}',
    false,
    extensions.crypt('DevPass@123', extensions.gen_salt('bf')),
    now(),
    now(),
    now(),
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000003',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'garcom@restaurantes.local',
    '{"provider":"email","providers":["email"],"role":"GARCOM"}',
    '{"full_name":"Garçom Operacional"}',
    false,
    extensions.crypt('DevPass@123', extensions.gen_salt('bf')),
    now(),
    now(),
    now(),
    now(),
    now(),
    '',
    '',
    '',
    ''
  );

insert into auth.identities (
  id,
  provider_id,
  provider,
  user_id,
  identity_data,
  last_sign_in_at,
  created_at,
  updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000001',
    'email',
    '00000000-0000-0000-0000-000000000001',
    json_build_object(
      'sub',
      '00000000-0000-0000-0000-000000000001',
      'email',
      'master@restaurantes.local'
    ),
    now(),
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000002',
    '00000000-0000-0000-0000-000000000002',
    'email',
    '00000000-0000-0000-0000-000000000002',
    json_build_object(
      'sub',
      '00000000-0000-0000-0000-000000000002',
      'email',
      'admin@restaurantes.local'
    ),
    now(),
    now(),
    now()
  ),
  (
    '00000000-0000-0000-0000-000000000003',
    '00000000-0000-0000-0000-000000000003',
    'email',
    '00000000-0000-0000-0000-000000000003',
    json_build_object(
      'sub',
      '00000000-0000-0000-0000-000000000003',
      'email',
      'garcom@restaurantes.local'
    ),
    now(),
    now(),
    now()
  );

insert into public.profiles (
  id,
  email,
  full_name,
  role,
  status,
  restaurant_id
)
values
  (
    '00000000-0000-0000-0000-000000000001',
    'master@restaurantes.local',
    'Master Operacional',
    'MASTER',
    'ACTIVE',
    null
  ),
  (
    '00000000-0000-0000-0000-000000000002',
    'admin@restaurantes.local',
    'Admin do Restaurante',
    'ADMIN_RESTAURANTE',
    'ACTIVE',
    '11111111-1111-1111-1111-111111111111'
  ),
  (
    '00000000-0000-0000-0000-000000000003',
    'garcom@restaurantes.local',
    'Garçom Operacional',
    'GARCOM',
    'ACTIVE',
    '11111111-1111-1111-1111-111111111111'
  );

insert into public.restaurant_waiter_logins (
  restaurant_id,
  user_id,
  email,
  status
)
values (
  '11111111-1111-1111-1111-111111111111',
  '00000000-0000-0000-0000-000000000003',
  'garcom@restaurantes.local',
  'ACTIVE'
)
on conflict (restaurant_id) do update
set
  user_id = excluded.user_id,
  email = excluded.email,
  status = excluded.status;
