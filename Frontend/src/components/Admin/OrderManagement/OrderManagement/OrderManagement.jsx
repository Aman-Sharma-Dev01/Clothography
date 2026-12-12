import OrderDetailsModal from "../OrderDetailsModal/OrderDetailsModal";
import { updateOrderStatue } from "../../AdminServices/AdminServices";
import { AdminConetxt } from "../../AdminContext/AdminContext";
import { StoreContext } from "../../../Context/StoreContext";
import { useContext, useState } from "react";
import { toast } from "react-toastify";
import "./OrderManagement.css";
import {
  FiSearch,
  FiFilter,
  FiChevronDown,
  FiChevronUp,
  FiEye,
} from "react-icons/fi";

// Payment states share the admin badge palette instead of a separate
// .payment-status set that only existed in this file.
const PAYMENT_TONE = {
  paid: "success",
  pending: "warning",
  refunded: "danger",
};

const OrderManagement = () => {
  const { orders, setOrders, getStatusIcon } = useContext(AdminConetxt);
  const { token } = useContext(StoreContext);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [selectedPayment, setSelectedPayment] = useState("All");
  const [dateRange, setDateRange] = useState({ from: "", to: "" });
  const [sortConfig, setSortConfig] = useState({
    key: "date",
    direction: "descending",
  });
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  // Status options for filter
  const statuses = [
    "All",
    "Placed",
    "Processing",
    "Shipped",
    "Delivered",
    "Cancelled",
  ];
  const paymentStatuses = ["All", "Paid", "Pending", "Refunded"];

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
  };

  const toggleFilter = () => {
    setFilterOpen(!filterOpen);
  };

  const handleDateChange = (e) => {
    const { name, value } = e.target;
    setDateRange({
      ...dateRange,
      [name]: value,
    });
  };

  const requestSort = (key) => {
    let direction = "ascending";
    if (sortConfig.key === key && sortConfig.direction === "ascending") {
      direction = "descending";
    }
    setSortConfig({ key, direction });
  };

  const getClassNamesFor = (name) =>
    sortConfig.key === name ? "is-sorted" : "";

  const sortArrow = (name) => {
    if (sortConfig.key !== name) return "↕";
    return sortConfig.direction === "ascending" ? "↑" : "↓";
  };

  const sortAria = (name) => {
    if (sortConfig.key !== name) return "none";
    return sortConfig.direction === "ascending" ? "ascending" : "descending";
  };

  const viewOrderDetails = (order) => {
    setSelectedOrder(order);
    setDetailsModalOpen(true);
  };

  const updateOrderStatus = async (orderId, newStatus) => {
    toast.promise(
      updateOrderStatue(token, orderId, newStatus).then(async (res) => {
        if (res.data.success) {
          if (newStatus === "Delivered") {
            setOrders(
              orders.map((order) =>
                order._id === orderId
                  ? { ...order, status: newStatus, payment: "Paid" }
                  : order
              )
            );
          } else {
            setOrders(
              orders.map((order) =>
                order._id === orderId ? { ...order, status: newStatus } : order
              )
            );
          }
        } else {
          return Promise.reject(
            new Error(res.data.message || "An error occurred")
          ); // Reject promise to prevent success toast
        }
        return res.data;
      }),
      {
        pending: "Updating order status.",
        success: "Order status updated successfully.",
        error: "Could not update order status.",
      }
    );
  };

  // Filter and sort orders
  const filteredOrders = orders
    .filter((order) => {
      const matchesSearch =
        order._id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.customer.email.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        selectedStatus === "All" || order.status === selectedStatus;
      const matchesPayment =
        selectedPayment === "All" || order.payment === selectedPayment;

      const orderDate = new Date(order.date);
      const fromDate = dateRange.from ? new Date(dateRange.from) : null;
      const toDate = dateRange.to ? new Date(dateRange.to) : null;

      const matchesDateRange =
        (!fromDate || orderDate >= fromDate) &&
        (!toDate || orderDate <= toDate);

      return (
        matchesSearch && matchesStatus && matchesPayment && matchesDateRange
      );
    })
    .sort((a, b) => {
      if (sortConfig.key === "date") {
        const dateA = new Date(a.date);
        const dateB = new Date(b.date);
        return sortConfig.direction === "ascending"
          ? dateA - dateB
          : dateB - dateA;
      }

      if (sortConfig.key === "total") {
        return sortConfig.direction === "ascending"
          ? a.amount - b.amount
          : b.amount - a.amount;
      }

      if (a[sortConfig.key] < b[sortConfig.key]) {
        return sortConfig.direction === "ascending" ? -1 : 1;
      }
      if (a[sortConfig.key] > b[sortConfig.key]) {
        return sortConfig.direction === "ascending" ? 1 : -1;
      }
      return 0;
    });

  const activeFilterCount =
    (selectedStatus === "All" ? 0 : 1) +
    (selectedPayment === "All" ? 0 : 1) +
    (dateRange.from || dateRange.to ? 1 : 0);

  const clearFilters = () => {
    setSelectedStatus("All");
    setSelectedPayment("All");
    setDateRange({ from: "", to: "" });
  };

  return (
    <div className="order-management adm-page">
      <header className="order-management-header adm-page-header">
        <div>
          <h2 className="adm-page-title">Order Management</h2>
          <p className="order-count">
            Showing <strong>{filteredOrders.length}</strong> of{" "}
            <strong>{orders?.length || 0}</strong> orders
          </p>
        </div>
      </header>

      <div className="adm-toolbar">
        <div className="adm-search">
          <FiSearch className="adm-search-icon" aria-hidden="true" />
          <input
            type="text"
            placeholder="Search by customer name or email..."
            value={searchTerm}
            onChange={handleSearch}
            className="adm-search-input"
            aria-label="Search orders by customer"
          />
        </div>

        <div className="adm-toolbar-group">
          {activeFilterCount > 0 && (
            <button className="adm-btn adm-btn--ghost" onClick={clearFilters}>
              Clear filters
            </button>
          )}
          <button
            className="adm-btn adm-btn--secondary"
            onClick={toggleFilter}
            aria-expanded={filterOpen}
          >
            <FiFilter />
            <span>Filter</span>
            {filterOpen ? <FiChevronUp /> : <FiChevronDown />}
          </button>
        </div>
      </div>

      {filterOpen && (
        <section className="adm-card">
          <div className="adm-card-body filter-panel">
            <div className="filter-group">
              <span className="adm-label">Order Status</span>
              <div className="adm-segment">
                {statuses.map((status) => (
                  <button
                    key={status}
                    className={`adm-segment-btn ${
                      selectedStatus === status ? "is-active" : ""
                    }`}
                    aria-pressed={selectedStatus === status}
                    onClick={() => setSelectedStatus(status)}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-group">
              <span className="adm-label">Payment Status</span>
              <div className="adm-segment">
                {paymentStatuses.map((status) => (
                  <button
                    key={status}
                    className={`adm-segment-btn ${
                      selectedPayment === status ? "is-active" : ""
                    }`}
                    aria-pressed={selectedPayment === status}
                    onClick={() => setSelectedPayment(status)}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-group">
              <span className="adm-label">Date Range</span>
              <div className="date-range">
                <div className="date-input-group">
                  <label htmlFor="order-date-from">From</label>
                  <input
                    id="order-date-from"
                    className="adm-input"
                    type="date"
                    name="from"
                    value={dateRange.from}
                    onChange={handleDateChange}
                  />
                </div>
                <div className="date-input-group">
                  <label htmlFor="order-date-to">To</label>
                  <input
                    id="order-date-to"
                    className="adm-input"
                    type="date"
                    name="to"
                    value={dateRange.to}
                    onChange={handleDateChange}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="adm-card">
        <div className="adm-table-wrap">
          <table className="adm-table order-table">
            <thead>
              <tr>
                <th
                  onClick={() => requestSort("customer")}
                  className={`is-sortable ${getClassNamesFor("customer")}`}
                  aria-sort={sortAria("customer")}
                >
                  Customer
                  <span className="adm-sort-icon">
                    {sortArrow("customer")}
                  </span>
                </th>
                <th
                  onClick={() => requestSort("date")}
                  className={`is-sortable ${getClassNamesFor("date")}`}
                  aria-sort={sortAria("date")}
                >
                  Date
                  <span className="adm-sort-icon">{sortArrow("date")}</span>
                </th>
                <th
                  onClick={() => requestSort("total")}
                  className={`num is-sortable ${getClassNamesFor("total")}`}
                  aria-sort={sortAria("total")}
                >
                  Total
                  <span className="adm-sort-icon">{sortArrow("total")}</span>
                </th>
                <th
                  onClick={() => requestSort("status")}
                  className={`is-sortable ${getClassNamesFor("status")}`}
                  aria-sort={sortAria("status")}
                >
                  Status
                  <span className="adm-sort-icon">{sortArrow("status")}</span>
                </th>
                <th
                  onClick={() => requestSort("payment")}
                  className={`is-sortable ${getClassNamesFor("payment")}`}
                  aria-sort={sortAria("payment")}
                >
                  Payment
                  <span className="adm-sort-icon">{sortArrow("payment")}</span>
                </th>
                <th className="center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.length > 0 ? (
                filteredOrders.map((order) => (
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
                          className={`status-text ${String(order.status).toLowerCase()}`}
                        >
                          {order.status}
                        </span>
                      </span>
                    </td>
                    <td>
                      <span
                        className={`adm-badge adm-badge--${
                          PAYMENT_TONE[String(order.payment).toLowerCase()] ||
                          "placed"
                        }`}
                      >
                        {order.payment}
                      </span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="adm-icon-btn adm-icon-btn--info"
                          title="View order details"
                          aria-label={`View order for ${order.customer?.name}`}
                          onClick={() => viewOrderDetails(order)}
                        >
                          <FiEye />
                        </button>
                        <select
                          className="status-select"
                          value={order.status}
                          aria-label={`Change status for order from ${order.customer?.name}`}
                          onChange={(e) =>
                            updateOrderStatus(order._id, e.target.value)
                          }
                        >
                          <option value="Placed">Placed</option>
                          <option value="Processing">Processing</option>
                          <option value="Shipped">Shipped</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="adm-empty">
                    <p className="adm-empty-title">
                      {orders?.length === 0 ? "No orders yet" : "No matching orders"}
                    </p>
                    <p className="adm-empty-body">
                      {orders?.length === 0
                        ? "Orders will appear here as soon as customers check out."
                        : "Try clearing the filters or search box."}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Details Modal */}
      {detailsModalOpen && (
        <OrderDetailsModal
          order={selectedOrder}
          onClose={() => setDetailsModalOpen(false)}
          onUpdateStatus={(status) => {
            updateOrderStatus(selectedOrder._id, status);
            setDetailsModalOpen(false);
          }}
        />
      )}
    </div>
  );
};

export default OrderManagement;
