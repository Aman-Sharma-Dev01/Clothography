import authenticateToken from "../middlewares/authentication.js";
import authorizeAdmin from "../middlewares/authorizeAdmin.js";
import wrapAsync from "../middlewares/wrapAsync.js";
import express from "express";
import {
  addProduct,
  updateProduct,
  removeProduct,
  listAllProducts,
  getProductsCount,
  getRevenue,
  addProductReview,
  deleteProductReview,
} from "../controllers/productControllers.js";

const productRouter = express.Router();

// upload image to cloud
import multer from "multer";
import { storage } from "../configs/cloud.js";

// `any()` rather than `array()`: colour images arrive under dynamic field
// names (`colorImages__<index>`) because the admin picks the colours, so the
// set of fields is not known until after the multipart body is parsed.
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB, matches the UI copy

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_BYTES,
    // 5 gallery images + up to 5 colours x 5 images each.
    files: 30,
  },
});

productRouter.post(
  "/add",
  wrapAsync(authorizeAdmin),
  upload.any(),
  wrapAsync(addProduct)
); // Needs to be Admin
productRouter.put(
  "/edit",
  wrapAsync(authorizeAdmin),
  upload.any(),
  wrapAsync(updateProduct)
); // Needs to be Admin
productRouter.post(
  "/remove",
  wrapAsync(authorizeAdmin),
  wrapAsync(removeProduct)
); // Needs to be Admin
productRouter.get("/list", wrapAsync(listAllProducts));
productRouter.get("/count", wrapAsync(getProductsCount));
productRouter.get("/revenue", wrapAsync(authorizeAdmin), wrapAsync(getRevenue)); // Needs to be admin
productRouter.post(
  "/review",
  wrapAsync(authenticateToken),
  wrapAsync(addProductReview)
);
productRouter.post(
  "/delete-review",
  wrapAsync(authorizeAdmin),
  wrapAsync(deleteProductReview)
);

export default productRouter;
