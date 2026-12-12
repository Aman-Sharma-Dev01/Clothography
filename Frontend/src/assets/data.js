export const categories = [
  { id: "All", name: "All Products" },
  { id: "Jackets", name: "Jackets" },
  { id: "T-Shirts", name: "T-Shirts" },
  { id: "Shirts", name: "Shirts" },
  { id: "Pants", name: "Pants" },
  { id: "Shoes", name: "Shoes" },
  { id: "Bags", name: "Bags" },
  { id: "Watches", name: "Watches" },
  { id: "Caps", name: "Caps" },
];

export const sortOptions = [
  { id: "none", name: "Default" },
  { id: "newest", name: "New Arrivals" },
  { id: "top-rated", name: "Top Rated" },
  { id: "price-low-high", name: "Price Low to High" },
  { id: "price-high-low", name: "Price High to Low" },
];

export const priceRanges = [
  { id: "none", name: "All" },
  { id: "0-500", name: "Less than ₹500" },
  { id: "500-1000", name: "₹500 - ₹1000" },
  { id: "1000-1500", name: "₹1000 - ₹1500" },
  { id: "1500-2000", name: "₹1500 - ₹2000" },
  { id: "2000-", name: "₹2000 and above" },
];

export const sizesList = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "6",
  "7",
  "8",
  "9",
  "10",
];

export const colorsList = [
  "Red",
  "Blue",
  "Green",
  "Black",
  "Orange",
  "Khaki",
  "Beige",
  "Silver",
  "Gold",
  "Tan",
  "Brown",
  "Navy",
  "Gray",
  "Olive",
  "White",
];

export const sizes = [{ id: "none", name: "All" }, ...sizesList.map((name) => ({ id: name.toLowerCase(), name }))];

export const colors = [{ id: "none", name: "All" }, ...colorsList.map((name) => ({ id: name.toLowerCase(), name }))];
