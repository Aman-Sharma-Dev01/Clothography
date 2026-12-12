import ClientGuide from "./pages/ClientGuide";
import { AdminConetxtProvider } from "./components/Admin/AdminContext/AdminContext";
import AdminAuthorizer from "./components/AdminAuthorizer/AdminAuthorizer";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import AdminSignup from "./pages/AdminSignup/AdminSignup";
import ViewProduct from "./pages/ViewProduct/ViewProduct";
import PageNotFound from "./pages/NotFound/PageNotFound";
import Collection from "./pages/Collection/Collection";
import ContactUs from "./pages/ContactUs/ContactUs";
import Wishlist from "./pages/Wishlist/Wishlist";
import Layout from "./components/Layout/Layout";
import ShopNow from "./pages/ShopNow/ShopNow";
import AboutUs from "./pages/AboutUs/AboutUs";
import Home from "./pages/Home/Home";
import Cart from "./pages/Cart/Cart";
import { lazy, Suspense, useEffect } from "react";
import "aos/dist/aos.css";
import AOS from "aos";

const Checkout = lazy(() => import("./pages/Checkout/Checkout"));
const Orders = lazy(() => import("./pages/Orders/Orders"));
const Profile = lazy(() => import("./pages/Profile/Profile"));
const LoginSignup = lazy(() => import("./pages/LoginSignup/LoginSignup"));
const ClientServices = lazy(() => import("./components/Admin/ClientServices"));
const BroadcastEmail = lazy(() => import("./components/Admin/BroadcastEmail/BroadcastEmail"));
const HeroBannerManagement = lazy(() => import("./components/Admin/HeroBanner/HeroBannerManagement/HeroBannerManagement"));
const ProductManagement = lazy(() => import("./components/Admin/ProductManagement/ProductManagement/ProductManagement"));
const CouponManagement = lazy(() => import("./components/Admin/CouponManagement/CouponManagement/CouponManagement"));
const OrderManagement = lazy(() => import("./components/Admin/OrderManagement/OrderManagement/OrderManagement"));
const DashboardHome = lazy(() => import("./components/Admin/AdminDashboard/DashboardHome"));
const AddProduct = lazy(() => import("./components/Admin/AddProduct/AddProduct"));
const AdminLayout = lazy(() => import("./components/Admin/AdminLayout/AdminLayout"));

const App = () => {
  useEffect(() => {
    // Initialize AOS animation library
    AOS.init({
      duration: 800,
      once: true,
      mirror: false,
      offset: 50,
    });
  }, []);

  return <Suspense fallback={<p role="status" className="catalog-empty-state">Loading page…</p>}><RouterProvider router={router} /></Suspense>;
};

const router = createBrowserRouter([
    {
      path: "/",
      element: <Layout />,
      children: [
        {
          path: "/",
          element: <Home />,
        },
        {
          path: "/cart",
          element: <Cart />,
        },
        {
          path: "/wishlist",
          element: <Wishlist />,
        },
        {
          path: "/shop/:tag/:category?",
          element: <ShopNow />,
        },
        {
          path: "/collection/:category?",
          element: <Collection />,
        },
        {
          path: "/about",
          element: <AboutUs />,
        },
        { path: "/shipping-returns", element: <ClientGuide guide="delivery" /> },
        { path: "/privacy", element: <ClientGuide guide="privacy" /> },
        { path: "/ordering", element: <ClientGuide guide="ordering" /> },
        { path: "/admin-signup", element: <AdminSignup /> },
        {
          path: "/contact",
          element: <ContactUs />,
        },
        {
          path: "/login",
          element: <LoginSignup />,
        },
        {
          path: "/product/:id",
          element: <ViewProduct />,
        },
        {
          path: "/orders",
          element: <Orders />,
        },
        {
          path: "/checkout",
          element: <Checkout />,
        },
        {
          path: "/profile",
          element: <Profile />,
        },
        {
          path: "/adminSignup",
          element: <AdminSignup />,
        },
        {
          path: "/admin-login",
          element: <AdminSignup />,
        },
        {
          path: "*",
          element: <PageNotFound />,
        },
      ],
    },
    // Admin routes
    {
      path: "/admin",
      element: (
        <AdminAuthorizer>
          <AdminConetxtProvider>
            <AdminLayout />
          </AdminConetxtProvider>
        </AdminAuthorizer>
      ),
      children: [
        {
          path: "",
          element: <DashboardHome />,
        },
        {
          path: "products",
          element: <ProductManagement />,
        },
        {
          path: "add-product",
          element: <AddProduct />,
        },
        {
          path: "orders",
          element: <OrderManagement />,
        },
        { path: "client-services", element: <ClientServices /> },
        { path: "broadcast", element: <BroadcastEmail /> },
        {
          path: "coupons",
          element: <CouponManagement />,
        },
        {
          path: "banners",
          element: <HeroBannerManagement />,
        },
        {
          path: "*",
          element: <PageNotFound />,
        },
      ],
    },
  ]);


export default App;
