import type {
  MenuCategoryDraft,
  OperationalEventStatus,
  RestaurantMenuDraft,
  RestaurantMenuEditorView,
  WaiterQueueOwnership,
} from "@/lib/restaurant/types";

const COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const RESTAURANT_ASSETS_BUCKET = "restaurant-assets";

export function formatPriceInCents(priceCents: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(priceCents / 100);
}

export function parsePriceInputToCents(value: string) {
  const normalized = value.trim().replace(/\s+/g, "").replace(/\./g, "").replace(",", ".");

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    throw new Error("Informe um valor válido usando até 2 casas decimais.");
  }

  const numericValue = Number(normalized);

  if (!Number.isFinite(numericValue) || numericValue < 0) {
    throw new Error("O valor do item precisa ser maior ou igual a zero.");
  }

  return Math.round(numericValue * 100);
}

export function centsToInputValue(priceCents: number) {
  return (priceCents / 100).toFixed(2).replace(".", ",");
}

export function isHexColor(value: string) {
  return COLOR_PATTERN.test(value.trim());
}

export function createTempId(prefix: string) {
  const randomPart =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  return `temp_${prefix}_${randomPart}`;
}

export function isPersistedId(value: string) {
  return UUID_PATTERN.test(value);
}

export function mapViewToDraft(view: RestaurantMenuEditorView): RestaurantMenuDraft {
  return {
    restaurantId: view.restaurantId,
    restaurantName: view.restaurantName,
    restaurantSlug: view.restaurantSlug,
    publicDescription: view.publicDescription ?? "",
    coverImageUrl: view.coverImageUrl,
    coverImagePath: view.coverImagePath,
    primaryColor: view.primaryColor,
    secondaryColor: view.secondaryColor,
    categories: view.categories.map((category) => ({
      id: category.id,
      name: category.name,
      status: category.status,
      items: category.items.map((item) => ({
        id: item.id,
        name: item.name,
        description: item.description,
        priceInput: centsToInputValue(item.priceCents),
        imageUrl: item.imageUrl,
        imagePath: item.imagePath,
        status: item.status,
      })),
    })),
    deletedItemIds: [],
    deletedCategoryIds: [],
  };
}

export function getRestaurantAssetPublicUrl(path: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (!url) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL is not configured.");
  }

  return `${url}/storage/v1/object/public/${RESTAURANT_ASSETS_BUCKET}/${path}`;
}

export function sanitizeFileName(name: string) {
  const normalized = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

  return normalized || "imagem";
}

export function getFileExtension(name: string) {
  const parts = name.split(".");
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : "jpg";
}

export function buildCoverAssetPath(restaurantId: string, fileName: string) {
  return `restaurants/${restaurantId}/cover/${Date.now()}-${sanitizeFileName(fileName)}`;
}

export function buildItemAssetPath(
  restaurantId: string,
  itemIdOrTempId: string,
  fileName: string,
) {
  return `restaurants/${restaurantId}/items/${itemIdOrTempId}/${Date.now()}-${sanitizeFileName(fileName)}`;
}

export function sortCategories<T extends { sortOrder: number }>(categories: T[]) {
  return [...categories].sort((left, right) => left.sortOrder - right.sortOrder);
}

export function sortItems<T extends { sortOrder: number }>(items: T[]) {
  return [...items].sort((left, right) => left.sortOrder - right.sortOrder);
}

export function moveArrayItem<T>(items: T[], fromIndex: number, toIndex: number) {
  const nextItems = [...items];
  const [movedItem] = nextItems.splice(fromIndex, 1);

  if (movedItem === undefined) {
    return items;
  }

  nextItems.splice(toIndex, 0, movedItem);
  return nextItems;
}

export function normalizePreviewCategories(categories: MenuCategoryDraft[]) {
  return categories
    .map((category, categoryIndex) => ({
      ...category,
      sortOrder: categoryIndex,
      items: category.items.map((item, itemIndex) => ({
        ...item,
        sortOrder: itemIndex,
      })),
    }))
    .sort((left, right) => left.sortOrder - right.sortOrder);
}

export function getOperationalStatusRank(status: OperationalEventStatus) {
  switch (status) {
    case "PENDENTE":
      return 0;
    case "EM_ATENDIMENTO":
      return 1;
    case "RESOLVIDO":
      return 2;
    default:
      return 99;
  }
}

export function buildWaiterQueueOwnership(
  selectedWaiterId: string | null,
  assignedWaiterId: string | null,
  assignedWaiterName: string | null,
): WaiterQueueOwnership {
  if (selectedWaiterId && assignedWaiterId === selectedWaiterId) {
    return {
      kind: "SUA_MESA",
      label: "Sua mesa",
    };
  }

  if (!assignedWaiterId) {
    return {
      kind: "FILA_GERAL",
      label: "Fila geral",
    };
  }

  return {
    kind: "OUTRO_GARCOM",
    label: `Outro garcom: ${assignedWaiterName ?? "Sem nome"}`,
  };
}

export function getRestaurantTableStorageKey(restaurantId: string) {
  return `restaurant-table:${restaurantId}`;
}
