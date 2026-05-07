import assert from "node:assert/strict";
import test from "node:test";

import {
  buildWaiterQueueOwnership,
  getOperationalStatusRank,
  getRestaurantTableStorageKey,
} from "../lib/restaurant/utils.ts";

test("getOperationalStatusRank sorts pending before in progress and resolved", () => {
  assert.equal(getOperationalStatusRank("PENDENTE"), 0);
  assert.equal(getOperationalStatusRank("EM_ATENDIMENTO"), 1);
  assert.equal(getOperationalStatusRank("RESOLVIDO"), 2);
});

test("buildWaiterQueueOwnership marks the selected waiter table", () => {
  assert.deepEqual(
    buildWaiterQueueOwnership("waiter-1", "waiter-1", "Joao"),
    {
      kind: "SUA_MESA",
      label: "Sua mesa",
    },
  );
});

test("buildWaiterQueueOwnership falls back to general queue without waiter", () => {
  assert.deepEqual(buildWaiterQueueOwnership("waiter-1", null, null), {
    kind: "FILA_GERAL",
    label: "Fila geral",
  });
});

test("buildWaiterQueueOwnership labels events from another waiter", () => {
  assert.deepEqual(
    buildWaiterQueueOwnership("waiter-1", "waiter-2", "Mariana"),
    {
      kind: "OUTRO_GARCOM",
      label: "Outro garcom: Mariana",
    },
  );
});

test("getRestaurantTableStorageKey scopes the remembered table per restaurant", () => {
  assert.equal(
    getRestaurantTableStorageKey("restaurante-123"),
    "restaurant-table:restaurante-123",
  );
});
