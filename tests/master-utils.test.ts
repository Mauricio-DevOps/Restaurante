import assert from "node:assert/strict";
import test from "node:test";

import {
  buildUniqueRestaurantSlug,
  slugifyRestaurantName,
} from "../lib/master/utils.ts";

test("slugify normalizes restaurant names", () => {
  assert.equal(slugifyRestaurantName("Bistrô da Praça"), "bistro-da-praca");
  assert.equal(slugifyRestaurantName("  Churrascaria 7!  "), "churrascaria-7");
});

test("slugify falls back when the name has no valid characters", () => {
  assert.equal(slugifyRestaurantName("###"), "restaurante");
});

test("buildUniqueRestaurantSlug returns the base slug when available", () => {
  assert.equal(
    buildUniqueRestaurantSlug("bistro-da-praca", ["outro-restaurante"]),
    "bistro-da-praca",
  );
});

test("buildUniqueRestaurantSlug increments numeric suffixes", () => {
  assert.equal(
    buildUniqueRestaurantSlug("bistro-da-praca", [
      "bistro-da-praca",
      "bistro-da-praca-2",
      "bistro-da-praca-3",
    ]),
    "bistro-da-praca-4",
  );
});

