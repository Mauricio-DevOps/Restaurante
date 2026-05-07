import type { AppRole } from "@/lib/auth/types";

export const DEFAULT_DEMO_RESTAURANT_ID = "11111111-1111-1111-1111-111111111111";
export const DEFAULT_MASTER_USER_ID = "00000000-0000-0000-0000-000000000001";
export const DEFAULT_RESTAURANTE_ADMIN_USER_ID =
  "00000000-0000-0000-0000-000000000002";
export const DEFAULT_GARCOM_USER_ID = "00000000-0000-0000-0000-000000000003";
export const DEFAULT_DEV_PASSWORD = "DevPass@123";

export const DEFAULT_SEED_USERS: Array<{
  id: string;
  email: string;
  fullName: string;
  role: AppRole;
}> = [
  {
    id: DEFAULT_MASTER_USER_ID,
    email: "master@restaurantes.local",
    fullName: "Master Operacional",
    role: "MASTER",
  },
  {
    id: DEFAULT_RESTAURANTE_ADMIN_USER_ID,
    email: "admin@restaurantes.local",
    fullName: "Admin do Restaurante",
    role: "ADMIN_RESTAURANTE",
  },
  {
    id: DEFAULT_GARCOM_USER_ID,
    email: "garcom@restaurantes.local",
    fullName: "Garçom Operacional",
    role: "GARCOM",
  },
];

