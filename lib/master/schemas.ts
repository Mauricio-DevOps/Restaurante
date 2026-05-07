import { z } from "zod";

export const createRestaurantAdminSchema = z.object({
  restaurantName: z
    .string()
    .trim()
    .min(2, "Informe o nome do restaurante.")
    .max(120, "Use no máximo 120 caracteres."),
  adminName: z
    .string()
    .trim()
    .min(2, "Informe o nome do administrador.")
    .max(120, "Use no máximo 120 caracteres."),
  email: z.string().trim().email("Informe um email válido."),
  password: z
    .string()
    .min(8, "A senha precisa ter ao menos 8 caracteres.")
    .max(72, "A senha precisa ter no máximo 72 caracteres."),
});

export const updateRestaurantAdminSchema = z.object({
  userId: z.string().uuid("Usuário inválido."),
  restaurantId: z.string().uuid("Restaurante inválido."),
  restaurantName: z
    .string()
    .trim()
    .min(2, "Informe o nome do restaurante.")
    .max(120, "Use no máximo 120 caracteres."),
  adminName: z
    .string()
    .trim()
    .min(2, "Informe o nome do administrador.")
    .max(120, "Use no máximo 120 caracteres."),
  email: z.string().trim().email("Informe um email válido."),
});

export const changeRestaurantAdminPasswordSchema = z.object({
  userId: z.string().uuid("Usuário inválido."),
  password: z
    .string()
    .min(8, "A senha precisa ter ao menos 8 caracteres.")
    .max(72, "A senha precisa ter no máximo 72 caracteres."),
});

export const toggleRestaurantAdminStatusSchema = z.object({
  userId: z.string().uuid("Usuário inválido."),
});

export const deleteRestaurantAdminSchema = z.object({
  userId: z.string().uuid("Usuário inválido."),
});

