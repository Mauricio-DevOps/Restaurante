import { redirect } from "next/navigation";
import { cache } from "react";

import type { AuthenticatedProfile, AppRole, EntityStatus, RestaurantSummary } from "@/lib/auth/types";
import { isEntityStatus } from "@/lib/auth/types";
import { createClient } from "@/lib/supabase/server";
import { getDashboardPathForRole } from "@/lib/auth/routing";

type RestaurantRow = {
  id: string;
  name: string;
  slug: string;
  status: EntityStatus;
};

type ProfileRow = {
  id: string;
  email: string;
  full_name: string;
  role: AppRole;
  status: EntityStatus;
  restaurant_id: string | null;
  restaurant: RestaurantRow | RestaurantRow[] | null;
};

function normalizeRestaurant(input: ProfileRow["restaurant"]): RestaurantSummary | null {
  if (!input) {
    return null;
  }

  const row = Array.isArray(input) ? input[0] : input;

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    status: row.status,
  };
}

function mapProfile(row: ProfileRow | null): AuthenticatedProfile | null {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    status: row.status,
    restaurantId: row.restaurant_id,
    restaurant: normalizeRestaurant(row.restaurant),
  };
}

function isOperationalProfile(profile: AuthenticatedProfile | null): profile is AuthenticatedProfile {
  if (!profile || profile.status !== "ACTIVE") {
    return false;
  }

  if (profile.role === "MASTER") {
    return profile.restaurantId === null;
  }

  return Boolean(
    profile.restaurantId &&
      profile.restaurant &&
      profile.restaurant.status === "ACTIVE",
  );
}

const loadSessionProfile = cache(async () => {
  const supabase = await createClient();
  const claimsResult = await supabase.auth.getClaims();
  const claims = claimsResult.data?.claims ?? null;
  const claimsError = claimsResult.error;

  if (claimsError || !claims?.sub) {
    return { supabase, profile: null };
  }

  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, email, full_name, role, status, restaurant_id, restaurant:restaurants(id, name, slug, status)",
    )
    .eq("id", claims.sub)
    .maybeSingle<ProfileRow>();

  if (error) {
    console.error("Failed to load authenticated profile", error);
    return { supabase, profile: null };
  }

  return {
    supabase,
    profile: mapProfile(data),
  };
});

export async function getOptionalProfile() {
  const { profile } = await loadSessionProfile();
  return isOperationalProfile(profile) ? profile : null;
}

export async function requireAuthenticatedProfile() {
  const { supabase, profile } = await loadSessionProfile();

  if (!isOperationalProfile(profile)) {
    await supabase.auth.signOut();
    redirect("/login");
  }

  return profile;
}

export async function requireRole(role: AppRole) {
  const profile = await requireAuthenticatedProfile();

  if (profile.role !== role) {
    redirect(getDashboardPathForRole(profile.role));
  }

  return profile;
}
