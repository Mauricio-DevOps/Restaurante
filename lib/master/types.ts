import type { EntityStatus } from "@/lib/auth/types";

export type MasterAdminRow = {
  userId: string;
  restaurantId: string;
  restaurantName: string;
  restaurantSlug: string;
  restaurantStatus: EntityStatus;
  adminName: string;
  email: string;
  adminStatus: EntityStatus;
  createdAt: string;
};

export type MasterActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export const initialMasterActionState: MasterActionState = {
  status: "idle",
};

export type CreateRestaurantAdminInput = {
  restaurantName: string;
  adminName: string;
  email: string;
  password: string;
};

export type UpdateRestaurantAdminInput = {
  userId: string;
  restaurantId: string;
  restaurantName: string;
  adminName: string;
  email: string;
};

export type ChangeRestaurantAdminPasswordInput = {
  userId: string;
  password: string;
};

