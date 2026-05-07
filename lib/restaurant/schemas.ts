import { z } from "zod";

const entityStatusSchema = z.enum(["ACTIVE", "INACTIVE"]);
const operationalEventStatusSchema = z.enum([
  "PENDENTE",
  "EM_ATENDIMENTO",
  "RESOLVIDO",
]);
const serviceRequestTypeSchema = z.enum(["CHAMAR_GARCOM", "PEDIR_CONTA"]);
const colorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Use uma cor no formato hexadecimal, como #B14623.");

const menuItemDraftSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, "Informe o nome do item.").max(120),
  description: z
    .string()
    .trim()
    .min(1, "Informe a descricao do item.")
    .max(500),
  priceInput: z.string().trim().min(1, "Informe o valor do item."),
  imageUrl: z.string().trim().nullable(),
  imagePath: z.string().trim().nullable(),
  status: entityStatusSchema,
});

const menuCategoryDraftSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, "Informe o nome da categoria.").max(120),
  status: entityStatusSchema,
  items: z.array(menuItemDraftSchema),
});

export const saveRestaurantMenuSchema = z.object({
  restaurantId: z.string().uuid("Restaurante invalido."),
  restaurantName: z.string().trim().min(1, "Informe o nome do restaurante.").max(120),
  publicDescription: z
    .string()
    .trim()
    .max(280, "A descricao do cardapio deve ter no maximo 280 caracteres.")
    .nullable(),
  coverImageUrl: z.string().trim().nullable(),
  coverImagePath: z.string().trim().nullable(),
  primaryColor: colorSchema,
  secondaryColor: colorSchema,
  categories: z.array(menuCategoryDraftSchema),
  deletedItemIds: z.array(z.string().uuid()).default([]),
  deletedCategoryIds: z.array(z.string().uuid()).default([]),
});

const restaurantWaiterDraftSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, "Informe o nome do garcom.").max(120),
});

const restaurantTableDraftSchema = z.object({
  id: z.string().min(1),
  tableNumber: z.string().trim().min(1, "Informe o numero da mesa.").max(40),
  assignedWaiterId: z.string().min(1).nullable(),
});

export const saveRestaurantOperationsSchema = z.object({
  restaurantId: z.string().uuid("Restaurante invalido."),
  waiters: z.array(restaurantWaiterDraftSchema),
  tables: z.array(restaurantTableDraftSchema),
});

export const saveRestaurantWaiterLoginSchema = z.object({
  restaurantId: z.string().uuid("Restaurante invalido."),
  email: z.string().trim().email("Informe um email valido."),
  password: z
    .string()
    .min(8, "A senha precisa ter ao menos 8 caracteres.")
    .max(72, "A senha precisa ter no maximo 72 caracteres."),
});

export const selectRestaurantWaiterSchema = z.object({
  waiterId: z.string().uuid("Garcom invalido."),
});

export const submitPublicOrderSchema = z.object({
  restaurantId: z.string().uuid("Restaurante invalido."),
  tableId: z.string().uuid("Mesa invalida."),
  items: z
    .array(
      z.object({
        menuItemId: z.string().uuid("Item invalido."),
        quantity: z.number().int().min(1).max(50),
      }),
    )
    .min(1, "Adicione ao menos um item a sacola."),
});

export const submitPublicServiceRequestSchema = z.object({
  restaurantId: z.string().uuid("Restaurante invalido."),
  tableId: z.string().uuid("Mesa invalida."),
  type: serviceRequestTypeSchema,
});

export const updateOperationalEventStatusSchema = z.object({
  eventKind: z.enum(["ORDER", "SERVICE_REQUEST"]),
  eventId: z.string().uuid("Evento invalido."),
  nextStatus: operationalEventStatusSchema,
});
