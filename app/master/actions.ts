"use server";

import { revalidatePath } from "next/cache";

import { requireRole } from "@/lib/auth/dal";
import {
  changeRestaurantAdminPasswordSchema,
  createRestaurantAdminSchema,
  deleteRestaurantAdminSchema,
  toggleRestaurantAdminStatusSchema,
  updateRestaurantAdminSchema,
} from "@/lib/master/schemas";
import {
  changeRestaurantAdminPassword,
  createRestaurantAdmin,
  deleteRestaurantAdmin,
  toggleRestaurantAdminStatus,
  updateRestaurantAdmin,
} from "@/lib/master/service";
import type { MasterActionState } from "@/lib/master/types";

function validationError(fieldErrors: Record<string, string[] | undefined>): MasterActionState {
  return {
    status: "error",
    message: "Revise os dados informados.",
    fieldErrors,
  };
}

function operationError(message: string): MasterActionState {
  return {
    status: "error",
    message,
  };
}

function operationSuccess(message: string): MasterActionState {
  return {
    status: "success",
    message,
  };
}

export async function createRestaurantAdminAction(
  _previousState: MasterActionState,
  formData: FormData,
): Promise<MasterActionState> {
  await requireRole("MASTER");

  const parsed = createRestaurantAdminSchema.safeParse({
    restaurantName: formData.get("restaurantName"),
    adminName: formData.get("adminName"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return validationError(parsed.error.flatten().fieldErrors);
  }

  try {
    await createRestaurantAdmin(parsed.data);
    revalidatePath("/master");
    return operationSuccess("Restaurante e administrador criados com sucesso.");
  } catch (error) {
    return operationError(
      error instanceof Error ? error.message : "Não foi possível concluir o cadastro.",
    );
  }
}

export async function updateRestaurantAdminAction(
  _previousState: MasterActionState,
  formData: FormData,
): Promise<MasterActionState> {
  await requireRole("MASTER");

  const parsed = updateRestaurantAdminSchema.safeParse({
    userId: formData.get("userId"),
    restaurantId: formData.get("restaurantId"),
    restaurantName: formData.get("restaurantName"),
    adminName: formData.get("adminName"),
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return validationError(parsed.error.flatten().fieldErrors);
  }

  try {
    await updateRestaurantAdmin(parsed.data);
    revalidatePath("/master");
    return operationSuccess("Dados do administrador atualizados com sucesso.");
  } catch (error) {
    return operationError(
      error instanceof Error ? error.message : "Não foi possível atualizar o cadastro.",
    );
  }
}

export async function changeRestaurantAdminPasswordAction(
  _previousState: MasterActionState,
  formData: FormData,
): Promise<MasterActionState> {
  await requireRole("MASTER");

  const parsed = changeRestaurantAdminPasswordSchema.safeParse({
    userId: formData.get("userId"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return validationError(parsed.error.flatten().fieldErrors);
  }

  try {
    await changeRestaurantAdminPassword(parsed.data);
    revalidatePath("/master");
    return operationSuccess("Senha atualizada com sucesso.");
  } catch (error) {
    return operationError(
      error instanceof Error ? error.message : "Não foi possível atualizar a senha.",
    );
  }
}

export async function toggleRestaurantAdminStatusAction(
  _previousState: MasterActionState,
  formData: FormData,
): Promise<MasterActionState> {
  await requireRole("MASTER");

  const parsed = toggleRestaurantAdminStatusSchema.safeParse({
    userId: formData.get("userId"),
  });

  if (!parsed.success) {
    return validationError(parsed.error.flatten().fieldErrors);
  }

  try {
    const message = await toggleRestaurantAdminStatus(parsed.data.userId);
    revalidatePath("/master");
    return operationSuccess(message);
  } catch (error) {
    return operationError(
      error instanceof Error ? error.message : "Não foi possível alterar o status.",
    );
  }
}

export async function deleteRestaurantAdminAction(
  _previousState: MasterActionState,
  formData: FormData,
): Promise<MasterActionState> {
  await requireRole("MASTER");

  const parsed = deleteRestaurantAdminSchema.safeParse({
    userId: formData.get("userId"),
  });

  if (!parsed.success) {
    return validationError(parsed.error.flatten().fieldErrors);
  }

  try {
    await deleteRestaurantAdmin(parsed.data.userId);
    revalidatePath("/master");
    return operationSuccess("Administrador excluído e restaurante inativado.");
  } catch (error) {
    return operationError(
      error instanceof Error ? error.message : "Não foi possível excluir o administrador.",
    );
  }
}

