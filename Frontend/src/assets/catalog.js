const normalize = (value) => String(value ?? "").trim().toLowerCase();
export const matchesTag = (value, tag) =>
  normalize(value).replace(/^#/, "") === normalize(tag).replace(/^#/, "");

export function availableStock(product, color, size) {
  if (product.variantStock?.length) {
    return product.variantStock.find((row) => row.color === color && row.size === size)?.stock ?? 0;
  }
  if (product.sizeStock?.length) {
    return product.sizeStock.find((row) => row.size === size)?.stock ?? 0;
  }
  return product.stock ?? 0;
}

export function availableSelection(product, preferred = {}) {
  const colors = product.colors?.length ? product.colors : [""];
  const sizes = product.sizes?.length ? product.sizes : [""];
  const ordered = (options, first) => options.includes(first)
    ? [first, ...options.filter((option) => option !== first)] : options;
  for (const color of ordered(colors, preferred.color)) {
    for (const size of ordered(sizes, preferred.size)) {
      const stock = availableStock(product, color, size);
      if (stock > 0) return { color, size, quantity: Math.min(stock, Math.max(1, preferred.quantity || 1)) };
    }
  }
  return { color: colors[0], size: sizes[0], quantity: 0 };
}

export const salePrice = (product) => product.price - product.price * (product.discount || 0) / 100;

export function selectProducts(catalog, { category, tag, search, filters, sortBy }) {
  const query = normalize(search);
  const { color, size, priceRange } = filters;
  const [min, max] = priceRange.split("-").map(Number);
  const items = catalog.filter((product) => {
    if (category !== "All" && product.category !== category) return false;
    if (tag && !product.tags?.some((value) => matchesTag(value, tag))) return false;
    if (query && ![product.name, product.description, product.category, ...(product.tags || [])]
      .some((value) => normalize(value).includes(query))) return false;
    const price = salePrice(product);
    if (priceRange !== "none" && (price < min || (max && price >= max))) return false;
    if (color === "none" && size === "none") return true;
    const colors = product.colors?.length ? product.colors : [""];
    const sizes = product.sizes?.length ? product.sizes : [""];
    return colors.some((c) => (color === "none" || normalize(c) === color) &&
      sizes.some((s) => (size === "none" || normalize(s) === size) && availableStock(product, c, s) > 0));
  });
  if (sortBy === "price-low-high") items.sort((a, b) => salePrice(a) - salePrice(b));
  if (sortBy === "price-high-low") items.sort((a, b) => salePrice(b) - salePrice(a));
  if (sortBy === "top-rated") items.sort((a, b) => b.rating - a.rating);
  if (sortBy === "newest") items.sort((a, b) =>
    Number(b.tags?.includes("New") || false) - Number(a.tags?.includes("New") || false) ||
    b._id.localeCompare(a._id));
  return items;
}
