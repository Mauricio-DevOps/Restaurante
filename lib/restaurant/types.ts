import type { EntityStatus } from "@/lib/auth/types";

export const RESTAURANT_ASSETS_BUCKET = "restaurant-assets";

export const OPERATIONAL_EVENT_STATUSES = [
  "PENDENTE",
  "EM_ATENDIMENTO",
  "RESOLVIDO",
] as const;
export type OperationalEventStatus = (typeof OPERATIONAL_EVENT_STATUSES)[number];

export const SERVICE_REQUEST_TYPES = ["CHAMAR_GARCOM", "PEDIR_CONTA"] as const;
export type ServiceRequestType = (typeof SERVICE_REQUEST_TYPES)[number];

export const RESTAURANT_TAB_STATUSES = ["ABERTA", "FECHADA"] as const;
export type RestaurantTabStatus = (typeof RESTAURANT_TAB_STATUSES)[number];

export type RestaurantMenuItemView = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  priceCents: number;
  imageUrl: string | null;
  imagePath: string | null;
  status: EntityStatus;
  sortOrder: number;
};

export type RestaurantMenuCategoryView = {
  id: string;
  name: string;
  status: EntityStatus;
  sortOrder: number;
  items: RestaurantMenuItemView[];
};

export type RestaurantMenuEditorView = {
  restaurantId: string;
  restaurantName: string;
  restaurantSlug: string;
  restaurantStatus: EntityStatus;
  publicDescription: string | null;
  coverImageUrl: string | null;
  coverImagePath: string | null;
  primaryColor: string;
  secondaryColor: string;
  categories: RestaurantMenuCategoryView[];
};

export type MenuItemDraft = {
  id: string;
  name: string;
  description: string;
  priceInput: string;
  imageUrl: string | null;
  imagePath: string | null;
  status: EntityStatus;
};

export type MenuCategoryDraft = {
  id: string;
  name: string;
  status: EntityStatus;
  items: MenuItemDraft[];
};

export type RestaurantMenuDraft = {
  restaurantId: string;
  restaurantName: string;
  restaurantSlug: string;
  publicDescription: string;
  coverImageUrl: string | null;
  coverImagePath: string | null;
  primaryColor: string;
  secondaryColor: string;
  categories: MenuCategoryDraft[];
  deletedItemIds: string[];
  deletedCategoryIds: string[];
};

export type SaveRestaurantMenuPayload = {
  restaurantId: string;
  restaurantName: string;
  publicDescription: string | null;
  coverImageUrl: string | null;
  coverImagePath: string | null;
  primaryColor: string;
  secondaryColor: string;
  categories: Array<{
    id: string;
    name: string;
    status: EntityStatus;
    items: Array<{
      id: string;
      name: string;
      description: string;
      priceInput: string;
      imageUrl: string | null;
      imagePath: string | null;
      status: EntityStatus;
    }>;
  }>;
  deletedItemIds: string[];
  deletedCategoryIds: string[];
};

export type RestaurantMenuActionState = {
  status: "idle" | "success" | "error";
  message?: string;
};

export const initialRestaurantMenuActionState: RestaurantMenuActionState = {
  status: "idle",
};

export type RestaurantWaiter = {
  id: string;
  name: string;
};

export type RestaurantTable = {
  id: string;
  tableNumber: string;
  assignedWaiterId: string | null;
  assignedWaiterName: string | null;
};

export type RestaurantWaiterLoginSummary = {
  userId: string | null;
  email: string | null;
  status: EntityStatus | null;
};

export type RestaurantOperationsView = {
  restaurantId: string;
  restaurantName: string;
  waiters: RestaurantWaiter[];
  tables: RestaurantTable[];
  waiterLogin: RestaurantWaiterLoginSummary;
};

export type RestaurantWaiterDraft = {
  id: string;
  name: string;
};

export type RestaurantTableDraft = {
  id: string;
  tableNumber: string;
  assignedWaiterId: string | null;
};

export type RestaurantOperationsDraft = {
  restaurantId: string;
  waiters: RestaurantWaiterDraft[];
  tables: RestaurantTableDraft[];
};

export type SaveRestaurantOperationsInput = {
  restaurantId: string;
  waiters: RestaurantWaiterDraft[];
  tables: RestaurantTableDraft[];
};

export type SaveRestaurantWaiterLoginInput = {
  restaurantId: string;
  email: string;
  password: string;
};

export type RestaurantOperationsActionState = {
  status: "idle" | "success" | "error";
  message?: string;
};

export const initialRestaurantOperationsActionState: RestaurantOperationsActionState = {
  status: "idle",
};

export type RestaurantTableOption = {
  id: string;
  tableNumber: string;
};

export type PublicMenuItemView = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  priceCents: number;
  priceLabel: string;
  imageUrl: string | null;
};

export type PublicMenuCategoryView = {
  id: string;
  name: string;
  items: PublicMenuItemView[];
};

export type PublicRestaurantMenuView = {
  restaurantId: string;
  restaurantName: string;
  restaurantDescription: string | null;
  coverImageUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  categories: PublicMenuCategoryView[];
  tables: RestaurantTableOption[];
};

export type PublicCartItemInput = {
  menuItemId: string;
  quantity: number;
};

export type PublicOrderSubmissionInput = {
  restaurantId: string;
  tableId: string;
  items: PublicCartItemInput[];
};

export type PublicServiceRequestInput = {
  restaurantId: string;
  tableId: string;
  type: ServiceRequestType;
};

export type WaiterQueueOwnership =
  | {
      kind: "SUA_MESA";
      label: "Sua mesa";
    }
  | {
      kind: "FILA_GERAL";
      label: "Fila geral";
    }
  | {
      kind: "OUTRO_GARCOM";
      label: string;
    };

export type WaiterOrderDetailView = {
  orderId: string;
  tabId: string;
  status: OperationalEventStatus;
  createdAt: string;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
  totalCents: number;
  totalLabel: string;
  handledByWaiterName: string | null;
  items: Array<{
    id: string;
    menuItemId: string | null;
    name: string;
    quantity: number;
    unitPriceCents: number;
    unitPriceLabel: string;
    lineTotalLabel: string;
  }>;
};

export type OpenTabOrderView = {
  orderId: string;
  status: OperationalEventStatus;
  createdAt: string;
  totalLabel: string;
  items: Array<{
    id: string;
    name: string;
    quantity: number;
    lineTotalLabel: string;
  }>;
};

export type OpenTabView = {
  tabId: string;
  status: RestaurantTabStatus;
  tableId: string;
  tableNumber: string;
  openedAt: string;
  closedAt: string | null;
  totalCents: number;
  totalLabel: string;
  orders: OpenTabOrderView[];
};

export type WaiterServiceRequestDetailView = {
  requestId: string;
  requestType: ServiceRequestType;
  status: OperationalEventStatus;
  createdAt: string;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
  handledByWaiterName: string | null;
  openTab: OpenTabView | null;
};

export type WaiterQueueEventView =
  | {
      id: string;
      eventKind: "ORDER";
      status: OperationalEventStatus;
      createdAt: string;
      acknowledgedAt: string | null;
      resolvedAt: string | null;
      tableId: string;
      tableNumber: string;
      assignedWaiterId: string | null;
      assignedWaiterName: string | null;
      ownership: WaiterQueueOwnership;
      title: string;
      summary: string;
      detail: WaiterOrderDetailView;
    }
  | {
      id: string;
      eventKind: "SERVICE_REQUEST";
      status: OperationalEventStatus;
      createdAt: string;
      acknowledgedAt: string | null;
      resolvedAt: string | null;
      tableId: string;
      tableNumber: string;
      assignedWaiterId: string | null;
      assignedWaiterName: string | null;
      ownership: WaiterQueueOwnership;
      title: string;
      summary: string;
      detail: WaiterServiceRequestDetailView;
    };

export type WaiterDashboardView = {
  restaurantId: string;
  restaurantName: string;
  waiters: RestaurantWaiter[];
  selectedWaiterId: string | null;
  selectedWaiterName: string | null;
  queue: WaiterQueueEventView[];
};

export type UpdateOperationalEventStatusInput = {
  eventKind: "ORDER" | "SERVICE_REQUEST";
  eventId: string;
  nextStatus: OperationalEventStatus;
};
