import { FaBoxOpen, FaRupeeSign, FaUsers } from "react-icons/fa";
import { AdminConetxt } from "../AdminContext/AdminContext";
import { useContext, useEffect, useMemo, useState } from "react";
import { GiClothes } from "react-icons/gi";
import "./DashboardHome.css";
import { Link } from "react-router-dom";

const DashboardHome = () => {
  const {
    products,
    totalProducts,
    orders,
    totalOrders,
    totalUsers,
    totalProfit,
    getStatusIcon,
  } = useContext(AdminConetxt);

  const [topProducts, setTopProducts] = useState([]);
  const [recentOrders, setRecentOrders] = useState([]);

  const stats = [
    { title: "Total Products", value: totalProducts, icon: <GiClothes /> },
    { title: "Total Orders", value: totalOrders, icon: <FaBoxOpen /> },
    {
      title: "Profit",
      value: `₹${Number(totalProfit || 0).toLocaleString("en-IN")}`,
      icon: <FaRupeeSign />,
    },
    { title: "Customers", value: totalUsers, icon: <FaUsers /> },
  ];

  useEffect(() => {
    setTopProducts(
      [...(products || [])]
        .filter((product) => product.sale > 0)
        .sort((a, b) => b.sale - a.sale)
        .slice(0, 5)
    );

    setRecentOrders(
      [...(orders || [])]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5)
    );
  }, [products, orders]);

  // Orders and products may still be loading, or may legitimately be empty.
  // Both need a real empty state instead of a blank table body.
  const hasOrders = (orders || []).length > 0;
  const hasProducts = (products || []).length > 0;

  const statValue = (value) =>
    typeof value === "number" ? value.toLocaleString("en-IN") : value;

  const hasLowStock = useMemo(
    () => (products || []).filter((p) => p.stock > 0 && p.stock <= 10).length,
    [products]
  );

  return (
    <div className="admin-dashboard adm-page">
      <header className="adm-page-header">
        <div>
          <h2 className="adm-page-title">Dashboard</h2>
          <p className="adm-page-sub">
            Sales, inventory and fulfilment at a glance
            {hasLowStock > 0 && (
              <>
                {" · "}
                <Link to="/admin/products" className="adm-link">
                  {hasLowStock} product{hasLowStock === 1 ? "" : "s"} low on
                  stock
                </Link>
              </>
            )}
          </p>
        </div>
        <div className="adm-toolbar-group">
          <Link
            to="/admin/add-product"
            className="adm-btn adm-btn--primary adm-btn--sm"
          >
            Add Product
          </Link>
        </div>
      </header>

      <section className="stats-grid">
        {stats.map((stat) => (
          <div key={stat.title} className="stat-card">
            <div className="stat-icon">{stat.icon}</div>
            <div className="stat-info">
              <h3 className="stat-title">{stat.title}</h3>
              <p className="stat-value">{statValue(stat.value)}</p>
            </div>
          </div>
        ))}
      </section>

      <div className="dashboard-grid">
        <section className="dashboard-card">
          <div className="dashboard-card-header">
            <h3>Recent Orders</h3>
            <Link to="/admin/orders" className="adm-btn adm-btn--ghost adm-btn--sm">
              View All
            </Link>
          </div>
          <div className="dashboard-card-content">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Date</th>
                  <th className="num">Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.length > 0 ? (
                  recentOrders.map((order) => (
                    <tr key={order._id}>
                      <td>
                        <div className="customer-info">
                          <span className="customer-name">
                            {order.customer?.name}
                          </span>
                          <span className="customer-email">
                            {order.customer?.email}
                          </span>
                        </div>
                      </td>
                      <td>{new Date(order.date).toLocaleDateString("en-IN")}</td>
                      <td className="num">
                        ₹{Number(order.amount).toLocaleString("en-IN")}
                      </td>
                      <td>
                        <span className="order-status">
                          {getStatusIcon(order.status)}
                          <span
                            className={`status-text ${String(
                              order.status
                            ).toLowerCase()}`}
                          >
                            {order.status}
                          </span>
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="adm-empty">
                      <p className="adm-empty-title">
                        {hasOrders ? "Nothing recent" : "No orders yet"}
                      </p>
                      <p className="adm-empty-body">
                        {hasOrders
                          ? "There are no orders in this range."
                          : "Orders will appear here as soon as customers check out."}
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="dashboard-card">
          <div className="dashboard-card-header">
            <h3>Top Selling Products</h3>
            <Link
              to="/admin/products"
              className="adm-btn adm-btn--ghost adm-btn--sm"
            >
              View All
            </Link>
          </div>
          <div className="dashboard-card-content">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th className="num">Sales</th>
                  <th className="num">Profit</th>
                </tr>
              </thead>
              <tbody>
                {topProducts.length > 0 ? (
                  topProducts.map((product) => (
                    <tr key={product._id}>
                      <td>{product.name}</td>
                      <td className="num">{product.sale}</td>
                      <td className="num">
                        ₹{Number(product.profit || 0).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="3" className="adm-empty">
                      <p className="adm-empty-title">No sales yet</p>
                      <p className="adm-empty-body">
                        {hasProducts
                          ? "None of your products have sold yet."
                          : "Add your first product to start tracking sales."}
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};

export default DashboardHome;