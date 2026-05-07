import { createClient } from "@supabase/supabase-js";

const DEFAULT_RESTAURANT_ID = "11111111-1111-1111-1111-111111111111";
const DEFAULT_DEV_PASSWORD = process.env.SEED_DEFAULT_PASSWORD ?? "DevPass@123";

const seedUsers = [
  {
    id: "00000000-0000-0000-0000-000000000001",
    email: "master@restaurantes.local",
    password: process.env.SEED_MASTER_PASSWORD ?? DEFAULT_DEV_PASSWORD,
    fullName: "Master Operacional",
    role: "MASTER",
    restaurantId: null,
  },
  {
    id: "00000000-0000-0000-0000-000000000002",
    email: "admin@restaurantes.local",
    password: process.env.SEED_ADMIN_PASSWORD ?? DEFAULT_DEV_PASSWORD,
    fullName: "Admin do Restaurante",
    role: "ADMIN_RESTAURANTE",
    restaurantId: DEFAULT_RESTAURANT_ID,
  },
  {
    id: "00000000-0000-0000-0000-000000000003",
    email: "garcom@restaurantes.local",
    password: process.env.SEED_GARCOM_PASSWORD ?? DEFAULT_DEV_PASSWORD,
    fullName: "Garçom Operacional",
    role: "GARCOM",
    restaurantId: DEFAULT_RESTAURANT_ID,
  },
];

function requireEnv(name) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

async function ensureUser(adminClient, userConfig) {
  const { data: listData, error: listError } = await adminClient.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  });

  if (listError) {
    throw listError;
  }

  const existingUser = listData.users.find((user) => user.email === userConfig.email);

  if (existingUser) {
    const { data, error } = await adminClient.auth.admin.updateUserById(existingUser.id, {
      email: userConfig.email,
      password: userConfig.password,
      user_metadata: {
        full_name: userConfig.fullName,
      },
      app_metadata: {
        role: userConfig.role,
      },
      email_confirm: true,
    });

    if (error) {
      throw error;
    }

    return data.user;
  }

  const { data, error } = await adminClient.auth.admin.createUser({
    id: userConfig.id,
    email: userConfig.email,
    password: userConfig.password,
    email_confirm: true,
    user_metadata: {
      full_name: userConfig.fullName,
    },
    app_metadata: {
      role: userConfig.role,
    },
  });

  if (error) {
    throw error;
  }

  return data.user;
}

async function main() {
  const url = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
  const serviceRoleKey = requireEnv("SUPABASE_SERVICE_ROLE_KEY");

  const adminClient = createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { error: restaurantError } = await adminClient.from("restaurants").upsert(
    {
      id: DEFAULT_RESTAURANT_ID,
      name: process.env.SEED_RESTAURANT_NAME ?? "Bistrô da Praça",
      slug: "bistro-da-praca",
      status: "ACTIVE",
      cover_image_url: null,
      primary_color: "#B14623",
      secondary_color: "#F2D0B8",
    },
    { onConflict: "id" },
  );

  if (restaurantError) {
    throw restaurantError;
  }

  for (const seedUser of seedUsers) {
    const user = await ensureUser(adminClient, seedUser);

    const { error: profileError } = await adminClient.from("profiles").upsert(
      {
        id: user.id,
        email: seedUser.email,
        full_name: seedUser.fullName,
        role: seedUser.role,
        status: "ACTIVE",
        restaurant_id: seedUser.restaurantId,
      },
      { onConflict: "id" },
    );

    if (profileError) {
      throw profileError;
    }
  }

  console.log("Remote bootstrap completed.");
  console.log(`Restaurant: ${process.env.SEED_RESTAURANT_NAME ?? "Bistrô da Praça"}`);
  console.log("");

  seedUsers.forEach((user) => {
    console.log(`${user.role}: ${user.email} / ${user.password}`);
  });
}

main().catch((error) => {
  console.error("Bootstrap failed.");
  console.error(error);
  process.exit(1);
});

