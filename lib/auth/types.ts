export const APP_ROLES = ["MASTER", "ADMIN_RESTAURANTE", "GARCOM"] as const;
export type AppRole = (typeof APP_ROLES)[number];

export const ENTITY_STATUSES = ["ACTIVE", "INACTIVE"] as const;
export type EntityStatus = (typeof ENTITY_STATUSES)[number];

export function isAppRole(value: unknown): value is AppRole {
  return typeof value === "string" && APP_ROLES.includes(value as AppRole);
}

export function isEntityStatus(value: unknown): value is EntityStatus {
  return (
    typeof value === "string" &&
    ENTITY_STATUSES.includes(value as EntityStatus)
  );
}

export type RestaurantSummary = {
  id: string;
  name: string;
  slug: string;
  status: EntityStatus;
};

export type AuthenticatedProfile = {
  id: string;
  email: string;
  fullName: string;
  role: AppRole;
  status: EntityStatus;
  restaurantId: string | null;
  restaurant: RestaurantSummary | null;
};

