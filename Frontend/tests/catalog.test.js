import assert from "node:assert/strict";
import test from "node:test";
import { availableSelection, availableStock, selectProducts } from "../src/assets/catalog.js";

const trousers = {
  _id: "2", name: "Pleated trousers", category: "Pants", price: 1000, discount: 10,
  tags: ["#Summer"], colors: ["Red", "Navy"], sizes: ["S", "M"], stock: 3,
  variantStock: [{ color: "Navy", size: "M", stock: 3 }],
};
const filters = { color: "none", size: "none", priceRange: "none" };
const criteria = { category: "Pants", search: "", tag: "summer", filters, sortBy: "none" };

test("catalog combines campaign, search, discounted price and buyable variant", () => {
  const query = { ...criteria, search: "PLEATED", filters: { color: "navy", size: "m", priceRange: "500-1000" } };
  assert.deepEqual(selectProducts([trousers], query), [trousers]);
  assert.deepEqual(selectProducts([trousers], { ...query, filters: { ...query.filters, size: "s" } }), []);
  assert.deepEqual(selectProducts([trousers], { ...query, filters: { ...query.filters, priceRange: "1000-1500" } }), []);
});

test("product and bag agree on the first available variant and quantity limit", () => {
  assert.deepEqual(availableSelection(trousers, { color: "Red", size: "S", quantity: 8 }),
    { color: "Navy", size: "M", quantity: 3 });
  assert.equal(availableStock(trousers, "Red", "M"), 0);
});

test("legacy size-only and flat inventory still support checkout", () => {
  const legacy = { ...trousers, variantStock: [], sizeStock: [{ size: "S", stock: 1 }] };
  assert.equal(availableStock(legacy, "Red", "M"), 0);
  assert.equal(availableStock(legacy, "Red", "S"), 1);
  assert.equal(availableStock({ ...legacy, sizeStock: [] }, "Red", "M"), 3);
});
