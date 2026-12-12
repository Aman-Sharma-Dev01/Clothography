import { Link, Outlet, useLocation } from "react-router-dom";
import { StoreContext } from "../../Context/StoreContext";
import { ToastContainer } from "react-toastify";
import { useContext, useEffect, useState } from "react";
import { IoMdRefresh } from "react-icons/io";
import { RxCross2 } from "react-icons/rx";
import { FaPager } from "react-icons/fa";
import "../admin-theme.css";
import "./AdminLayout.css";
import {
  FiPackage,
  FiPlusCircle,
  FiShoppingBag,
  FiTag,
  FiMenu,
  FiLogOut,
  FiHome, FiMail,
} from "react-icons/fi";
import { AdminConetxt } from "../AdminContext/AdminContext";

// Exact match for the dashboard, prefix match for the tabs so a nested route
// still highlights its parent. Without this, /admin/products was marked active
// but /admin/add-product did not highlight the Products area consistently.
const isNavItemActive = (pathname, itemPath) =>
  itemPath === "/admin"
    ? pathname === "/admin"
    : pathname === itemPath || pathname.startsWith(`${itemPath}/`);

const AdminLayout = () => {
  const { user } = useContext(StoreContext);
  const { refresh } = useContext(AdminConetxt);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const location = useLocation();

  const toggleSidebar = () => {
    setSidebarOpen((open) => !open);
  };

  const closeSidebar = () => setSidebarOpen(false);

  // Escape closes the drawer, and a navigation always dismisses it. Without
  // this the overlay stays up if the admin taps a browser link or a toast
  // action navigates for them.
  useEffect(() => {
    closeSidebar();
  }, [location.pathname]);

  useEffect(() => {
    if (!sidebarOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") closeSidebar();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sidebarOpen]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try { await refresh(); } finally { setRefreshing(false); }
  };

  const navItems = [
    { path: "/admin", icon: <FiHome />, label: "Dashboard" },
    { path: "/admin/products", icon: <FiPackage />, label: "Products" },
    {
      path: "/admin/add-product",
      icon: <FiPlusCircle />,
      label: "Add Product",
    },
    { path: "/admin/orders", icon: <FiShoppingBag />, label: "Orders" },
    { path: "/admin/coupons", icon: <FiTag />, label: "Coupons" },
    { path: "/admin/client-services", icon: <FiMail />, label: "Client services" },
    { path: "/admin/broadcast", icon: <FiMail />, label: "Promotion Broadcast" },
    { path: "/admin/banners", icon: <FaPager />, label: "Hero Banners" },
  ];

  return (
    <div className="admin-layout admin-scope">
      {/* Mobile Header */}
      <div className="admin-mobile-header">
        <div className="d-flex">
          <button
            className="admin-menu-toggle"
            onClick={toggleSidebar}
            aria-label="Open navigation menu"
            aria-expanded={sidebarOpen}
          >
            <FiMenu />
          </button>
          <h1 className="admin-mobile-title mb-0">Admin Panel</h1>
        </div>
        <button
          className="admin-refresh"
          onClick={handleRefresh}
          aria-label="Refresh admin data"
        >
          <IoMdRefresh className={refreshing ? "is-spinning" : ""} />
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`admin-sidebar ${sidebarOpen ? "open" : ""}`}
        aria-label="Admin navigation"
      >
        <div className="admin-sidebar-header">
          <h2 className="admin-logo mb-0">Clothography</h2>
          <button
            className="close-admin-sidebar"
            onClick={toggleSidebar}
            aria-label="Close navigation menu"
          >
            <RxCross2 />
          </button>
        </div>

        <nav className="admin-nav">
          <ul className="admin-nav-list">
            {navItems.map((item) => (
              <li key={item.path}>
                <Link
                  to={item.path}
                  className={`admin-nav-link ${
                    isNavItemActive(location.pathname, item.path)
                      ? "active"
                      : ""
                  }`}
                  aria-current={
                    isNavItemActive(location.pathname, item.path)
                      ? "page"
                      : undefined
                  }
                  onClick={closeSidebar}
                >
                  <span className="admin-nav-icon">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="admin-sidebar-footer">
          <div className="admin-user">
            {user?.profileImage?.url ? (
              <div className="admin-user-avatar">
                <img src={user.profileImage.url} alt="Admin" />
              </div>
            ) : (
              <div className="admin-user-avatar">{user?.name ? user.name.charAt(0) : "A"}</div>
            )}
            <div className="admin-user-info">
              <h4 className="admin-user-name">{user?.name || "Administrator"}</h4>
              <p className="admin-user-role mb-0">Administrator</p>
            </div>
          </div>

          <div className="admin-footer-actions">
            <button
              type="button"
              className="admin-footer-btn"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              <IoMdRefresh
                className={refreshing ? "is-spinning" : ""}
                aria-hidden="true"
              />
              <span>{refreshing ? "Refreshing" : "Refresh data"}</span>
            </button>
            <Link to="/" className="admin-footer-btn">
              <FiLogOut />
              <span>Storefront</span>
            </Link>
          </div>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="admin-sidebar-overlay"
          onClick={closeSidebar}
          aria-hidden="true"
        ></div>
      )}

      {/* Main Content */}
      <main className="admin-main">
        <ToastContainer />
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
