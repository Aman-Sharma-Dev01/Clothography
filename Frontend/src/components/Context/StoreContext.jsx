import { toast } from "react-toastify";
import { availableSelection, matchesTag } from "../../assets/catalog";
import { createContext, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  categories,
  sortOptions,
  priceRanges,
  sizes,
  colors,
} from "../../assets/data.js";
import {
  getCartData,
  getHeroBanners,
  getProducts,
  getUserData,
  getWishlistData,
  emptyCart,
  toggleProductInCart,
  toggleProductInwishlist,
} from "../../services/services.jsx";

function readSession(key) {
  try { return JSON.parse(sessionStorage.getItem(key)) || {}; } catch { return {}; }
}

export const StoreContext = createContext(null);

const StoreContextProvider = ({ children }) => {
  const [banners, setBanners] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [catalogStatus, setCatalogStatus] = useState("loading");
  const flashSaleProducts = useMemo(() => allProducts.filter((p) => p.tags?.includes("Flash Sale")), [allProducts]);
  const todaysForYouProducts = useMemo(() => allProducts.filter((p) => p.tags?.includes("Todays For You")), [allProducts]);
  const [sortBy, setSortBy] = useState("none");
  const [viewMode, setViewMode] = useState("grid");
  const [filters, setFilters] = useState({
    priceRange: "none",
    size: "none",
    color: "none",
  });
  const [openFilters, setOpenFilters] = useState({
    price: false,
    size: false,
    color: false,
  });
  const [wishlistData, setWishlistData] = useState(() => localStorage.getItem("token") ? {} : readSession("guest-wishlist"));
  const [cartData, setCartData] = useState(() => localStorage.getItem("token") ? {} : readSession("guest-cart"));
  const [cartPreferences, setCartPreferences] = useState(() => localStorage.getItem("token") ? {} : readSession("guest-options"));
  const mutations = useRef(Promise.resolve());
  const [search, setSearch] = useState("");
  const [token, setToken] = useState(
    () => localStorage.getItem("token") || ""
  );
  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState({
    name: "",
    email: "",
    profileImage: { url: "", filename: "" },
    phone: "",
    address: "",
    role: "",
    _id: "",
  });
  useEffect(() => {
    if (!token) {
      sessionStorage.setItem("guest-cart", JSON.stringify(cartData));
      sessionStorage.setItem("guest-wishlist", JSON.stringify(wishlistData));
      sessionStorage.setItem("guest-options", JSON.stringify(cartPreferences));
    } else if (user._id) {
      sessionStorage.setItem("cart-options-" + user._id, JSON.stringify(cartPreferences));
    }
  }, [token, user._id, cartData, wishlistData, cartPreferences]);

  const shippingCost = 60;
  const expressShippingCost = 120;
  const getTotalItems = (tag) => allProducts.filter((p) => p.tags?.some((t) => matchesTag(t, tag))).length;

  const cartProducts = useMemo(() => allProducts.filter((p) => cartData[p._id]).map((p) => ({
    ...p, ...availableSelection(p, { quantity: cartData[p._id], ...cartPreferences[p._id] }),
  })), [allProducts, cartData, cartPreferences]);
  const wishlistProducts = allProducts.filter((p) => wishlistData[p._id]);

  function selectCartVariant(product, selection) {
    setCartPreferences((prev) => ({ ...prev, [product._id]: availableSelection(product, selection) }));
  }

  function enqueueMutation(operation) {
    const run = () => {
      if ((localStorage.getItem("token") || "") === token) return operation();
    };
    mutations.current = mutations.current.then(run, run);
    return mutations.current;
  }

  async function toggleItem(id, kind, selection) {
    const cart = kind === "cart";
    if (!id) return;
    try {
      if (token) {
        const request = cart ? toggleProductInCart : toggleProductInwishlist;
        const { data } = await request(id, token);
        if (!data.success) throw new Error(data.message);
      }
      if (token && localStorage.getItem("token") !== token) return;
      const setter = cart ? setCartData : setWishlistData;
      setter((prev) => {
        const next = { ...prev };
        if (next[id]) delete next[id];
        else next[id] = cart ? 1 : true;
        return next;
      });
      if (cart) setCartPreferences((prev) => ({ ...prev, [id]: selection }));
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Could not save your changes.");
    }
  }

  const toggleCart = (id, selection) => enqueueMutation(() => toggleItem(id, "cart", selection));
  const toggleWishlist = (id) => enqueueMutation(() => toggleItem(id, "wishlist"));
  async function clearCart() {
    try {
      if (token) {
        const { data } = await emptyCart(token);
        if (!data.success) throw new Error(data.message);
      }
      if ((localStorage.getItem("token") || "") !== token) return;
      setCartData({});
      setCartPreferences({});
    } catch (error) {
      toast.error(error.message || "Could not clear your bag.");
    }
  }

  const fetchHeroBanners = useCallback(async () => {
    try {
      const response = await getHeroBanners();
      if (response.data.success) {
        setBanners(response.data.banners.sort((a, b) => a.order - b.order));
      } else {
        console.log(response.data.message || "Could not get hero banners.");
      }
    } catch (error) {
      console.log(error);
    }
  }, []);

  const toggleFilterDropdown = (filterName) => {
    setOpenFilters({
      price: false,
      size: false,
      color: false,
      [filterName]: !openFilters[filterName],
    });
  };

  const handleFilterChange = (filterType, value) => {
    setFilters((prevFilters) => ({
      ...prevFilters,
      [filterType]: prevFilters[filterType] === value ? "none" : value,
    }));
  };

  const clearAllFilters = () => {
    setFilters({
      priceRange: "none",
      size: "none",
      color: "none",
    });
  };

  const getActiveFiltersCount = () => {
    let count = 0;

    if (filters.priceRange && filters.priceRange !== "none") {
      count++;
    }
    if (filters.size && filters.size !== "none") {
      count++;
    }
    if (filters.color && filters.color !== "none") {
      count++;
    }

    return count;
  };

  const fetchProductsData = useCallback(async () => {
    setCatalogStatus("loading");
    try {
      const { data } = await getProducts();
      if (!data.success || !Array.isArray(data.data)) throw new Error("Catalog unavailable");
      setAllProducts(data.data);
      setCatalogStatus("ready");
    } catch {
      setCatalogStatus("error");
    }
  }, []);

  const loadSavedItems = async (sessionToken, kind, owner) => {
    const cart = kind === "cart";
    const get = cart ? getCartData : getWishlistData;
    const toggle = cart ? toggleProductInCart : toggleProductInwishlist;
    const set = cart ? setCartData : setWishlistData;
    const { data } = await get(sessionToken);
    if (!data.success) throw new Error(data.message || "Could not load your " + kind);
    const saved = { ...data[cart ? "cartData" : "wishlistData"] };
    const pendingKey = "sync-" + owner + "-" + kind;
    for (const id of Object.keys(readSession(pendingKey))) {
      if (!saved[id]) {
        const response = await toggle(id, sessionToken);
        if (!response.data.success) throw new Error(response.data.message);
        saved[id] = cart ? 1 : true;
      }
    }
    sessionStorage.removeItem(pendingKey);
    if (localStorage.getItem("token") === sessionToken) set(saved);
  };

  async function signIn({ token: sessionToken, user: account }) {
    sessionStorage.setItem("sync-" + account._id + "-cart", JSON.stringify(cartData));
    sessionStorage.setItem("sync-" + account._id + "-wishlist", JSON.stringify(wishlistData));
    localStorage.setItem("token", sessionToken);
    setToken(sessionToken);
    setUser(account);
    setCartPreferences({ ...readSession("cart-options-" + account._id), ...cartPreferences });
    const results = await Promise.allSettled([
      loadSavedItems(sessionToken, "cart", account._id), loadSavedItems(sessionToken, "wishlist", account._id),
    ]);
    if (results.some((result) => result.status === "rejected")) toast.error("Some saved items could not be synced. Reload to retry.");
    for (const key of ["guest-cart", "guest-wishlist", "guest-options"]) sessionStorage.removeItem(key);
  }

  useEffect(() => {
    fetchProductsData();
    async function restoreAccount() {
      const savedToken = localStorage.getItem("token");
      try {
        if (!savedToken) return;
        const { data } = await getUserData(savedToken);
        if (localStorage.getItem("token") !== savedToken) return;
        if (!data.success || !data.user?._id) {
          localStorage.removeItem("token");
          setToken("");
          toast.info("Please sign in again.");
          return;
        }
        const owner = data.user._id;
        setCartPreferences(readSession("cart-options-" + owner));
        setUser(data.user);
        await Promise.all([loadSavedItems(savedToken, "cart", owner), loadSavedItems(savedToken, "wishlist", owner)]);
      } catch {
        toast.error("Could not load your account. Reload to retry.");
      } finally {
        setAuthChecked(true);
      }
    }
    restoreAccount();
  }, [fetchProductsData]);

  const filterColors = useMemo(() => {
    const options = new Map(colors.map((color) => [color.id, color]));
    for (const product of allProducts) {
      for (const name of product.colors || []) options.set(name.toLowerCase(), { id: name.toLowerCase(), name });
    }
    return Array.from(options.values());
  }, [allProducts]);

  const contextData = {
    signIn, setAllProducts,
    allProducts,
    catalogStatus,
    fetchProductsData,
    flashSaleProducts,
    todaysForYouProducts,
    sortBy,
    setSortBy,
    viewMode,
    fetchHeroBanners,
    banners,
    setBanners,
    setViewMode,
    filters,
    setFilters,
    openFilters,
    setOpenFilters,
    getActiveFiltersCount,
    clearAllFilters,
    handleFilterChange,
    toggleFilterDropdown,
    categories,
    sortOptions,
    priceRanges,
    sizes,
    colors: filterColors,
    getTotalItems,
    toggleWishlist,
    wishlistData,
    setWishlistData,
    wishlistProducts,
    toggleCart,
    cartData,
    setCartData,
    cartProducts,
    clearCart: () => enqueueMutation(clearCart),
    selectCartVariant,
    setCartPreferences,
    search,
    setSearch,
    token,
    setToken,
    authChecked,
    user,
    setUser,
    shippingCost,
    expressShippingCost,
  };

  return (
    <StoreContext.Provider value={contextData}>
      {children}
    </StoreContext.Provider>
  );
};

export default StoreContextProvider;
