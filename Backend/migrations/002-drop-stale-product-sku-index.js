/**
 * Remove stale unique indexes from products.
 *
 * SKU and seoSlug are no longer part of the Product schema. Non-sparse unique
 * indexes on removed fields treat every new product as null and reject the
 * second product.
 */
import mongoose from "mongoose";
import "dotenv/config";

const STALE_INDEXES = ["sku_1", "seoSlug_1"];

const run = async () => {
  await mongoose.connect(process.env.ATLAS_DB_URL);
  const products = mongoose.connection.db.collection("products");
  const indexes = await products.indexes();

  for (const staleIndex of STALE_INDEXES) {
    if (indexes.some((index) => index.name === staleIndex)) {
      await products.dropIndex(staleIndex);
      console.log(`dropped stale index ${staleIndex}`);
    } else {
      console.log(`${staleIndex} not present, nothing to drop`);
    }
  }

  await mongoose.disconnect();
};

run().catch((error) => {
  console.error("Product index migration failed:", error.message);
  process.exitCode = 1;
});