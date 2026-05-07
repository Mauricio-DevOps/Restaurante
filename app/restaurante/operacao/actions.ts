"use server";

import { revalidatePath } from "next/cache";

import { requireRole } from "@/lib/auth/dal";
import {
  saveRestaurantOperationsSchema,
  saveRestaurantWaiterLoginSchema,
} from "@/lib/restaurant/schemas";
import {
  saveRestaurantOperations,
  saveRestaurantWaiterLogin,
} from "@/lib/restaurant/service";
import type { RestaurantOperationsActionState } from "@/lib/restaurant/types";

function errorState(message: string): RestaurantOperationsActionState {
  return {
    status: "error",
    message,
  };
}

function successState(message: string): RestaurantOperationsActionState {
  return {
    status: "success",
    message,
  };
}

export async function saveRestaurantOperationsAction(
  _previousState: RestaurantOperationsActionState,
  formData: FormData,
): Promise<RestaurantOperationsActionState> {
  const viewer = await requireRole("ADMIN_RESTAURANTE");

  if (!viewer.restaurantId || !viewer.restaurant) {
    return errorState("O usuario autenticado nao possui restaurante vinculado.");
  }

  const draftPayload = formData.get("draft");

  if (typeof draftPayload !== "string") {
    return errorState("Nao foi possivel ler o draft operacional do restaurante.");
  }

  let parsedJson: unknown;

  try {
    parsedJson = JSON.parse(draftPayload);
  } catch {
    return errorState("O draft enviado esta invalido.");
  }

  const parsedDraft = saveRestaurantOperationsSchema.safeParse(parsedJson);

  if (!parsedDraft.success) {
    return errorState("Revise os dados de mesas e garcons antes de salvar.");
  }

  if (parsedDraft.data.restaurantId !== viewer.restaurantId) {
    return errorState("Os dados enviados nao pertencem ao restaurante autenticado.");
  }

  try {
    await saveRestaurantOperations(viewer.restaurantId, parsedDraft.data);
    revalidatePath("/restaurante");
    revalidatePath("/restaurante/operacao");
    revalidatePath("/garcom");
    return successState("Mesas e garcons salvos com sucesso.");
  } catch (error) {
    return errorState(
      error instanceof Error ? error.message : "Nao foi possivel salvar a operacao.",
    );
  }
}

export async function saveRestaurantWaiterLoginAction(
  _previousState: RestaurantOperationsActionState,
  formData: FormData,
): Promise<RestaurantOperationsActionState> {
  const viewer = await requireRole("ADMIN_RESTAURANTE");

  if (!viewer.restaurantId || !viewer.restaurant) {
    return errorState("O usuario autenticado nao possui restaurante vinculado.");
  }

  const parsed = saveRestaurantWaiterLoginSchema.safeParse({
    restaurantId: formData.get("restaurantId"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return errorState("Revise o email e a senha do login do garcom.");
  }

  if (parsed.data.restaurantId !== viewer.restaurantId) {
    return errorState("O login enviado nao pertence ao restaurante autenticado.");
  }

  try {
    await saveRestaurantWaiterLogin(viewer.restaurantId, parsed.data);
    revalidatePath("/restaurante");
    revalidatePath("/restaurante/operacao");
    revalidatePath("/garcom");
    return successState("Login do garcom salvo com sucesso.");
  } catch (error) {
    return errorState(
      error instanceof Error ? error.message : "Nao foi possivel salvar o login do garcom.",
    );
  }
}
