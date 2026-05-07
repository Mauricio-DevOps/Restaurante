"use server";

import { revalidatePath } from "next/cache";

import { requireRole } from "@/lib/auth/dal";
import { saveRestaurantMenuSchema } from "@/lib/restaurant/schemas";
import { saveRestaurantMenuDraft } from "@/lib/restaurant/service";
import type { RestaurantMenuActionState } from "@/lib/restaurant/types";

function errorState(message: string): RestaurantMenuActionState {
  return {
    status: "error",
    message,
  };
}

function successState(message: string): RestaurantMenuActionState {
  return {
    status: "success",
    message,
  };
}

export async function saveRestaurantMenuAction(
  _previousState: RestaurantMenuActionState,
  formData: FormData,
): Promise<RestaurantMenuActionState> {
  const viewer = await requireRole("ADMIN_RESTAURANTE");

  if (!viewer.restaurantId || !viewer.restaurant) {
    return errorState("O usuário autenticado não possui restaurante vinculado.");
  }

  const draftPayload = formData.get("draft");

  if (typeof draftPayload !== "string") {
    return errorState("Não foi possível ler o draft do cardápio.");
  }

  let parsedJson: unknown;

  try {
    parsedJson = JSON.parse(draftPayload);
  } catch {
    return errorState("O draft enviado está inválido.");
  }

  const parsedDraft = saveRestaurantMenuSchema.safeParse(parsedJson);

  if (!parsedDraft.success) {
    return errorState("Revise os dados do cardápio antes de salvar.");
  }

  if (parsedDraft.data.restaurantId !== viewer.restaurantId) {
    return errorState("O cardápio enviado não pertence ao restaurante autenticado.");
  }

  const coverEntry = formData.get("coverImage");
  const coverImage =
    coverEntry instanceof File && coverEntry.size > 0 ? coverEntry : null;

  const itemImages = new Map<string, File>();

  for (const [key, value] of formData.entries()) {
    if (!key.startsWith("itemImage__")) {
      continue;
    }

    if (!(value instanceof File) || value.size === 0) {
      continue;
    }

    itemImages.set(key.replace("itemImage__", ""), value);
  }

  try {
    await saveRestaurantMenuDraft(
      viewer.restaurantId,
      {
        ...parsedDraft.data,
        publicDescription: parsedDraft.data.publicDescription?.trim() || null,
      },
      {
        coverImage,
        itemImages,
      },
    );

    revalidatePath("/restaurante");
    revalidatePath("/restaurante/cardapio");
    revalidatePath(`/cardapio/${viewer.restaurantId}`);

    return successState("Cardápio salvo e publicado com sucesso.");
  } catch (error) {
    return errorState(
      error instanceof Error ? error.message : "Não foi possível salvar o cardápio.",
    );
  }
}
