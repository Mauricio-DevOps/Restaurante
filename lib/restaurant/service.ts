import "server-only";

import { cache } from "react";

import type { EntityStatus } from "@/lib/auth/types";
import type {
  OpenTabView,
  OperationalEventStatus,
  PublicOrderSubmissionInput,
  PublicRestaurantMenuView,
  PublicServiceRequestInput,
  RestaurantOperationsView,
  RestaurantTabStatus,
  RestaurantTable,
  RestaurantTableOption,
  RestaurantWaiter,
  ServiceRequestType,
  SaveRestaurantOperationsInput,
  SaveRestaurantWaiterLoginInput,
  RestaurantMenuEditorView,
  SaveRestaurantMenuPayload,
  UpdateOperationalEventStatusInput,
  WaiterDashboardView,
  WaiterQueueEventView,
} from "@/lib/restaurant/types";
import { normalizeRestaurantOperationsInput } from "@/lib/restaurant/operations-utils";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  buildWaiterQueueOwnership,
  buildCoverAssetPath,
  buildItemAssetPath,
  formatPriceInCents,
  getRestaurantAssetPublicUrl,
  getOperationalStatusRank,
  parsePriceInputToCents,
} from "@/lib/restaurant/utils";

type RestaurantRow = {
  id: string;
  name: string;
  slug: string;
  status: EntityStatus;
  public_description: string | null;
  cover_image_url: string | null;
  cover_image_path: string | null;
  primary_color: string;
  secondary_color: string;
};

type MenuCategoryRow = {
  id: string;
  restaurant_id: string;
  name: string;
  status: EntityStatus;
  sort_order: number;
};

type MenuItemRow = {
  id: string;
  restaurant_id: string;
  category_id: string;
  name: string;
  description: string;
  price_cents: number;
  image_url: string | null;
  image_path: string | null;
  status: EntityStatus;
  sort_order: number;
};

type WaiterRow = {
  id: string;
  restaurant_id: string;
  name: string;
};

type TableRow = {
  id: string;
  restaurant_id: string;
  table_number: string;
  assigned_waiter_id: string | null;
  assigned_waiter: Pick<WaiterRow, "id" | "name"> | Pick<WaiterRow, "id" | "name">[] | null;
};

type WaiterLoginRow = {
  restaurant_id: string;
  user_id: string;
  email: string;
  status: EntityStatus;
};

type RestaurantPublicRow = Pick<
  RestaurantRow,
  | "id"
  | "name"
  | "public_description"
  | "cover_image_url"
  | "primary_color"
  | "secondary_color"
  | "status"
>;

type RestaurantTabRow = {
  id: string;
  restaurant_id: string;
  table_id: string;
  status: RestaurantTabStatus;
  total_cents: number;
  opened_at: string;
  closed_at: string | null;
};

type OrderRow = {
  id: string;
  tab_id: string;
  restaurant_id: string;
  table_id: string;
  assigned_waiter_id: string | null;
  handled_by_waiter_id: string | null;
  status: OperationalEventStatus;
  total_cents: number;
  created_at: string;
  acknowledged_at: string | null;
  resolved_at: string | null;
};

type OrderItemRow = {
  id: string;
  order_id: string;
  menu_item_id: string | null;
  quantity: number;
  item_name_snapshot: string;
  item_price_cents_snapshot: number;
};

type ServiceRequestRow = {
  id: string;
  restaurant_id: string;
  table_id: string;
  type: ServiceRequestType;
  assigned_waiter_id: string | null;
  handled_by_waiter_id: string | null;
  status: OperationalEventStatus;
  created_at: string;
  acknowledged_at: string | null;
  resolved_at: string | null;
};

export type PublicRestaurantTableSession = {
  tableId: string;
  tableNumber: string;
  hasOpenTab: boolean;
};

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const RESTAURANT_ASSETS_BUCKET = "restaurant-assets";

function getSupportedImageMimeType(file: File, fieldLabel: string) {
  const normalizedType = file.type.trim().toLowerCase();

  if (normalizedType === "image/jpg") {
    return "image/jpeg";
  }

  if (ALLOWED_IMAGE_TYPES.has(normalizedType)) {
    return normalizedType;
  }

  const fileName = file.name.trim().toLowerCase();

  if (fileName.endsWith(".jpg") || fileName.endsWith(".jpeg")) {
    return "image/jpeg";
  }

  if (fileName.endsWith(".png")) {
    return "image/png";
  }

  if (fileName.endsWith(".webp")) {
    return "image/webp";
  }

  throw new Error(`${fieldLabel}: use imagens JPG, PNG ou WEBP.`);
}

function ensureValidImageFile(file: File, fieldLabel: string) {
  if (file.size <= 0) {
    throw new Error(`${fieldLabel}: selecione uma imagem valida antes de salvar.`);
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error(`${fieldLabel}: a imagem precisa ter no máximo 5 MB.`);
  }
}

async function uploadRestaurantAsset(path: string, file: File) {
  const adminClient = createAdminClient();
  const contentType = getSupportedImageMimeType(file, "Imagem");
  const fileBytes = new Uint8Array(await file.arrayBuffer());
  const { error } = await adminClient.storage
    .from(RESTAURANT_ASSETS_BUCKET)
    .upload(path, fileBytes, {
      cacheControl: "3600",
      upsert: true,
      contentType,
    });

  if (error) {
    throw new Error("Não foi possível enviar a imagem para o armazenamento.");
  }

  return {
    path,
    url: getRestaurantAssetPublicUrl(path),
  };
}

async function uploadRestaurantAssetRobust(path: string, file: File) {
  const adminClient = createAdminClient();
  const contentType = getSupportedImageMimeType(file, "Imagem");
  const fileBytes = new Uint8Array(await file.arrayBuffer());
  const { error } = await adminClient.storage
    .from(RESTAURANT_ASSETS_BUCKET)
    .upload(path, fileBytes, {
      cacheControl: "3600",
      upsert: true,
      contentType,
    });

  if (error) {
    console.error("Failed to upload restaurant asset", {
      bucket: RESTAURANT_ASSETS_BUCKET,
      path,
      fileName: file.name,
      fileType: file.type,
      fileSize: file.size,
      storageError: error.message,
    });

    if (error.message.toLowerCase().includes("mime")) {
      throw new Error("O storage recusou o formato da imagem. Use JPG, PNG ou WEBP.");
    }

    throw new Error(
      `Nao foi possivel enviar a imagem para o armazenamento. ${error.message}`,
    );
  }

  return {
    path,
    url: getRestaurantAssetPublicUrl(path),
  };
}

async function deleteRestaurantAssets(paths: string[]) {
  const filteredPaths = [...new Set(paths.filter(Boolean))];

  if (filteredPaths.length === 0) {
    return;
  }

  const adminClient = createAdminClient();
  const { error } = await adminClient.storage
    .from(RESTAURANT_ASSETS_BUCKET)
    .remove(filteredPaths);

  if (error) {
    console.warn("Failed to remove restaurant assets", error);
  }
}

const getRestaurantById = cache(async (restaurantId: string) => {
  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("restaurants")
    .select(
      "id, name, slug, status, public_description, cover_image_url, cover_image_path, primary_color, secondary_color",
    )
    .eq("id", restaurantId)
    .maybeSingle<RestaurantRow>();

  if (error) {
    throw new Error("Não foi possível carregar o restaurante.");
  }

  if (!data) {
    throw new Error("Restaurante não encontrado.");
  }

  return data;
});

const listRestaurantWaiters = cache(async (restaurantId: string) => {
  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("restaurant_waiters")
    .select("id, restaurant_id, name")
    .eq("restaurant_id", restaurantId)
    .order("name", { ascending: true })
    .returns<WaiterRow[]>();

  if (error) {
    throw new Error("Nao foi possivel carregar os garcons do restaurante.");
  }

  return data ?? [];
});

const listRestaurantTables = cache(async (restaurantId: string) => {
  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("restaurant_tables")
    .select(
      "id, restaurant_id, table_number, assigned_waiter_id, assigned_waiter:restaurant_waiters(id, name)",
    )
    .eq("restaurant_id", restaurantId)
    .order("table_number", { ascending: true })
    .returns<TableRow[]>();

  if (error) {
    throw new Error("Nao foi possivel carregar as mesas do restaurante.");
  }

  return data ?? [];
});

async function getRestaurantWaiterLogin(restaurantId: string) {
  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("restaurant_waiter_logins")
    .select("restaurant_id, user_id, email, status")
    .eq("restaurant_id", restaurantId)
    .maybeSingle<WaiterLoginRow>();

  if (error) {
    throw new Error("Nao foi possivel carregar o login do garcom.");
  }

  return data;
}

function unwrapAssignedWaiter(
  assignedWaiter: TableRow["assigned_waiter"],
): Pick<WaiterRow, "id" | "name"> | null {
  if (!assignedWaiter) {
    return null;
  }

  return Array.isArray(assignedWaiter) ? assignedWaiter[0] ?? null : assignedWaiter;
}

const listRestaurantCategories = cache(async (restaurantId: string) => {
  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("menu_categories")
    .select("id, restaurant_id, name, status, sort_order")
    .eq("restaurant_id", restaurantId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })
    .returns<MenuCategoryRow[]>();

  if (error) {
    throw new Error("Não foi possível carregar as categorias do cardápio.");
  }

  return data ?? [];
});

const listRestaurantItems = cache(async (restaurantId: string) => {
  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("menu_items")
    .select(
      "id, restaurant_id, category_id, name, description, price_cents, image_url, image_path, status, sort_order",
    )
    .eq("restaurant_id", restaurantId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })
    .returns<MenuItemRow[]>();

  if (error) {
    throw new Error("Não foi possível carregar os itens do cardápio.");
  }

  return data ?? [];
});

const getActivePublicRestaurant = cache(async (restaurantId: string) => {
  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("restaurants")
    .select(
      "id, name, public_description, cover_image_url, primary_color, secondary_color, status",
    )
    .eq("id", restaurantId)
    .eq("status", "ACTIVE")
    .maybeSingle<RestaurantPublicRow>();

  if (error) {
    throw new Error("Nao foi possivel carregar o restaurante publico.");
  }

  return data;
});

const listActivePublicCategories = cache(async (restaurantId: string) => {
  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("menu_categories")
    .select("id, restaurant_id, name, status, sort_order")
    .eq("restaurant_id", restaurantId)
    .eq("status", "ACTIVE")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })
    .returns<MenuCategoryRow[]>();

  if (error) {
    throw new Error("Nao foi possivel carregar as categorias publicas.");
  }

  return data ?? [];
});

const listActivePublicItems = cache(async (restaurantId: string) => {
  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("menu_items")
    .select(
      "id, restaurant_id, category_id, name, description, price_cents, image_url, image_path, status, sort_order",
    )
    .eq("restaurant_id", restaurantId)
    .eq("status", "ACTIVE")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true })
    .returns<MenuItemRow[]>();

  if (error) {
    throw new Error("Nao foi possivel carregar os itens publicos.");
  }

  return data ?? [];
});

const getRestaurantTableById = cache(async (restaurantId: string, tableId: string) => {
  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("restaurant_tables")
    .select("id, restaurant_id, table_number, assigned_waiter_id")
    .eq("restaurant_id", restaurantId)
    .eq("id", tableId)
    .maybeSingle<{
      id: string;
      restaurant_id: string;
      table_number: string;
      assigned_waiter_id: string | null;
    }>();

  if (error) {
    throw new Error("Nao foi possivel validar a mesa informada.");
  }

  return data;
});

const listMenuItemsByIds = cache(async (restaurantId: string, itemIdsKey: string) => {
  const itemIds = itemIdsKey.split("|").filter(Boolean);
  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("menu_items")
    .select(
      "id, restaurant_id, category_id, name, description, price_cents, image_url, image_path, status, sort_order",
    )
    .eq("restaurant_id", restaurantId)
    .in("id", itemIds)
    .returns<MenuItemRow[]>();

  if (error) {
    throw new Error("Nao foi possivel carregar os itens do pedido.");
  }

  return data ?? [];
});

export async function getPublicRestaurantTableSession(
  restaurantId: string,
  tableId: string,
): Promise<PublicRestaurantTableSession | null> {
  const table = await getRestaurantTableById(restaurantId, tableId);

  if (!table) {
    return null;
  }

  const openTab = await findOpenRestaurantTab(restaurantId, tableId);

  return {
    tableId: table.id,
    tableNumber: table.table_number,
    hasOpenTab: Boolean(openTab),
  };
}

const findOpenRestaurantTab = cache(async (restaurantId: string, tableId: string) => {
  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("restaurant_tabs")
    .select("id, restaurant_id, table_id, status, total_cents, opened_at, closed_at")
    .eq("restaurant_id", restaurantId)
    .eq("table_id", tableId)
    .eq("status", "ABERTA")
    .order("opened_at", { ascending: false })
    .limit(1)
    .maybeSingle<RestaurantTabRow>();

  if (error) {
    throw new Error("Nao foi possivel carregar a comanda aberta da mesa.");
  }

  return data;
});

async function getOrCreateOpenRestaurantTab(restaurantId: string, tableId: string) {
  const adminClient = createAdminClient();
  const existingTab = await findOpenRestaurantTab(restaurantId, tableId);

  if (existingTab) {
    return {
      tab: existingTab,
      created: false,
    };
  }

  const { data, error } = await adminClient
    .from("restaurant_tabs")
    .insert({
      restaurant_id: restaurantId,
      table_id: tableId,
      status: "ABERTA",
      total_cents: 0,
    })
    .select("id, restaurant_id, table_id, status, total_cents, opened_at, closed_at")
    .single<RestaurantTabRow>();

  if (!error && data) {
    return {
      tab: data,
      created: true,
    };
  }

  if (error?.code === "23505") {
    const conflictedTab = await findOpenRestaurantTab(restaurantId, tableId);

    if (conflictedTab) {
      return {
        tab: conflictedTab,
        created: false,
      };
    }
  }

  throw new Error("Nao foi possivel abrir a comanda da mesa.");
}

async function recalculateRestaurantTabTotal(tabId: string) {
  const adminClient = createAdminClient();
  const { data: orders, error: ordersError } = await adminClient
    .from("orders")
    .select("total_cents")
    .eq("tab_id", tabId)
    .returns<Array<{ total_cents: number }>>();

  if (ordersError) {
    throw new Error("Nao foi possivel recalcular o total da comanda.");
  }

  const totalCents = (orders ?? []).reduce(
    (accumulator, order) => accumulator + order.total_cents,
    0,
  );

  const { error: updateError } = await adminClient
    .from("restaurant_tabs")
    .update({
      total_cents: totalCents,
    })
    .eq("id", tabId);

  if (updateError) {
    throw new Error("Nao foi possivel atualizar o total da comanda.");
  }

  return totalCents;
}

async function listRestaurantTabs(restaurantId: string) {
  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("restaurant_tabs")
    .select("id, restaurant_id, table_id, status, total_cents, opened_at, closed_at")
    .eq("restaurant_id", restaurantId)
    .order("opened_at", { ascending: false })
    .returns<RestaurantTabRow[]>();

  if (error) {
    throw new Error("Nao foi possivel carregar as comandas do restaurante.");
  }

  return data ?? [];
}

async function listRestaurantOrders(restaurantId: string) {
  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("orders")
    .select(
      "id, tab_id, restaurant_id, table_id, assigned_waiter_id, handled_by_waiter_id, status, total_cents, created_at, acknowledged_at, resolved_at",
    )
    .eq("restaurant_id", restaurantId)
    .order("created_at", { ascending: false })
    .limit(100)
    .returns<OrderRow[]>();

  if (error) {
    throw new Error("Nao foi possivel carregar os pedidos do restaurante.");
  }

  return data ?? [];
}

async function listOrderItems(orderIds: string[]) {
  if (orderIds.length === 0) {
    return [];
  }

  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("order_items")
    .select(
      "id, order_id, menu_item_id, quantity, item_name_snapshot, item_price_cents_snapshot",
    )
    .in("order_id", orderIds)
    .returns<OrderItemRow[]>();

  if (error) {
    throw new Error("Nao foi possivel carregar os itens dos pedidos.");
  }

  return data ?? [];
}

async function listServiceRequests(restaurantId: string) {
  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("service_requests")
    .select(
      "id, restaurant_id, table_id, assigned_waiter_id, handled_by_waiter_id, type, status, created_at, acknowledged_at, resolved_at",
    )
    .eq("restaurant_id", restaurantId)
    .order("created_at", { ascending: false })
    .limit(100)
    .returns<ServiceRequestRow[]>();

  if (error) {
    throw new Error("Nao foi possivel carregar as solicitacoes do restaurante.");
  }

  return data ?? [];
}

function buildOpenTabView(
  tab: RestaurantTabRow,
  table: RestaurantTableOption,
  orders: OrderRow[],
  orderItemsByOrderId: Map<string, OrderItemRow[]>,
): OpenTabView {
  const tabOrders = orders
    .filter((order) => order.tab_id === tab.id)
    .sort((left, right) => new Date(right.created_at).getTime() - new Date(left.created_at).getTime())
    .map((order) => ({
      orderId: order.id,
      status: order.status,
      createdAt: order.created_at,
      totalLabel: formatPriceInCents(order.total_cents),
      items: (orderItemsByOrderId.get(order.id) ?? []).map((item) => ({
        id: item.id,
        name: item.item_name_snapshot,
        quantity: item.quantity,
        lineTotalLabel: formatPriceInCents(item.item_price_cents_snapshot * item.quantity),
      })),
    }));

  return {
    tabId: tab.id,
    status: tab.status,
    tableId: table.id,
    tableNumber: table.tableNumber,
    openedAt: tab.opened_at,
    closedAt: tab.closed_at,
    totalCents: tab.total_cents,
    totalLabel: formatPriceInCents(tab.total_cents),
    orders: tabOrders,
  };
}

export async function getRestaurantMenuEditorView(
  restaurantId: string,
): Promise<RestaurantMenuEditorView> {
  const [restaurant, categories, items] = await Promise.all([
    getRestaurantById(restaurantId),
    listRestaurantCategories(restaurantId),
    listRestaurantItems(restaurantId),
  ]);

  const itemsByCategoryId = new Map<string, MenuItemRow[]>();

  items.forEach((item) => {
    const categoryItems = itemsByCategoryId.get(item.category_id) ?? [];
    categoryItems.push(item);
    itemsByCategoryId.set(item.category_id, categoryItems);
  });

  return {
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    restaurantSlug: restaurant.slug,
    restaurantStatus: restaurant.status,
    publicDescription: restaurant.public_description,
    coverImageUrl: restaurant.cover_image_url,
    coverImagePath: restaurant.cover_image_path,
    primaryColor: restaurant.primary_color,
    secondaryColor: restaurant.secondary_color,
    categories: categories.map((category) => ({
      id: category.id,
      name: category.name,
      status: category.status,
      sortOrder: category.sort_order,
      items: (itemsByCategoryId.get(category.id) ?? []).map((item) => ({
        id: item.id,
        categoryId: item.category_id,
        name: item.name,
        description: item.description,
        priceCents: item.price_cents,
        imageUrl: item.image_url,
        imagePath: item.image_path,
        status: item.status,
        sortOrder: item.sort_order,
      })),
    })),
  };
}

export async function getRestaurantOperationsView(
  restaurantId: string,
): Promise<RestaurantOperationsView> {
  const [restaurant, waiters, tables, waiterLogin] = await Promise.all([
    getRestaurantById(restaurantId),
    listRestaurantWaiters(restaurantId),
    listRestaurantTables(restaurantId),
    getRestaurantWaiterLogin(restaurantId),
  ]);

  return {
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    waiters: waiters.map<RestaurantWaiter>((waiter) => ({
      id: waiter.id,
      name: waiter.name,
    })),
    tables: tables.map<RestaurantTable>((table) => {
      const assignedWaiter = unwrapAssignedWaiter(table.assigned_waiter);

      return {
        id: table.id,
        tableNumber: table.table_number,
        assignedWaiterId: table.assigned_waiter_id,
        assignedWaiterName: assignedWaiter?.name ?? null,
      };
    }),
    waiterLogin: {
      userId: waiterLogin?.user_id ?? null,
      email: waiterLogin?.email ?? null,
      status: waiterLogin?.status ?? null,
    },
  };
}

export async function getPublicRestaurantMenuView(
  restaurantId: string,
): Promise<PublicRestaurantMenuView | null> {
  const [restaurant, categories, items, tables] = await Promise.all([
    getActivePublicRestaurant(restaurantId),
    listActivePublicCategories(restaurantId),
    listActivePublicItems(restaurantId),
    listRestaurantTables(restaurantId),
  ]);

  if (!restaurant) {
    return null;
  }

  const itemsByCategoryId = new Map<string, MenuItemRow[]>();

  items.forEach((item) => {
    const currentItems = itemsByCategoryId.get(item.category_id) ?? [];
    currentItems.push(item);
    itemsByCategoryId.set(item.category_id, currentItems);
  });

  return {
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    restaurantDescription: restaurant.public_description,
    coverImageUrl: restaurant.cover_image_url,
    primaryColor: restaurant.primary_color,
    secondaryColor: restaurant.secondary_color,
    categories: categories
      .map((category) => ({
        id: category.id,
        name: category.name,
        items: (itemsByCategoryId.get(category.id) ?? []).map((item) => ({
          id: item.id,
          categoryId: item.category_id,
          name: item.name,
          description: item.description,
          priceCents: item.price_cents,
          priceLabel: formatPriceInCents(item.price_cents),
          imageUrl: item.image_url,
        })),
      }))
      .filter((category) => category.items.length > 0),
    tables: tables.map<RestaurantTableOption>((table) => ({
      id: table.id,
      tableNumber: table.table_number,
    })),
  };
}

export async function saveRestaurantOperations(
  restaurantId: string,
  payload: SaveRestaurantOperationsInput,
) {
  const adminClient = createAdminClient();
  const normalizedPayload = normalizeRestaurantOperationsInput(payload);

  if (normalizedPayload.restaurantId !== restaurantId) {
    throw new Error("A operacao enviada nao pertence ao restaurante autenticado.");
  }

  const [existingWaiters, existingTables] = await Promise.all([
    listRestaurantWaiters(restaurantId),
    listRestaurantTables(restaurantId),
  ]);

  const existingWaitersById = new Map(existingWaiters.map((waiter) => [waiter.id, waiter]));
  const waiterIdMap = new Map<string, string>();

  for (const waiter of normalizedPayload.waiters) {
    const existingWaiter = existingWaitersById.get(waiter.id);

    if (existingWaiter) {
      const { error } = await adminClient
        .from("restaurant_waiters")
        .update({
          name: waiter.name,
        })
        .eq("id", waiter.id)
        .eq("restaurant_id", restaurantId);

      if (error) {
        throw new Error(`Nao foi possivel atualizar o garcom "${waiter.name}".`);
      }

      waiterIdMap.set(waiter.id, waiter.id);
      continue;
    }

    const { data, error } = await adminClient
      .from("restaurant_waiters")
      .insert({
        restaurant_id: restaurantId,
        name: waiter.name,
      })
      .select("id")
      .single<{ id: string }>();

    if (error || !data) {
      throw new Error(`Nao foi possivel criar o garcom "${waiter.name}".`);
    }

    waiterIdMap.set(waiter.id, data.id);
  }

  const existingTablesById = new Map(existingTables.map((table) => [table.id, table]));

  for (const table of normalizedPayload.tables) {
    const persistedAssignedWaiterId = table.assignedWaiterId
      ? waiterIdMap.get(table.assignedWaiterId)
      : null;

    if (table.assignedWaiterId && !persistedAssignedWaiterId) {
      throw new Error(`A mesa "${table.tableNumber}" referencia um garcom invalido.`);
    }

    const existingTable = existingTablesById.get(table.id);

    if (existingTable) {
      const { error } = await adminClient
        .from("restaurant_tables")
        .update({
          table_number: table.tableNumber,
          assigned_waiter_id: persistedAssignedWaiterId ?? null,
        })
        .eq("id", table.id)
        .eq("restaurant_id", restaurantId);

      if (error) {
        throw new Error(`Nao foi possivel atualizar a mesa "${table.tableNumber}".`);
      }

      continue;
    }

    const { error } = await adminClient.from("restaurant_tables").insert({
      restaurant_id: restaurantId,
      table_number: table.tableNumber,
      assigned_waiter_id: persistedAssignedWaiterId ?? null,
    });

    if (error) {
      throw new Error(`Nao foi possivel criar a mesa "${table.tableNumber}".`);
    }
  }

  const waiterIdsToKeep = new Set(Array.from(waiterIdMap.values()));
  const tableIdsToKeep = new Set(
    normalizedPayload.tables
      .map((table) => existingTablesById.get(table.id)?.id ?? null)
      .filter((value): value is string => Boolean(value)),
  );

  const tableIdsToDelete = existingTables
    .filter((table) => !tableIdsToKeep.has(table.id))
    .map((table) => table.id);

  if (tableIdsToDelete.length > 0) {
    const { error } = await adminClient
      .from("restaurant_tables")
      .delete()
      .eq("restaurant_id", restaurantId)
      .in("id", tableIdsToDelete);

    if (error) {
      throw new Error("Nao foi possivel remover as mesas excluidas.");
    }
  }

  const waiterIdsToDelete = existingWaiters
    .filter((waiter) => !waiterIdsToKeep.has(waiter.id))
    .map((waiter) => waiter.id);

  if (waiterIdsToDelete.length > 0) {
    const { error } = await adminClient
      .from("restaurant_waiters")
      .delete()
      .eq("restaurant_id", restaurantId)
      .in("id", waiterIdsToDelete);

    if (error) {
      throw new Error("Nao foi possivel remover os garcons excluidos.");
    }
  }
}

function mapAuthApiError(error: { message?: string } | null, fallback: string) {
  const message = error?.message?.toLowerCase() ?? "";

  if (
    message.includes("already been registered") ||
    message.includes("already registered") ||
    message.includes("already exists") ||
    message.includes("email_exists")
  ) {
    return "Ja existe um usuario com esse email.";
  }

  return fallback;
}

async function getOrphanWaiterProfile(restaurantId: string) {
  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("profiles")
    .select("id, email, status")
    .eq("role", "GARCOM")
    .eq("restaurant_id", restaurantId)
    .maybeSingle<{ id: string; email: string; status: EntityStatus }>();

  if (error) {
    throw new Error("Nao foi possivel verificar o login atual do garcom.");
  }

  return data;
}

export async function saveRestaurantWaiterLogin(
  restaurantId: string,
  input: SaveRestaurantWaiterLoginInput,
) {
  const adminClient = createAdminClient();

  if (input.restaurantId !== restaurantId) {
    throw new Error("O login enviado nao pertence ao restaurante autenticado.");
  }

  const existingLogin =
    (await getRestaurantWaiterLogin(restaurantId)) ?? (await getOrphanWaiterProfile(restaurantId));

  if (existingLogin) {
    const userId = "user_id" in existingLogin ? existingLogin.user_id : existingLogin.id;
    const status = existingLogin.status;

    const { error: authError } = await adminClient.auth.admin.updateUserById(userId, {
      email: input.email,
      password: input.password,
      email_confirm: true,
      user_metadata: {
        full_name: "Login do Garcom",
      },
      app_metadata: {
        role: "GARCOM",
      },
      ban_duration: status === "ACTIVE" ? "none" : "876000h",
    });

    if (authError) {
      throw new Error(
        mapAuthApiError(authError, "Nao foi possivel atualizar o login do garcom."),
      );
    }

    const { error: profileError } = await adminClient
      .from("profiles")
      .update({
        email: input.email,
        full_name: "Login do Garcom",
        role: "GARCOM",
        status,
        restaurant_id: restaurantId,
      })
      .eq("id", userId);

    if (profileError) {
      throw new Error("Nao foi possivel atualizar o perfil do login do garcom.");
    }

    const { error: linkError } = await adminClient.from("restaurant_waiter_logins").upsert({
      restaurant_id: restaurantId,
      user_id: userId,
      email: input.email,
      status,
    });

    if (linkError) {
      throw new Error("Nao foi possivel vincular o login do garcom ao restaurante.");
    }

    return;
  }

  let createdUserId: string | null = null;

  try {
    const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
      email: input.email,
      password: input.password,
      email_confirm: true,
      user_metadata: {
        full_name: "Login do Garcom",
      },
      app_metadata: {
        role: "GARCOM",
      },
    });

    if (authError || !authData.user) {
      throw new Error(
        mapAuthApiError(authError, "Nao foi possivel criar o login do garcom."),
      );
    }

    createdUserId = authData.user.id;

    const { error: profileError } = await adminClient.from("profiles").insert({
      id: authData.user.id,
      email: input.email,
      full_name: "Login do Garcom",
      role: "GARCOM",
      status: "ACTIVE",
      restaurant_id: restaurantId,
    });

    if (profileError) {
      throw new Error("Nao foi possivel criar o perfil do login do garcom.");
    }

    const { error: loginError } = await adminClient.from("restaurant_waiter_logins").insert({
      restaurant_id: restaurantId,
      user_id: authData.user.id,
      email: input.email,
      status: "ACTIVE",
    });

    if (loginError) {
      throw new Error("Nao foi possivel salvar o vinculo do login do garcom.");
    }
  } catch (error) {
    if (createdUserId) {
      await adminClient.auth.admin.deleteUser(createdUserId);
    }

    throw error;
  }
}

function normalizePublicOrderItems(input: PublicOrderSubmissionInput["items"]) {
  const groupedItems = new Map<string, number>();

  for (const item of input) {
    groupedItems.set(item.menuItemId, (groupedItems.get(item.menuItemId) ?? 0) + item.quantity);
  }

  return Array.from(groupedItems.entries()).map(([menuItemId, quantity]) => ({
    menuItemId,
    quantity,
  }));
}

export async function submitPublicOrder(input: PublicOrderSubmissionInput) {
  const adminClient = createAdminClient();
  const table = await getRestaurantTableById(input.restaurantId, input.tableId);

  if (!table) {
    throw new Error("A mesa informada nao existe neste restaurante.");
  }

  const normalizedItems = normalizePublicOrderItems(input.items);
  const menuItems = await listMenuItemsByIds(
    input.restaurantId,
    normalizedItems.map((item) => item.menuItemId).join("|"),
  );
  const menuItemsById = new Map(menuItems.map((item) => [item.id, item]));

  if (menuItems.length !== normalizedItems.length) {
    throw new Error("Um ou mais itens do pedido nao existem mais neste cardapio.");
  }

  for (const item of menuItems) {
    if (item.status !== "ACTIVE") {
      throw new Error(`O item "${item.name}" nao esta mais disponivel.`);
    }
  }

  const { tab, created } = await getOrCreateOpenRestaurantTab(input.restaurantId, input.tableId);
  let createdOrderId: string | null = null;

  try {
    const totalCents = normalizedItems.reduce((accumulator, item) => {
      const menuItem = menuItemsById.get(item.menuItemId);

      if (!menuItem) {
        return accumulator;
      }

      return accumulator + menuItem.price_cents * item.quantity;
    }, 0);

    const { data: order, error: orderError } = await adminClient
      .from("orders")
      .insert({
        tab_id: tab.id,
        restaurant_id: input.restaurantId,
        table_id: input.tableId,
        assigned_waiter_id: table.assigned_waiter_id,
        status: "PENDENTE",
        total_cents: totalCents,
      })
      .select(
        "id, tab_id, restaurant_id, table_id, assigned_waiter_id, handled_by_waiter_id, status, total_cents, created_at, acknowledged_at, resolved_at",
      )
      .single<OrderRow>();

    if (orderError || !order) {
      throw new Error("Nao foi possivel criar o pedido.");
    }

    createdOrderId = order.id;

    const orderItemsPayload = normalizedItems.map((item) => {
      const menuItem = menuItemsById.get(item.menuItemId);

      if (!menuItem) {
        throw new Error("Falha ao montar os itens do pedido.");
      }

      return {
        order_id: order.id,
        menu_item_id: menuItem.id,
        quantity: item.quantity,
        item_name_snapshot: menuItem.name,
        item_price_cents_snapshot: menuItem.price_cents,
      };
    });

    const { error: orderItemsError } = await adminClient
      .from("order_items")
      .insert(orderItemsPayload);

    if (orderItemsError) {
      throw new Error("Nao foi possivel salvar os itens do pedido.");
    }

    const tabTotalCents = await recalculateRestaurantTabTotal(tab.id);

    return {
      orderId: order.id,
      tabId: tab.id,
      tableId: table.id,
      tableNumber: table.table_number,
      orderTotalCents: totalCents,
      orderTotalLabel: formatPriceInCents(totalCents),
      tabTotalCents,
      tabTotalLabel: formatPriceInCents(tabTotalCents),
      createdNewTab: created,
    };
  } catch (error) {
    if (createdOrderId) {
      await adminClient.from("orders").delete().eq("id", createdOrderId);
    }

    if (created) {
      const refreshedTab = await findOpenRestaurantTab(input.restaurantId, input.tableId);

      if (refreshedTab?.id === tab.id) {
        const { data: remainingOrders } = await adminClient
          .from("orders")
          .select("id")
          .eq("tab_id", tab.id)
          .limit(1);

        if ((remainingOrders ?? []).length === 0) {
          await adminClient.from("restaurant_tabs").delete().eq("id", tab.id);
        }
      }
    }

    throw error;
  }
}

export async function createPublicServiceRequest(input: PublicServiceRequestInput) {
  const adminClient = createAdminClient();
  const table = await getRestaurantTableById(input.restaurantId, input.tableId);

  if (!table) {
    throw new Error("A mesa informada nao existe neste restaurante.");
  }

  const { data, error } = await adminClient
    .from("service_requests")
    .insert({
      restaurant_id: input.restaurantId,
      table_id: input.tableId,
      assigned_waiter_id: table.assigned_waiter_id,
      type: input.type,
      status: "PENDENTE",
    })
    .select(
      "id, restaurant_id, table_id, assigned_waiter_id, handled_by_waiter_id, type, status, created_at, acknowledged_at, resolved_at",
    )
    .single<ServiceRequestRow>();

  if (error || !data) {
    throw new Error("Nao foi possivel registrar a solicitacao.");
  }

  return {
    requestId: data.id,
    tableId: table.id,
    tableNumber: table.table_number,
    type: data.type,
  };
}

export async function getWaiterDashboardView(
  restaurantId: string,
  selectedWaiterId: string | null,
): Promise<WaiterDashboardView> {
  const [restaurant, waiters, tables, tabs, orders, serviceRequests] = await Promise.all([
    getRestaurantById(restaurantId),
    listRestaurantWaiters(restaurantId),
    listRestaurantTables(restaurantId),
    listRestaurantTabs(restaurantId),
    listRestaurantOrders(restaurantId),
    listServiceRequests(restaurantId),
  ]);

  const orderItems = await listOrderItems(orders.map((order) => order.id));
  const orderItemsByOrderId = new Map<string, OrderItemRow[]>();

  for (const item of orderItems) {
    const itemsForOrder = orderItemsByOrderId.get(item.order_id) ?? [];
    itemsForOrder.push(item);
    orderItemsByOrderId.set(item.order_id, itemsForOrder);
  }

  const waitersById = new Map(waiters.map((waiter) => [waiter.id, waiter]));
  const tablesById = new Map(
    tables.map((table) => [
      table.id,
      {
        id: table.id,
        tableNumber: table.table_number,
        assignedWaiterId: table.assigned_waiter_id,
        assignedWaiterName: unwrapAssignedWaiter(table.assigned_waiter)?.name ?? null,
      },
    ]),
  );
  const tabsById = new Map(tabs.map((tab) => [tab.id, tab]));

  const queue: WaiterQueueEventView[] = [];

  for (const order of orders) {
    const table = tablesById.get(order.table_id);

    if (!table) {
      continue;
    }

    const assignedWaiterName = order.assigned_waiter_id
      ? waitersById.get(order.assigned_waiter_id)?.name ?? table.assignedWaiterName
      : null;
    const handledByWaiterName = order.handled_by_waiter_id
      ? waitersById.get(order.handled_by_waiter_id)?.name ?? null
      : null;
    const orderItemsView = (orderItemsByOrderId.get(order.id) ?? []).map((item) => ({
      id: item.id,
      menuItemId: item.menu_item_id,
      name: item.item_name_snapshot,
      quantity: item.quantity,
      unitPriceCents: item.item_price_cents_snapshot,
      unitPriceLabel: formatPriceInCents(item.item_price_cents_snapshot),
      lineTotalLabel: formatPriceInCents(item.item_price_cents_snapshot * item.quantity),
    }));

    queue.push({
      id: order.id,
      eventKind: "ORDER",
      status: order.status,
      createdAt: order.created_at,
      acknowledgedAt: order.acknowledged_at,
      resolvedAt: order.resolved_at,
      tableId: table.id,
      tableNumber: table.tableNumber,
      assignedWaiterId: order.assigned_waiter_id,
      assignedWaiterName,
      ownership: buildWaiterQueueOwnership(
        selectedWaiterId,
        order.assigned_waiter_id,
        assignedWaiterName,
      ),
      title: `Novo pedido - mesa ${table.tableNumber}`,
      summary: `${orderItemsView.length} item(ns) - total ${formatPriceInCents(order.total_cents)}`,
      detail: {
        orderId: order.id,
        tabId: order.tab_id,
        status: order.status,
        createdAt: order.created_at,
        acknowledgedAt: order.acknowledged_at,
        resolvedAt: order.resolved_at,
        totalCents: order.total_cents,
        totalLabel: formatPriceInCents(order.total_cents),
        handledByWaiterName,
        items: orderItemsView,
      },
    });
  }

  for (const request of serviceRequests) {
    const table = tablesById.get(request.table_id);

    if (!table) {
      continue;
    }

    const assignedWaiterName = request.assigned_waiter_id
      ? waitersById.get(request.assigned_waiter_id)?.name ?? table.assignedWaiterName
      : null;
    const handledByWaiterName = request.handled_by_waiter_id
      ? waitersById.get(request.handled_by_waiter_id)?.name ?? null
      : null;
    const matchingTab = tabs.find(
      (tab) => tab.table_id === request.table_id && tab.status === "ABERTA",
    );
    const openTab =
      request.type === "PEDIR_CONTA" && matchingTab
        ? buildOpenTabView(matchingTab, table, orders, orderItemsByOrderId)
        : null;

    queue.push({
      id: request.id,
      eventKind: "SERVICE_REQUEST",
      status: request.status,
      createdAt: request.created_at,
      acknowledgedAt: request.acknowledged_at,
      resolvedAt: request.resolved_at,
      tableId: table.id,
      tableNumber: table.tableNumber,
      assignedWaiterId: request.assigned_waiter_id,
      assignedWaiterName,
      ownership: buildWaiterQueueOwnership(
        selectedWaiterId,
        request.assigned_waiter_id,
        assignedWaiterName,
      ),
      title:
        request.type === "PEDIR_CONTA"
          ? `Pedido de conta - mesa ${table.tableNumber}`
          : `Chamar garcom - mesa ${table.tableNumber}`,
      summary:
        request.type === "PEDIR_CONTA"
          ? openTab
            ? `Comanda aberta em ${openTab.totalLabel}`
            : "Cliente pediu o fechamento da conta."
          : "Cliente solicitou atendimento na mesa.",
      detail: {
        requestId: request.id,
        requestType: request.type,
        status: request.status,
        createdAt: request.created_at,
        acknowledgedAt: request.acknowledged_at,
        resolvedAt: request.resolved_at,
        handledByWaiterName,
        openTab,
      },
    });
  }

  queue.sort((left, right) => {
    const statusRank = getOperationalStatusRank(left.status) - getOperationalStatusRank(right.status);

    if (statusRank !== 0) {
      return statusRank;
    }

    return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
  });

  return {
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    waiters: waiters.map((waiter) => ({
      id: waiter.id,
      name: waiter.name,
    })),
    selectedWaiterId,
    selectedWaiterName: selectedWaiterId
      ? waitersById.get(selectedWaiterId)?.name ?? null
      : null,
    queue,
  };
}

export async function updateOperationalEventStatus(
  restaurantId: string,
  selectedWaiterId: string,
  input: UpdateOperationalEventStatusInput,
) {
  const adminClient = createAdminClient();
  const now = new Date().toISOString();

  if (input.eventKind === "ORDER") {
    const { data: order, error: orderError } = await adminClient
      .from("orders")
      .select(
        "id, restaurant_id, status, acknowledged_at, resolved_at, handled_by_waiter_id",
      )
      .eq("restaurant_id", restaurantId)
      .eq("id", input.eventId)
      .maybeSingle<{
        id: string;
        restaurant_id: string;
        status: OperationalEventStatus;
        acknowledged_at: string | null;
        resolved_at: string | null;
        handled_by_waiter_id: string | null;
      }>();

    if (orderError || !order) {
      throw new Error("Pedido nao encontrado.");
    }

    const payload: {
      status: OperationalEventStatus;
      acknowledged_at?: string | null;
      resolved_at?: string | null;
      handled_by_waiter_id?: string | null;
    } = {
      status: input.nextStatus,
      handled_by_waiter_id: selectedWaiterId,
    };

    if (input.nextStatus === "EM_ATENDIMENTO") {
      payload.acknowledged_at = order.acknowledged_at ?? now;
      payload.resolved_at = null;
    }

    if (input.nextStatus === "RESOLVIDO") {
      payload.acknowledged_at = order.acknowledged_at ?? now;
      payload.resolved_at = now;
    }

    const { error: updateError } = await adminClient
      .from("orders")
      .update(payload)
      .eq("id", input.eventId)
      .eq("restaurant_id", restaurantId);

    if (updateError) {
      throw new Error("Nao foi possivel atualizar o pedido.");
    }

    return;
  }

  const { data: request, error: requestError } = await adminClient
    .from("service_requests")
    .select(
      "id, restaurant_id, table_id, type, status, acknowledged_at, resolved_at, handled_by_waiter_id",
    )
    .eq("restaurant_id", restaurantId)
    .eq("id", input.eventId)
    .maybeSingle<{
      id: string;
      restaurant_id: string;
      table_id: string;
      type: ServiceRequestType;
      status: OperationalEventStatus;
      acknowledged_at: string | null;
      resolved_at: string | null;
      handled_by_waiter_id: string | null;
    }>();

  if (requestError || !request) {
    throw new Error("Solicitacao nao encontrada.");
  }

  const payload: {
    status: OperationalEventStatus;
    acknowledged_at?: string | null;
    resolved_at?: string | null;
    handled_by_waiter_id?: string | null;
  } = {
    status: input.nextStatus,
    handled_by_waiter_id: selectedWaiterId,
  };

  if (input.nextStatus === "EM_ATENDIMENTO") {
    payload.acknowledged_at = request.acknowledged_at ?? now;
    payload.resolved_at = null;
  }

  if (input.nextStatus === "RESOLVIDO") {
    payload.acknowledged_at = request.acknowledged_at ?? now;
    payload.resolved_at = now;
  }

  const { error: updateError } = await adminClient
    .from("service_requests")
    .update(payload)
    .eq("id", input.eventId)
    .eq("restaurant_id", restaurantId);

  if (updateError) {
    throw new Error("Nao foi possivel atualizar a solicitacao.");
  }

  if (input.nextStatus === "RESOLVIDO" && request.type === "PEDIR_CONTA") {
    const { error: closeTabError } = await adminClient
      .from("restaurant_tabs")
      .update({
        status: "FECHADA",
        closed_at: now,
      })
      .eq("restaurant_id", restaurantId)
      .eq("table_id", request.table_id)
      .eq("status", "ABERTA");

    if (closeTabError) {
      throw new Error("Nao foi possivel fechar a comanda da mesa.");
    }
  }
}

async function upsertCategory(
  restaurantId: string,
  category: SaveRestaurantMenuPayload["categories"][number],
  sortOrder: number,
) {
  const adminClient = createAdminClient();

  if (category.id.match(/^[0-9a-f-]{36}$/i)) {
    const { error } = await adminClient
      .from("menu_categories")
      .update({
        name: category.name,
        status: category.status,
        sort_order: sortOrder,
      })
      .eq("id", category.id)
      .eq("restaurant_id", restaurantId);

    if (error) {
      throw new Error("Não foi possível atualizar uma categoria do cardápio.");
    }

    return category.id;
  }

  const { data, error } = await adminClient
    .from("menu_categories")
    .insert({
      restaurant_id: restaurantId,
      name: category.name,
      status: category.status,
      sort_order: sortOrder,
    })
    .select("id")
    .single<{ id: string }>();

  if (error || !data) {
    throw new Error("Não foi possível criar uma nova categoria.");
  }

  return data.id;
}

async function upsertItem(
  restaurantId: string,
  persistedCategoryId: string,
  item: SaveRestaurantMenuPayload["categories"][number]["items"][number],
  sortOrder: number,
  uploadedImage: { url: string; path: string } | null,
  existingItem: MenuItemRow | null,
) {
  const adminClient = createAdminClient();
  const imageUrl = uploadedImage?.url ?? existingItem?.image_url ?? item.imageUrl;
  const imagePath = uploadedImage?.path ?? existingItem?.image_path ?? item.imagePath;

  if (!imageUrl || !imagePath) {
    throw new Error(`O item "${item.name}" precisa ter uma foto.`);
  }

  const payload = {
    restaurant_id: restaurantId,
    category_id: persistedCategoryId,
    name: item.name,
    description: item.description,
    price_cents: parsePriceInputToCents(item.priceInput),
    image_url: imageUrl,
    image_path: imagePath,
    status: item.status,
    sort_order: sortOrder,
  };

  if (existingItem) {
    const { error } = await adminClient
      .from("menu_items")
      .update(payload)
      .eq("id", existingItem.id)
      .eq("restaurant_id", restaurantId);

    if (error) {
      throw new Error(`Não foi possível atualizar o item "${item.name}".`);
    }

    return existingItem.id;
  }

  const { error } = await adminClient.from("menu_items").insert(payload);

  if (error) {
    throw new Error(`Não foi possível criar o item "${item.name}".`);
  }

  return item.id;
}

export async function saveRestaurantMenuDraft(
  restaurantId: string,
  payload: SaveRestaurantMenuPayload,
  files: {
    coverImage: File | null;
    itemImages: Map<string, File>;
  },
) {
  const adminClient = createAdminClient();
  const existingView = await getRestaurantMenuEditorView(restaurantId);
  const existingCategories = new Map(
    existingView.categories.map((category) => [category.id, category]),
  );
  const existingItems = new Map(
    existingView.categories.flatMap((category) =>
      category.items.map((item) => [item.id, item] as const),
    ),
  );

  const newUploadedPaths: string[] = [];
  const oldPathsToDeleteAfterSuccess: string[] = [];

  try {
    let nextCover = {
      url: existingView.coverImageUrl,
      path: existingView.coverImagePath,
    };

    if (files.coverImage) {
      ensureValidImageFile(files.coverImage, "Capa do restaurante");
      const uploadedCover = await uploadRestaurantAssetRobust(
        buildCoverAssetPath(restaurantId, files.coverImage.name),
        files.coverImage,
      );

      newUploadedPaths.push(uploadedCover.path);
      if (existingView.coverImagePath) {
        oldPathsToDeleteAfterSuccess.push(existingView.coverImagePath);
      }
      nextCover = uploadedCover;
    }

    const categoryIdMap = new Map<string, string>();

    for (const [categoryIndex, category] of payload.categories.entries()) {
      const persistedCategoryId = await upsertCategory(
        restaurantId,
        category,
        categoryIndex,
      );
      categoryIdMap.set(category.id, persistedCategoryId);
    }

    for (const category of payload.categories) {
      const persistedCategoryId = categoryIdMap.get(category.id);

      if (!persistedCategoryId) {
        throw new Error("Falha ao reconciliar as categorias do cardápio.");
      }

      for (const [itemIndex, item] of category.items.entries()) {
        const selectedFile = files.itemImages.get(item.id) ?? null;
        const currentItem = existingItems.get(item.id) ?? null;
        let uploadedImage: { url: string; path: string } | null = null;

        if (selectedFile) {
          ensureValidImageFile(selectedFile, `Imagem do item "${item.name}"`);
          uploadedImage = await uploadRestaurantAssetRobust(
            buildItemAssetPath(restaurantId, item.id, selectedFile.name),
            selectedFile,
          );
          newUploadedPaths.push(uploadedImage.path);

          if (currentItem?.imagePath) {
            oldPathsToDeleteAfterSuccess.push(currentItem.imagePath);
          }
        }

        await upsertItem(
          restaurantId,
          persistedCategoryId,
          item,
          itemIndex,
          uploadedImage,
          currentItem
            ? {
                id: currentItem.id,
                restaurant_id: restaurantId,
                category_id: currentItem.categoryId,
                name: currentItem.name,
                description: currentItem.description,
                price_cents: currentItem.priceCents,
                image_url: currentItem.imageUrl,
                image_path: currentItem.imagePath,
                status: currentItem.status,
                sort_order: currentItem.sortOrder,
              }
            : null,
        );
      }
    }

    for (const itemId of payload.deletedItemIds) {
      const currentItem = existingItems.get(itemId);

      if (!currentItem) {
        continue;
      }

      const { error } = await adminClient
        .from("menu_items")
        .delete()
        .eq("id", itemId)
        .eq("restaurant_id", restaurantId);

      if (error) {
        throw new Error(`Não foi possível excluir o item "${currentItem.name}".`);
      }

      if (currentItem.imagePath) {
        oldPathsToDeleteAfterSuccess.push(currentItem.imagePath);
      }
    }

    for (const categoryId of payload.deletedCategoryIds) {
      const currentCategory = existingCategories.get(categoryId);

      if (!currentCategory) {
        continue;
      }

      const { count, error: countError } = await adminClient
        .from("menu_items")
        .select("id", { count: "exact", head: true })
        .eq("restaurant_id", restaurantId)
        .eq("category_id", categoryId);

      if (countError) {
        throw new Error(
          `Não foi possível validar se a categoria "${currentCategory.name}" ainda possui itens.`,
        );
      }

      if ((count ?? 0) > 0) {
        throw new Error(
          `A categoria "${currentCategory.name}" ainda possui itens vinculados.`,
        );
      }

      const { error } = await adminClient
        .from("menu_categories")
        .delete()
        .eq("id", categoryId)
        .eq("restaurant_id", restaurantId);

      if (error) {
        throw new Error(
          `Não foi possível excluir a categoria "${currentCategory.name}".`,
        );
      }
    }

    const { error: restaurantError } = await adminClient
      .from("restaurants")
      .update({
        name: payload.restaurantName,
        public_description: payload.publicDescription,
        cover_image_url: nextCover.url,
        cover_image_path: nextCover.path,
        primary_color: payload.primaryColor,
        secondary_color: payload.secondaryColor,
      })
      .eq("id", restaurantId);

    if (restaurantError) {
      throw new Error("Não foi possível salvar a aparência do cardápio.");
    }

    await deleteRestaurantAssets(oldPathsToDeleteAfterSuccess);
  } catch (error) {
    await deleteRestaurantAssets(newUploadedPaths);
    throw error;
  }
}
