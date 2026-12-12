import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  getCoupons,
  getHeroBanners,
  getOrders,
  getOrdersCount,
  getProductsCount,
  getTagsList,
  getTotalProfit,
  getUsersCount,
} from "../AdminServices/AdminServices";
import { toast } from "react-toastify";
import {
  FaBox,
  FaCheckCircle,
  FaRegCreditCard,
  FaTimesCircle,
  FaTruck,
} from "react-icons/fa";
import { StoreContext } from "../../Context/StoreContext";

export const AdminConetxt = createContext();

export const AdminConetxtProvider = ({ children }) => {
  const { token, allProducts: products, setAllProducts: setProducts, fetchProductsData } = useContext(StoreContext);
  // Single source of truth for the catalogue. There used to be a parallel
  // `allProducts` list that only `fetchProductsData` wrote to, while the
  // products table read from it but edit/delete wrote to `products` -- so an
  // edit appeared to do nothing until the page was refetched.
  const [totalProducts, setTotalProducts] = useState(0);
  const [orders, setOrders] = useState([]);
  const [totalOrders, setTotalOrders] = useState(0);
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalProfit, setTotalProfit] = useState(0);
  const [coupons, setCoupons] = useState([]);
  const [banners, setBanners] = useState([]);
  const [tagsList, setTagsList] = useState([]);

  const getStatusIcon = (status) => {
    switch (status) {
      case "Placed":
        return <FaRegCreditCard className="status-icon placed" />;
      case "Processing":
        return <FaBox className="status-icon processing" />;
      case "Shipped":
        return <FaTruck className="status-icon shipped" />;
      case "Delivered":
        return <FaCheckCircle className="status-icon delivered" />;
      case "Cancelled":
        return <FaTimesCircle className="status-icon cancelled" />;
      default:
        return null;
    }
  };

  const fetchOrdersData = useCallback(async () => {
    const responce = await getOrders(token);
    if (responce.data.success) {
      setOrders(responce.data.data);
    } else {
      toast.error(responce.data.message || "Could not get products!");
    }
  }, [token]);

  const fetchCouponsData = useCallback(async () => {
    const responce = await getCoupons(token);
    if (responce.data.success) {
      setCoupons(responce.data.coupons);
    } else {
      toast.error(responce.data.message || "Could not get coupons.");
    }
  }, [token]);

  const fetchHeroBannersData = useCallback(async () => {
    const responce = await getHeroBanners();
    if (responce.data.success) {
      setBanners(responce.data.banners.sort((a, b) => a.order - b.order));
    } else {
      toast.error(responce.data.message || "Could not get hero banners!");
    }
  }, []);

  const fetchProductsCount = useCallback(async () => {
    const responce = await getProductsCount();
    if (responce.data.success) {
      setTotalProducts(responce.data.totalProducts);
    } else {
      toast.error(responce.data.message || "Could not get products count!");
    }
  }, []);

  const fetchOrdersCount = useCallback(async () => {
    const responce = await getOrdersCount(token);
    if (responce.data.success) {
      setTotalOrders(responce.data.totalOrders);
    } else {
      toast.error(responce.data.message || "Could not get orders count!");
    }
  }, [token]);

  const fetchUsersCount = useCallback(async () => {
    const response = await getUsersCount(token);
    if (response.data.success) {
      setTotalUsers(response.data.userCount);
    } else {
      toast.error(response.data.message || "Could not get users count!");
    }
  }, [token]);

  const fetchTotalProfit = useCallback(async () => {
    const response = await getTotalProfit(token);
    if (response.data.success) {
      setTotalProfit(response.data.profit);
    } else {
      toast.error(response.data.message || "Could not get total revenue!");
    }
  }, [token]);

  const fetchTagsList = useCallback(async () => {
    const responce = await getTagsList();
    if (responce.data.success) {
      setTagsList(() => [
        ...responce.data.tags,
        "Flash Sale",
        "Todays For You",
        "New",
      ]);
    } else {
      console.log(responce.data.error);
      toast.error("Could not get tags!");
    }
  }, []);

  const refresh = useCallback(async () => {
    const result = await Promise.allSettled([
      fetchProductsData(), fetchProductsCount(), fetchOrdersData(), fetchOrdersCount(),
      fetchUsersCount(), fetchTotalProfit(), fetchCouponsData(), fetchHeroBannersData(),
    ]);
    if (result.some((r) => r.status === "rejected")) toast.error("Some admin data could not be loaded. Use Refresh data to retry.");
  }, [fetchProductsData, fetchProductsCount, fetchOrdersData, fetchOrdersCount, fetchUsersCount, fetchTotalProfit, fetchCouponsData, fetchHeroBannersData]);

  useEffect(() => { refresh(); }, [refresh]);

  const adminContextData = {
    refresh,
    products,
    setProducts,
    // Kept as an alias so existing consumers read one list, not two.
    allProducts: products,
    setAllProducts: setProducts,
    fetchProductsData, //
    fetchProductsCount,
    fetchOrdersData,
    fetchOrdersCount,
    fetchUsersCount,
    fetchTotalProfit,
    fetchCouponsData,
    fetchHeroBannersData, //
    totalProducts,
    orders,
    setOrders,
    totalOrders,
    totalUsers,
    totalProfit,
    coupons,
    setCoupons,
    getStatusIcon,
    banners,
    setBanners,
    fetchTagsList,
    tagsList,
    setTagsList,
  };

  return (
    <AdminConetxt.Provider value={adminContextData}>
      {children}
    </AdminConetxt.Provider>
  );
};
