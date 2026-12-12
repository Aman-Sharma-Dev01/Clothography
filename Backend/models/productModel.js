import mongoose from "mongoose";
import reviewModel from "./reviewModel.js";

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  price: {
    type: Number,
    min: 0,
    required: true,
  },
  category: {
    type: String,
    enum: [
      "Jackets",
      "T-Shirts",
      "Shirts",
      "Pants",
      "Shoes",
      "Bags",
      "Watches",
      "Caps",
    ],
    required: true,
  },
  discount: {
    type: Number,
    min: 0,
    max: 100,
    default: 0,
  },
  rating: {
    type: Number,
    min: 0,
    max: 5,
    default: 0,
  },
  tags: {
    type: [String],
    default: [],
  },
  colors: {
    type: [String],
    default: [],
  },
  // Photos belonging to a specific colour. Kept separate from `images`
  // (which stays the colour-agnostic gallery used by cards, orders and the
  // hero shot) so existing products keep rendering while new ones can
  // offer a per-colour gallery on the product page.
  colorImages: {
    type: [
      {
        color: { type: String, required: true },
        images: {
          type: [{ url: String, filename: String }],
          default: [],
        },
      },
    ],
    default: [],
  },
  sizes: {
    type: [String],
    enum: ["XS", "S", "M", "L", "XL", "XXL", "6", "7", "8", "9", "10"],
    default: ["M"],
  },
  // Units available per colour+size combination. This is the source of truth
  // for availability: "red / M" can be 0 while "black / M" still has units.
  // Products created before per-colour inventory existed keep an empty array
  // here and fall back to `sizeStock` (size-only) so nothing breaks.
  variantStock: {
    type: [
      {
        color: { type: String, required: true },
        size: { type: String, required: true },
        stock: { type: Number, min: 0, default: 0 },
      },
    ],
    default: [],
  },
  // Units available per size. `stock` stays as the derived total so every
  // existing consumer (cards, dashboards, reports) keeps working unchanged.
  sizeStock: {
    type: [
      {
        size: { type: String, required: true },
        stock: { type: Number, min: 0, default: 0 },
      },
    ],
    default: [],
  },
  images: {
    type: [{ url: String, filename: String }],
    required: true,
  },
  features: {
    type: [String],
    required: true,
  },
  reviews: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Review",
    },
  ],
  stock: {
    type: Number,
    min: 0,
    required: true,
  },
  status: {
    type: String,
    enum: ["Active", "Low Stock", "Out of Stock"],
    default: "Active",
  },
  margin: {
    type: Number,
    min: 0,
    max: 100,
    default: 0,
  },
  sale: {
    type: Number,
    min: 0,
    default: 0,
  },
  profit: {
    type: Number,
    min: 0,
    default: 0,
  },
});

productSchema.post("findOneAndDelete", async (product) => {
  if (product) {
    await reviewModel.deleteMany({ _id: { $in: product.reviews } });
  }
});

const productModel = mongoose.model("Product", productSchema);

export default productModel;
