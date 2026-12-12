import { cloudinary } from "../configs/cloud.js";
import productModel from "../models/productModel.js";
import userModel from "../models/userModel.js";
import reviewModel from "../models/reviewModel.js";
import orderModel from "../models/orderModel.js";

const COLOR_IMAGE_FIELD_PREFIX = "colorImages__";

// Multipart fields arrive as strings; a missing field must not throw.
const parseMaybeJSON = (value, fallback) => {
  if (value === undefined || value === null || value === "") return fallback;
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

// Pairs uploaded files with the colours the admin picked. The UI cannot use a
// fixed multer field name because the set of colours is chosen at runtime, so
// each colour gets `colorImages__<index>`.
//   meta:  [{ color: "Red" }, { color: "Blue" }]
//   files: fieldname "colorImages__0", "colorImages__1", ...
const buildColorImages = (meta, files) => {
  const grouped = new Map();

  for (const file of files || []) {
    if (!file.fieldname?.startsWith(COLOR_IMAGE_FIELD_PREFIX)) continue;
    const index = Number(file.fieldname.slice(COLOR_IMAGE_FIELD_PREFIX.length));
    if (!Number.isInteger(index) || index < 0) continue;
    if (!grouped.has(index)) grouped.set(index, []);
    grouped.get(index).push({ url: file.path, filename: file.filename });
  }

  return meta
    .map((entry, index) => ({
      color: entry.color,
      images: grouped.get(index) || [],
    }))
    .filter((entry) => entry.images.length > 0);
};

// Collapses any number of entries per colour into exactly one, preserving the
// order of `colors`. Without this a colour that keeps an old photo *and* gains
// a new one would end up stored twice, and the product page `.find()` would
// keep returning only the older entry.
const mergeColorImages = (colorImages, colors) => {
  const byColor = new Map();

  for (const entry of colorImages || []) {
    if (!entry?.color) continue;
    const existing = byColor.get(entry.color) || [];
    const seen = new Set(existing.map((img) => img?._id?.toString()));
    const fresh = (entry.images || []).filter((img) => {
      const id = img?._id?.toString();
      if (id && seen.has(id)) return false;
      if (id) seen.add(id);
      return true;
    });
    if (existing.length > 0 || fresh.length > 0) {
      byColor.set(entry.color, [...existing, ...fresh]);
    }
  }

  // Order by the selected colours, then anything unexpected at the end so
  // nothing silently disappears.
  const ordered = colors.filter((color) => byColor.has(color));
  const extras = [...byColor.keys()].filter((color) => !colors.includes(color));
  return [...ordered, ...extras].map((color) => ({
    color,
    images: byColor.get(color),
  }));
};

// Every selected colour needs at least one photo, otherwise picking that
// swatch on the product page would show nothing.
const validateColorImages = (colors, colorImages) => {
  const missing = colors.filter(
    (color) =>
      !colorImages.some(
        (entry) => entry.color === color && (entry.images || []).length > 0
      )
  );
  return missing.length > 0
    ? `Please upload at least one image for: ${missing.join(", ")}.`
    : null;
};

// Newly uploaded files are already live in Cloudinary by the time validation
// runs, so a rejected save has to roll them back or they leak forever.
const destroyUploaded = async (entries) => {
  await Promise.all(
    (entries || [])
      .flatMap((entry) => entry.images || [])
      .map((img) => cloudinary.uploader.destroy(img.filename).catch(() => {}))
  );
};

const deriveStatus = (stock) => {
  const stockNumber = Number(stock);
  if (stockNumber === 0) return "Out of Stock";
  if (stockNumber > 0 && stockNumber <= 10) return "Low Stock";
  return "Active";
};

// Normalises the admin's per-size numbers into one entry per selected size and
// returns both the list and the total, which becomes `product.stock`.
//   input:  [{ size: "S", stock: 20 }, { size: "M", stock: 10 }]
const resolveSizeStock = (sizes, rawSizeStock) => {
  const provided = new Map(
    (Array.isArray(rawSizeStock) ? rawSizeStock : [])
      .map((entry) => [String(entry?.size), Number(entry?.stock)])
      .filter(([size, stock]) => size && Number.isFinite(stock) && stock >= 0)
  );

  const normalized = sizes.map((size) => ({
    size,
    stock: provided.has(size) ? provided.get(size) : 0,
  }));

  return {
    sizeStock: normalized,
    total: normalized.reduce((sum, entry) => sum + entry.stock, 0),
  };
};

// Guards the per-size payload the admin UI sends. The UI already validates, but
// the API must not trust it: a missing row silently became 0 in
// `resolveSizeStock`, which would wipe real inventory on save.
const validateSizeStock = (sizes, rawSizeStock) => {
  if (!Array.isArray(rawSizeStock) || rawSizeStock.length === 0) {
    return "Stock is required for every selected size.";
  }

  const bySize = new Map();
  for (const entry of rawSizeStock) {
    const size = String(entry?.size);
    const stock = Number(entry?.stock);
    if (!size || !Number.isInteger(stock) || stock < 0) {
      return "Stock must be a whole number of zero or more.";
    }
    bySize.set(size, stock);
  }

  const missing = sizes.filter((size) => !bySize.has(size));
  if (missing.length > 0) {
    return `Stock is required for: ${missing.join(", ")}.`;
  }

  const total = sizes.reduce((sum, size) => sum + bySize.get(size), 0);
  if (total === 0) {
    return "Total stock cannot be zero.";
  }

  return null;
};

// Reads units available for one size, falling back to null when the product
// does not track per-size stock at all (legacy rows).
const getSizeStock = (product, size) => {
  if (!Array.isArray(product?.sizeStock) || product.sizeStock.length === 0) {
    return null;
  }
  const entry = product.sizeStock.find((row) => row.size === size);
  return entry ? entry.stock : 0;
};

/* ---------------------------------------------------------------------------
 * Per-colour inventory (variantStock)
 *
 * variantStock is the source of truth when present: one row per
 * colour+size pair, so "red / M" can be sold out while "black / M" is not.
 * Products created before this field existed have an empty array and keep
 * using sizeStock, which preserves their old behaviour untouched.
 * ------------------------------------------------------------------------ */

// Expands the admin's variant payload into exactly one row per colour+size
// combination, so a pair the admin never sent becomes an explicit 0 instead of
// silently inheriting stock from another colour.
const resolveVariantStock = (colors, sizes, rawVariantStock) => {
  const provided = new Map();
  for (const entry of Array.isArray(rawVariantStock) ? rawVariantStock : []) {
    const color = String(entry?.color);
    const size = String(entry?.size);
    const stock = Number(entry?.stock);
    if (!color || !size || !Number.isFinite(stock) || stock < 0) continue;
    provided.set(`${color}::${size}`, Math.trunc(stock));
  }

  const normalized = [];
  for (const color of colors) {
    for (const size of sizes) {
      normalized.push({
        color,
        size,
        stock: provided.get(`${color}::${size}`) ?? 0,
      });
    }
  }

  return {
    variantStock: normalized,
    sizeStock: sizes.map((size) => ({
      size,
      stock: normalized
        .filter((row) => row.size === size)
        .reduce((sum, row) => sum + row.stock, 0),
    })),
    total: normalized.reduce((sum, row) => sum + row.stock, 0),
  };
};

// Same guard as `validateSizeStock`, one level deeper. A missing colour+size
// pair would become 0 in `resolveVariantStock` and quietly drop real units.
const validateVariantStock = (colors, sizes, rawVariantStock) => {
  if (!Array.isArray(rawVariantStock) || rawVariantStock.length === 0) {
    return "Stock is required for every colour and size.";
  }

  const seen = new Set();
  for (const entry of rawVariantStock) {
    const color = String(entry?.color);
    const size = String(entry?.size);
    const stock = Number(entry?.stock);
    if (!color || !size || !Number.isInteger(stock) || stock < 0) {
      return "Stock must be a whole number of zero or more.";
    }
    seen.add(`${color}::${size}`);
  }

  const missing = [];
  for (const color of colors) {
    for (const size of sizes) {
      if (!seen.has(`${color}::${size}`)) missing.push(`${color} / ${size}`);
    }
  }
  if (missing.length > 0) {
    return `Stock is required for: ${missing.join(", ")}.`;
  }

  const total = rawVariantStock.reduce((sum, entry) => sum + Number(entry.stock), 0);
  if (total === 0) {
    return "Total stock cannot be zero.";
  }

  return null;
};

// Units for one colour+size. Returns null when the product has no per-colour
// inventory yet, which tells callers to fall back to size-level stock.
const getVariantStock = (product, color, size) => {
  if (!Array.isArray(product?.variantStock) || product.variantStock.length === 0) {
    return null;
  }
  const entry = product.variantStock.find(
    (row) => row.color === color && row.size === size
  );
  return entry ? entry.stock : 0;
};

// Availability for a colour+size pair, honouring the legacy fallback so old
// products keep selling exactly as they did before variantStock existed.
const getColorSizeStock = (product, color, size) => {
  const variant = getVariantStock(product, color, size);
  if (variant !== null) return variant;
  return getSizeStock(product, size);
};

const addProduct = async (req, res) => {
  const {
    name,
    description,
    category,
    price,
    colors,
    sizes,
    features,
    discount,
    tags,
    margin,
  } = req.body;

  const parsedColors = parseMaybeJSON(colors, []);
  const parsedSizes = parseMaybeJSON(sizes, []);
  const parsedFeatures = parseMaybeJSON(features, []);
  const parsedTags = parseMaybeJSON(tags, []);
  const colorImagesMeta = parseMaybeJSON(req.body.colorImagesMeta, []);

  const files = req.files || [];
  const imagesData = files
    .filter((file) => file.fieldname === "images")
    .map((currFile) => ({ url: currFile.path, filename: currFile.filename }));

  const colorImages = mergeColorImages(
    buildColorImages(colorImagesMeta, files),
    parsedColors
  );

  // Rolls back every file this request uploaded. multer already pushed them to
  // Cloudinary, so any early return after this point must call this or the
  // files are orphaned.
  const rollbackUploads = async () => {
    await destroyUploaded(colorImages);
    await Promise.all(
      imagesData.map((img) =>
        cloudinary.uploader.destroy(img.filename).catch(() => {})
      )
    );
  };

  if (
    !name ||
    !description ||
    !category ||
    parsedColors.length === 0 ||
    parsedSizes.length === 0 ||
    parsedFeatures.length === 0 ||
    parsedTags.length === 0
  ) {
    await rollbackUploads();
    return res.json({ success: false, message: "Something went wrong" });
  }

  const colorImagesError = validateColorImages(parsedColors, colorImages);
  if (colorImagesError) {
    // No product is created, so every already-uploaded file would be orphaned
    // in Cloudinary unless they are cleaned up here.
    await rollbackUploads();
    return res.json({ success: false, message: colorImagesError });
  }

  const rawVariantStock = parseMaybeJSON(req.body.variantStock, []);
  const variantStockError = validateVariantStock(
    parsedColors,
    parsedSizes,
    rawVariantStock
  );
  if (variantStockError) {
    await rollbackUploads();
    return res.json({ success: false, message: variantStockError });
  }

  const { variantStock, sizeStock, total: totalStock } = resolveVariantStock(
    parsedColors,
    parsedSizes,
    rawVariantStock
  );
  const status = deriveStatus(totalStock);

  try {
    const newProduct = new productModel({
      name: name,
      description: description,
      price: price,
      category: category,
      discount: discount,
      tags: parsedTags,
      colors: parsedColors,
      sizes: parsedSizes,
      features: parsedFeatures,
      variantStock,
      sizeStock,
      stock: totalStock,
      margin: margin,
      status: status,
      images: imagesData,
      colorImages: colorImages,
    });

    await newProduct.save();
    return res.json({
      success: true,
      message: "Product added successfully.",
      product: newProduct,
    });
  } catch (error) {
    console.error("Failed to add product:", error);
    // The document was never stored, so roll the uploads back.
    await rollbackUploads();
    return res.json({
      success: false,
      message:
        error?.name === "ValidationError"
          ? Object.values(error.errors)
              .map((validationError) => validationError.message)
              .join(" ")
          : error?.message || "Something went wrong while adding the product.",
    });
  }
};

const updateProduct = async (req, res) => {
  const {
    id,
    name,
    description,
    category,
    price,
    colors,
    sizes,
    features,
    discount,
    tags,
    margin,
    sale,
    profit,
    existingImages,
  } = req.body;

  let product = await productModel.findById(id);

  if (!product) {
    return res.json({ success: false, message: "Product not found!" });
  }

  const parsedColors = parseMaybeJSON(colors, []);
  const parsedSizes = parseMaybeJSON(sizes, []);
  const parsedFeatures = parseMaybeJSON(features, []);
  const parsedTags = parseMaybeJSON(tags, []);
  const colorImagesMeta = parseMaybeJSON(req.body.colorImagesMeta, []);
  // Per-colour images the client wants to retain, keyed by colour name:
  //   { Red: ["<mongo _id>", ...], Blue: [...] }
  const keptColorImageIds = parseMaybeJSON(req.body.keptColorImages, {});

  if (
    !name ||
    !description ||
    !category ||
    parsedColors.length === 0 ||
    parsedSizes.length === 0 ||
    parsedFeatures.length === 0 ||
    parsedTags.length === 0
  ) {
    return res.json({ success: false, message: "Something went wrong" });
  }

  const files = req.files || [];
  const parsedImages = parseMaybeJSON(existingImages, []);

  const rawVariantStock = parseMaybeJSON(req.body.variantStock, []);

  // Keep only valid image objects
  const imagesToKeep = parsedImages.filter((img) => img._id);

  // Upload new images to Cloudinary. Must filter by field name now that the
  // route accepts any field -- otherwise the per-colour uploads leak into
  // the colour-agnostic gallery.
  const newImages = files
    .filter((file) => file.fieldname === "newImages")
    .map((currFile) => ({ url: currFile.path, filename: currFile.filename }));

  const uploadedColorImages = buildColorImages(colorImagesMeta, files);

  // Reconcile stored per-colour photos: keep the ones the client still has,
  // attach the newly uploaded ones, and destroy everything else in Cloudinary.
  const currentColorImages = product.colorImages || [];
  const keptColorImages = [];

  for (const entry of currentColorImages) {
    // A colour the admin has just deselected must not linger in the document.
    if (!parsedColors.includes(entry.color)) continue;

    const keptIds = keptColorImageIds[entry.color] || [];
    const retained = (entry.images || []).filter((img) =>
      img?._id && keptIds.includes(img._id.toString())
    );
    if (retained.length > 0) {
      keptColorImages.push({ color: entry.color, images: retained });
    }
  }

  const updatedColorImages = mergeColorImages(
    [...keptColorImages, ...uploadedColorImages],
    parsedColors
  );

  const variantStockError = validateVariantStock(
    parsedColors,
    parsedSizes,
    rawVariantStock
  );
  if (variantStockError) {
    await destroyUploaded(uploadedColorImages);
    await Promise.all(
      newImages.map((img) =>
        cloudinary.uploader.destroy(img.filename).catch(() => {})
      )
    );
    return res.json({ success: false, message: variantStockError });
  }

  const colorImagesError = validateColorImages(parsedColors, updatedColorImages);
  if (colorImagesError) {
    // Reject before any destroy() so a rejected save cannot leave the product
    // with images removed from the DB but still live in Cloudinary. Both the
    // new gallery files and the new per-colour files have to be rolled back.
    await destroyUploaded(uploadedColorImages);
    await Promise.all(
      newImages.map((img) =>
        cloudinary.uploader.destroy(img.filename).catch(() => {})
      )
    );
    return res.json({ success: false, message: colorImagesError });
  }

  // Images to be deleted
  const imagesToBeRemoved = product.images.filter(
    (img) =>
      !imagesToKeep.some((existing) => existing._id === img._id.toString())
  );

  const retainedColorImageFilenames = new Set(
    updatedColorImages.flatMap((entry) =>
      entry.images.map((img) => img.filename)
    )
  );
  const colorImagesToBeRemoved = currentColorImages
    .flatMap((entry) => entry.images || [])
    .filter((img) => !retainedColorImageFilenames.has(img.filename));

  const filenamesToDestroy = [
    ...imagesToBeRemoved.map((img) => img.filename),
    ...colorImagesToBeRemoved.map((img) => img.filename),
  ];

  const {
    variantStock,
    sizeStock,
    total: totalStock,
  } = resolveVariantStock(parsedColors, parsedSizes, rawVariantStock);
  const status = deriveStatus(totalStock);

  try {
    // Combine old and new images
    const updatedImages = [...imagesToKeep, ...newImages];

    product.name = name;
    product.description = description;
    product.category = category;
    product.price = price;
    product.discount = discount;
    product.colors = parsedColors;
    product.features = parsedFeatures;
    product.sizes = parsedSizes;
    product.tags = parsedTags;
    product.status = status;
    product.variantStock = variantStock;
    product.sizeStock = sizeStock;
    product.stock = totalStock;
    product.margin = margin;
    product.sale = sale;
    product.profit = profit;
    product.images = updatedImages;
    product.colorImages = updatedColorImages;

    await product.save();
    res.json({ success: true, product });
  } catch (error) {
    console.log(error);
    // The old document is still intact in Mongo, so the files it references
    // are still needed. Only roll back what this request uploaded.
    await destroyUploaded(uploadedColorImages);
    await Promise.all(
      newImages.map((img) =>
        cloudinary.uploader.destroy(img.filename).catch(() => {})
      )
    );
    return res.json({ success: false, message: "Could not update product" });
  }

  // Only now that the document is safely saved is it safe to delete the files
  // it no longer references. Doing this before save() would lose them for good
  // if the save failed.
  if (filenamesToDestroy.length > 0) {
    try {
      await Promise.all(
        filenamesToDestroy.map((filename) =>
          cloudinary.uploader.destroy(filename)
        )
      );
    } catch (error) {
      console.log(error);
    }
  }
};

const removeProduct = async (req, res) => {
  const { id } = req.body;

  try {
    const product = await productModel.findById(id);

    if (!product) {
      return res.json({
        success: false,
        message: "Could not find the product",
      });
    }

    const productImages = [
      ...product.images.map((currImage) => currImage.filename),
      // Per-colour photos are separate Cloudinary assets and would otherwise
      // survive the product being deleted.
      ...(product.colorImages || []).flatMap((entry) =>
        (entry.images || []).map((img) => img.filename)
      ),
    ];

    if (productImages.length > 0) {
      try {
        await Promise.all(
          productImages.map((currImage) =>
            cloudinary.uploader.destroy(currImage)
          )
        );
      } catch (error) {
        console.log(error);
      }
    }

    await productModel.findByIdAndDelete(id);
    res.json({ success: true, data: product });
  } catch (error) {
    console.log(error);
    res.json({
      success: false,
      message: "Something went wrong while removing the product from DB",
    });
  }
};

const listAllProducts = async (req, res) => {
  try {
    const allProducts = await productModel
      .find({})
      .populate({ path: "reviews", populate: { path: "author" } });
    res.json({ success: true, data: allProducts });
  } catch (error) {
    console.log(error);
    res.json({
      success: false,
      message: "Something went wrong while getting all products",
    });
  }
};

const getRevenue = async (req, res) => {
  try {
    const products = await productModel.find({});

    let profit = 0;

    for (const product of products) {
      if (product.sale > 0) {
        profit += product.profit;
      }
    }

    res.json({ success: true, profit: Math.round(profit * 100) / 100 });
  } catch (error) {
    console.log("Error while calculating revenue");
    console.log(error);
    res.json({ success: false, message: "Error while calculating revenue" });
  }
};

const getProductsCount = async (req, res) => {
  try {
    const products = await productModel.find({});
    const totalProducts = products.length;

    res.json({ success: true, totalProducts });
  } catch (error) {
    console.log("Error while getting products count");
    console.log(error);
    res.json({
      success: false,
      message: "Error while getting products count!",
    });
  }
};

const addProductReview = async (req, res) => {
  const { userId, orderId, productId, rating, review } = req.body;

  if (!userId || !orderId || !productId) {
    return res.json({ success: false, message: "Missing data fields." });
  }

  try {
    const product = await productModel.findById(productId).populate("reviews");
    const order = await orderModel.findById(orderId);

    if (!product) {
      return res.json({ success: false, message: "Product not found!" });
    }
    if (!order) {
      return res.json({ success: false, message: "Order not found!" });
    }

    const alreadyReviewed = order.items.find((currProduct) => {
      if (currProduct.productId.toString() === productId) {
        return currProduct.reviewed;
      }
    });

    if (alreadyReviewed) {
      return res.json({
        success: false,
        message: "You have already reviewed this item.",
      });
    }

    let newReview = new reviewModel({
      review,
      rating,
      author: userId,
    });

    product.reviews.push(newReview);

    for (const item of order.items) {
      if (item.productId.toString() === productId) {
        item.reviewed = true;
      }
    }

    order.markModified("items");

    let totalRating = product.reviews.reduce((sum, rev) => {
      return sum + rev.rating;
    }, 0);

    let newRating =
      Math.round((totalRating / product.reviews.length) * 10) / 10;

    product.rating = newRating || 0;

    await newReview.save();
    await product.save();
    await order.save();

    res.json({ success: true, order });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: "Error while adding review." });
  }
};

const deleteProductReview = async (req, res) => {
  const { productId, reviewId } = req.body;

  if (!productId || !reviewId) {
    return res.json({
      success: false,
      message: "Missing product or review id.",
    });
  }

  try {
    const product = await productModel.findById(productId).populate("reviews");

    if (!product) {
      return res.json({ success: false, message: "Product not found!" });
    }

    const filteredReviews = product.reviews.filter(
      (review) => review._id.toString() !== reviewId
    );

    product.reviews = filteredReviews;

    let totalRating = filteredReviews.reduce((sum, review) => {
      return sum + review.rating;
    }, 0);

    let newRating =
      Math.round((totalRating / filteredReviews.length) * 10) / 10;

    product.rating = newRating || 0;

    await product.save();
    await reviewModel.findByIdAndDelete(reviewId);

    res.json({ success: true });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error });
  }
};

export {
  addProduct,
  updateProduct,
  listAllProducts,
  getProductsCount,
  removeProduct,
  getRevenue,
  addProductReview,
  deleteProductReview,
};
