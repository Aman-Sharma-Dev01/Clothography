/**
 * Migration: remove the stale unique `orderNumber_1` index on `orders`.
 *
 * Why this exists
 * ---------------
 * `orderNumber` is not a field on the Order schema and is never written by any
 * code path, yet the collection carried a non-sparse unique index on it. In a
 * unique index a missing field is stored as `null`, so the first order document
 * occupied `orderNumber: null` and every subsequent insert collided with it:
 *
 *   E11000 duplicate key error collection: <db>.orders
 *          index: orderNumber_1 dup key: { orderNumber: null }
 *
 * The script also adds a unique index on `trackingId`, which the app *does*
 * query (generateTrackingId loops on `orderModel.exists({ trackingId })`) and
 * which previously had no index at all, making every check a collection scan.
 *
 * Safe to run more than once.
 */
import mongoose from "mongoose";
import "dotenv/config";

const STALE_INDEX = "orderNumber_1";
const TRACKING_INDEX = "trackingId_1";

const run = async () => {
  await mongoose.connect(process.env.ATLAS_DB_URL);
  console.log("DB Connected");

  const orders = mongoose.connection.db.collection("orders");

  const before = await orders.indexes();
  console.log(
    "indexes before:",
    before.map((i) => i.name).join(", ")
  );

  if (before.some((i) => i.name === STALE_INDEX)) {
    await orders.dropIndex(STALE_INDEX);
    console.log(`dropped stale index ${STALE_INDEX}`);
  } else {
    console.log(`${STALE_INDEX} not present, nothing to drop`);
  }

  // Refuse to create the unique index if existing rows would violate it.
  const [nullish, dupes] = await Promise.all([
    orders.countDocuments({
      $or: [{ trackingId: { $exists: false } }, { trackingId: null }],
    }),
    orders
      .aggregate([
        { $group: { _id: "$trackingId", n: { $sum: 1 } } },
        { $match: { n: { $gt: 1 } } },
      ])
      .toArray(),
  ]);

  if (nullish > 0 || dupes.length > 0) {
    throw new Error(
      `Cannot add unique ${TRACKING_INDEX}: ${nullish} order(s) missing a trackingId, ` +
        `${dupes.length} duplicated value(s). Clean the data first.`
    );
  }

  const after = await orders.indexes();
  if (after.some((i) => i.name === TRACKING_INDEX)) {
    console.log(`${TRACKING_INDEX} already present`);
  } else {
    await orders.createIndex({ trackingId: 1 }, { unique: true, name: TRACKING_INDEX });
    console.log(`created unique index ${TRACKING_INDEX}`);
  }

  const final = await orders.indexes();
  console.log(
    "indexes after: ",
    final.map((i) => `${i.name}${i.unique ? " (unique)" : ""}`).join(", ")
  );

  await mongoose.disconnect();
  console.log("Migration complete.");
};

run().catch((error) => {
  console.error("Migration FAILED:", error.message);
  process.exit(1);
});
