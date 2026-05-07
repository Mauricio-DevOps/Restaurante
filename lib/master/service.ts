import "server-only";

import type {
  ChangeRestaurantAdminPasswordInput,
  CreateRestaurantAdminInput,
  MasterAdminRow,
  UpdateRestaurantAdminInput,
} from "@/lib/master/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildUniqueRestaurantSlug, slugifyRestaurantName } from "@/lib/master/utils";

const LONG_BAN_DURATION = "876000h";

type RestaurantRow = {
  id: string;
  name: string;
  slug: string;
  status: "ACTIVE" | "INACTIVE";
};

type ProfileRow = {
  id: string;
  email: string;
  full_name: string;
  status: "ACTIVE" | "INACTIVE";
  created_at: string;
  restaurant_id: string;
  restaurant: RestaurantRow | RestaurantRow[] | null;
};

function unwrapRestaurant(restaurant: ProfileRow["restaurant"]) {
  if (!restaurant) {
    return null;
  }

  return Array.isArray(restaurant) ? restaurant[0] ?? null : restaurant;
}

function toMasterAdminRow(row: ProfileRow): MasterAdminRow {
  const restaurant = unwrapRestaurant(row.restaurant);

  if (!restaurant) {
    throw new Error("Admin sem restaurante vinculado.");
  }

  return {
    userId: row.id,
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    restaurantSlug: restaurant.slug,
    restaurantStatus: restaurant.status,
    adminName: row.full_name,
    email: row.email,
    adminStatus: row.status,
    createdAt: row.created_at,
  };
}

function isUniqueViolation(error: { code?: string } | null) {
  return error?.code === "23505";
}

function mapAdminApiError(error: { message?: string } | null, fallback: string) {
  const message = error?.message?.toLowerCase() ?? "";

  if (
    message.includes("already been registered") ||
    message.includes("already registered") ||
    message.includes("already exists") ||
    message.includes("email_exists")
  ) {
    return "Já existe um usuário com esse email.";
  }

  return fallback;
}

async function listExistingRestaurantSlugs(baseSlug: string, ignoreRestaurantId?: string) {
  const adminClient = createAdminClient();
  let query = adminClient
    .from("restaurants")
    .select("slug, id")
    .ilike("slug", `${baseSlug}%`);

  if (ignoreRestaurantId) {
    query = query.neq("id", ignoreRestaurantId);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error("Não foi possível gerar um slug único para o restaurante.");
  }

  return (data ?? []).map((row) => row.slug);
}

async function generateRestaurantSlug(restaurantName: string, ignoreRestaurantId?: string) {
  const baseSlug = slugifyRestaurantName(restaurantName);
  const existingSlugs = await listExistingRestaurantSlugs(baseSlug, ignoreRestaurantId);
  return buildUniqueRestaurantSlug(baseSlug, existingSlugs);
}

async function getManagedAdminRow(userId: string) {
  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("profiles")
    .select(
      "id, email, full_name, status, created_at, restaurant_id, restaurant:restaurants(id, name, slug, status)",
    )
    .eq("id", userId)
    .eq("role", "ADMIN_RESTAURANTE")
    .maybeSingle<ProfileRow>();

  if (error) {
    throw new Error("Não foi possível carregar o usuário solicitado.");
  }

  if (!data) {
    throw new Error("Usuário administrador não encontrado.");
  }

  return toMasterAdminRow(data);
}

async function ensureNoOtherActiveRestaurantAdmin(restaurantId: string, currentUserId?: string) {
  const adminClient = createAdminClient();
  let query = adminClient
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("role", "ADMIN_RESTAURANTE")
    .eq("status", "ACTIVE")
    .eq("restaurant_id", restaurantId);

  if (currentUserId) {
    query = query.neq("id", currentUserId);
  }

  const { count, error } = await query;

  if (error) {
    throw new Error("Não foi possível validar os administradores ativos do restaurante.");
  }

  if ((count ?? 0) > 0) {
    throw new Error("Esse restaurante já possui outro administrador ativo.");
  }
}

export async function listRestaurantAdmins() {
  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("profiles")
    .select(
      "id, email, full_name, status, created_at, restaurant_id, restaurant:restaurants(id, name, slug, status)",
    )
    .eq("role", "ADMIN_RESTAURANTE")
    .order("created_at", { ascending: false })
    .returns<ProfileRow[]>();

  if (error) {
    throw new Error("Não foi possível carregar os administradores de restaurante.");
  }

  return (data ?? []).map(toMasterAdminRow);
}

export async function createRestaurantAdmin(input: CreateRestaurantAdminInput) {
  const adminClient = createAdminClient();
  const slug = await generateRestaurantSlug(input.restaurantName);

  const { data: restaurantData, error: restaurantError } = await adminClient
    .from("restaurants")
    .insert({
      name: input.restaurantName,
      slug,
      status: "ACTIVE",
    })
    .select("id, name")
    .single<{ id: string; name: string }>();

  if (restaurantError || !restaurantData) {
    throw new Error("Não foi possível criar o restaurante.");
  }

  let createdUserId: string | null = null;

  try {
    const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
      email: input.email,
      password: input.password,
      email_confirm: true,
      user_metadata: {
        full_name: input.adminName,
      },
      app_metadata: {
        role: "ADMIN_RESTAURANTE",
      },
    });

    if (authError || !authData.user) {
      throw new Error(
        mapAdminApiError(
          authError,
          "Não foi possível criar o usuário administrador.",
        ),
      );
    }

    createdUserId = authData.user.id;

    const { error: profileError } = await adminClient.from("profiles").insert({
      id: authData.user.id,
      email: input.email,
      full_name: input.adminName,
      role: "ADMIN_RESTAURANTE",
      status: "ACTIVE",
      restaurant_id: restaurantData.id,
    });

    if (profileError) {
      if (isUniqueViolation(profileError)) {
        throw new Error("Já existe um usuário com esse email.");
      }

      throw new Error("Não foi possível vincular o administrador ao restaurante.");
    }
  } catch (error) {
    if (createdUserId) {
      await adminClient.auth.admin.deleteUser(createdUserId);
    }

    await adminClient.from("restaurants").delete().eq("id", restaurantData.id);

    throw error;
  }
}

export async function updateRestaurantAdmin(input: UpdateRestaurantAdminInput) {
  const adminClient = createAdminClient();
  const currentRow = await getManagedAdminRow(input.userId);

  if (currentRow.restaurantId !== input.restaurantId) {
    throw new Error("O vínculo entre usuário e restaurante é inválido.");
  }

  const slug =
    currentRow.restaurantName === input.restaurantName
      ? currentRow.restaurantSlug
      : await generateRestaurantSlug(input.restaurantName, input.restaurantId);

  const { error: authError } = await adminClient.auth.admin.updateUserById(input.userId, {
    email: input.email,
    email_confirm: true,
    user_metadata: {
      full_name: input.adminName,
    },
    app_metadata: {
      role: "ADMIN_RESTAURANTE",
    },
  });

  if (authError) {
    throw new Error(
      mapAdminApiError(authError, "Não foi possível atualizar o usuário administrador."),
    );
  }

  const { error: restaurantError } = await adminClient
    .from("restaurants")
    .update({
      name: input.restaurantName,
      slug,
    })
    .eq("id", input.restaurantId);

  if (restaurantError) {
    if (isUniqueViolation(restaurantError)) {
      throw new Error("Já existe outro restaurante com esse identificador.");
    }

    throw new Error("Não foi possível atualizar o restaurante.");
  }

  const { error: profileError } = await adminClient
    .from("profiles")
    .update({
      email: input.email,
      full_name: input.adminName,
    })
    .eq("id", input.userId);

  if (profileError) {
    if (isUniqueViolation(profileError)) {
      throw new Error("Já existe um usuário com esse email.");
    }

    throw new Error("Não foi possível atualizar o perfil do administrador.");
  }
}

export async function changeRestaurantAdminPassword(
  input: ChangeRestaurantAdminPasswordInput,
) {
  const adminClient = createAdminClient();
  await getManagedAdminRow(input.userId);

  const { error } = await adminClient.auth.admin.updateUserById(input.userId, {
    password: input.password,
  });

  if (error) {
    throw new Error("Não foi possível atualizar a senha do administrador.");
  }
}

export async function toggleRestaurantAdminStatus(userId: string) {
  const adminClient = createAdminClient();
  const currentRow = await getManagedAdminRow(userId);
  const activating = currentRow.adminStatus === "INACTIVE";

  if (activating) {
    await ensureNoOtherActiveRestaurantAdmin(currentRow.restaurantId, currentRow.userId);
  }

  const { error: authError } = await adminClient.auth.admin.updateUserById(userId, {
    ban_duration: activating ? "none" : LONG_BAN_DURATION,
  });

  if (authError) {
    throw new Error(
      activating
        ? "Não foi possível reativar o login do administrador."
        : "Não foi possível bloquear o login do administrador.",
    );
  }

  const { error: profileError } = await adminClient
    .from("profiles")
    .update({
      status: activating ? "ACTIVE" : "INACTIVE",
    })
    .eq("id", userId);

  if (profileError) {
    if (isUniqueViolation(profileError)) {
      throw new Error("Esse restaurante já possui outro administrador ativo.");
    }

    throw new Error(
      activating
        ? "Não foi possível reativar o administrador."
        : "Não foi possível inativar o administrador.",
    );
  }

  return activating ? "Administrador reativado com sucesso." : "Administrador inativado com sucesso.";
}

export async function deleteRestaurantAdmin(userId: string) {
  const adminClient = createAdminClient();
  const currentRow = await getManagedAdminRow(userId);

  const { error: authError } = await adminClient.auth.admin.updateUserById(userId, {
    ban_duration: LONG_BAN_DURATION,
  });

  if (authError) {
    throw new Error("Não foi possível bloquear o login antes da exclusão.");
  }

  const { error: profileError } = await adminClient
    .from("profiles")
    .update({
      status: "INACTIVE",
    })
    .eq("id", userId);

  if (profileError) {
    throw new Error("Não foi possível inativar o perfil antes da exclusão.");
  }

  const { error: restaurantError } = await adminClient
    .from("restaurants")
    .update({
      status: "INACTIVE",
    })
    .eq("id", currentRow.restaurantId);

  if (restaurantError) {
    throw new Error("Não foi possível inativar o restaurante antes da exclusão.");
  }

  const { error: deleteError } = await adminClient.auth.admin.deleteUser(userId);

  if (deleteError) {
    throw new Error(
      "O restaurante foi inativado e o login bloqueado, mas a exclusão definitiva do usuário falhou.",
    );
  }
}
