import assert from "node:assert/strict";
import test from "node:test";

import {
  normalizeRestaurantOperationsInput,
  normalizeTableNumber,
  normalizeWaiterName,
} from "../lib/restaurant/operations-utils.ts";

test("normalizeWaiterName and normalizeTableNumber trim and collapse whitespace", () => {
  assert.equal(normalizeWaiterName("  Ana   Paula  "), "Ana Paula");
  assert.equal(normalizeTableNumber("  Mesa   10  "), "Mesa 10");
});

test("normalizeRestaurantOperationsInput normalizes values and preserves valid links", () => {
  const normalized = normalizeRestaurantOperationsInput({
    restaurantId: "11111111-1111-1111-1111-111111111111",
    waiters: [
      { id: "temp_waiter_1", name: "  Joao  " },
      { id: "temp_waiter_2", name: "Maria" },
    ],
    tables: [
      {
        id: "temp_table_1",
        tableNumber: "  01 ",
        assignedWaiterId: "temp_waiter_1",
      },
    ],
  });

  assert.deepEqual(normalized.waiters, [
    { id: "temp_waiter_1", name: "Joao" },
    { id: "temp_waiter_2", name: "Maria" },
  ]);
  assert.deepEqual(normalized.tables, [
    { id: "temp_table_1", tableNumber: "01", assignedWaiterId: "temp_waiter_1" },
  ]);
});

test("normalizeRestaurantOperationsInput rejects duplicate waiter names", () => {
  assert.throws(() =>
    normalizeRestaurantOperationsInput({
      restaurantId: "11111111-1111-1111-1111-111111111111",
      waiters: [
        { id: "temp_waiter_1", name: "Joao" },
        { id: "temp_waiter_2", name: " Joao " },
      ],
      tables: [],
    }),
  );
});

test("normalizeRestaurantOperationsInput rejects duplicate table numbers and invalid links", () => {
  assert.throws(() =>
    normalizeRestaurantOperationsInput({
      restaurantId: "11111111-1111-1111-1111-111111111111",
      waiters: [{ id: "temp_waiter_1", name: "Joao" }],
      tables: [
        { id: "temp_table_1", tableNumber: "1", assignedWaiterId: null },
        { id: "temp_table_2", tableNumber: " 1 ", assignedWaiterId: "temp_waiter_1" },
      ],
    }),
  );

  assert.throws(() =>
    normalizeRestaurantOperationsInput({
      restaurantId: "11111111-1111-1111-1111-111111111111",
      waiters: [{ id: "temp_waiter_1", name: "Joao" }],
      tables: [
        {
          id: "temp_table_1",
          tableNumber: "1",
          assignedWaiterId: "temp_waiter_inexistente",
        },
      ],
    }),
  );
});
