import type {
  RestaurantOperationsDraft,
  RestaurantOperationsView,
  RestaurantTableDraft,
  RestaurantWaiterDraft,
  SaveRestaurantOperationsInput,
} from "@/lib/restaurant/types";

function normalizeWhitespace(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

export function normalizeWaiterName(name: string) {
  return normalizeWhitespace(name);
}

export function normalizeTableNumber(tableNumber: string) {
  return normalizeWhitespace(tableNumber);
}

export function mapOperationsViewToDraft(
  view: RestaurantOperationsView,
): RestaurantOperationsDraft {
  return {
    restaurantId: view.restaurantId,
    waiters: view.waiters.map((waiter) => ({
      id: waiter.id,
      name: waiter.name,
    })),
    tables: view.tables.map((table) => ({
      id: table.id,
      tableNumber: table.tableNumber,
      assignedWaiterId: table.assignedWaiterId,
    })),
  };
}

export function normalizeRestaurantOperationsInput(
  input: SaveRestaurantOperationsInput,
): SaveRestaurantOperationsInput {
  const waiters: RestaurantWaiterDraft[] = input.waiters.map((waiter) => ({
    ...waiter,
    name: normalizeWaiterName(waiter.name),
  }));

  const waitersById = new Set(waiters.map((waiter) => waiter.id));
  const tables: RestaurantTableDraft[] = input.tables.map((table) => ({
    ...table,
    tableNumber: normalizeTableNumber(table.tableNumber),
    assignedWaiterId: table.assignedWaiterId?.trim() || null,
  }));

  const waiterNames = new Set<string>();

  for (const waiter of waiters) {
    if (!waiter.name) {
      throw new Error("Todo garcom precisa ter um nome.");
    }

    if (waiterNames.has(waiter.name)) {
      throw new Error(`O garcom "${waiter.name}" foi informado mais de uma vez.`);
    }

    waiterNames.add(waiter.name);
  }

  const tableNumbers = new Set<string>();

  for (const table of tables) {
    if (!table.tableNumber) {
      throw new Error("Toda mesa precisa ter um numero.");
    }

    if (tableNumbers.has(table.tableNumber)) {
      throw new Error(`A mesa "${table.tableNumber}" foi informada mais de uma vez.`);
    }

    tableNumbers.add(table.tableNumber);

    if (table.assignedWaiterId && !waitersById.has(table.assignedWaiterId)) {
      throw new Error(`A mesa "${table.tableNumber}" referencia um garcom invalido.`);
    }
  }

  return {
    ...input,
    waiters,
    tables,
  };
}
