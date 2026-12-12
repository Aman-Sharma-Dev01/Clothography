import { FiX } from "react-icons/fi";
import "./OrderDetailsModal.css";
import {
  FaBox,
  FaCheckCircle,
  FaRegCreditCard,
  FaTimesCircle,
  FaTruck,
} from "react-icons/fa";

const STATUS_ACTIONS = [
  { status: "Placed", icon: <FaRegCreditCard /> },
  { status: "Processing", icon: <FaBox /> },
  { status: "Shipped", icon: <FaTruck /> },
  { status: "Delivered", icon: <FaCheckCircle /> },
  { status: "Cancelled", icon: <FaTimesCircle /> },
];

const OrderDetailsModal = ({ order, onClose, onUpdateStatus }) => {
  const currentStatus = String(order.status || "").toLowerCase();

  return (
    <div
      className="adm-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Order details"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="adm-modal order-details-modal">
        <div className="adm-modal-header">
          <h3 className="adm-modal-title">Order Details</h3>
          <button
            type="button"
            className="adm-modal-close"
            onClick={onClose}
            aria-label="Close order details"
          >
            <FiX />
          </button>
        </div>

        <div className="adm-modal-body">
          <section className="order-details-section">
            <h4>Customer</h4>
            <div className="admin-customer-details">
              <p>
                <span className="order-detail-key">Name</span>
                <span>{order.customer?.name}</span>
              </p>
              <p>
                <span className="order-detail-key">Email</span>
                <span>{order.customer?.email}</span>
              </p>
              <p>
                <span className="order-detail-key">Phone</span>
                <span>{order.customer?.phone}</span>
              </p>
            </div>
          </section>

          <section className="order-details-section">
            <h4>Shipping Address</h4>
            <div className="admin-address-details">
              <p>
                <span className="order-detail-key">Method</span>
                <span>{order.shippingMethod} Delivery</span>
              </p>
              <p>
                <span className="order-detail-key">Address</span>
                <span>{order.deliveryAddress}</span>
              </p>
            </div>
          </section>

          <section className="order-details-section">
            <h4>Summary</h4>
            <div className="admin-order-summary">
              <p>
                <span className="order-detail-key">Date</span>
                <span>{new Date(order.date).toLocaleDateString("en-IN")}</span>
              </p>
              <p>
                <span className="order-detail-key">Tracking Id</span>
                <span>{order.trackingId || "—"}</span>
              </p>
              <p>
                <span className="order-detail-key">Status</span>
                <span className={`adm-badge adm-badge--${currentStatus}`}>
                  {order.status}
                </span>
              </p>
              <p>
                <span className="order-detail-key">Payment Status</span>
                <span
                  className={`adm-badge adm-badge--${String(
                    order.payment || ""
                  ).toLowerCase()}`}
                >
                  {order.payment}
                </span>
              </p>
              <p>
                <span className="order-detail-key">Payment Method</span>
                <span>{order.paymentMethod}</span>
              </p>
            </div>
          </section>

          <section className="order-details-section scroll">
            <h4>
              Order Items <span className="adm-badge">{order.items.length}</span>
            </h4>
            <table className="order-items-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th className="num">Price</th>
                  <th className="num">Discount</th>
                  <th>Color</th>
                  <th>Size</th>
                  <th className="num">Qty</th>
                  <th className="num">Total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item, index) => (
                  <tr key={item._id || index}>
                    <td>{item.name}</td>
                    <td className="num">₹{Number(item.price).toFixed(2)}</td>
                    <td className="num">{item.discount ? `${item.discount}%` : "—"}</td>
                    <td>
                      <span className="order-item-color">
                        <span
                          className="order-item-color-circle"
                          style={{ backgroundColor: item.color }}
                          aria-hidden="true"
                        />
                        {item.color}
                      </span>
                    </td>
                    <td>{item.size}</td>
                    <td className="num">{item.quantity}</td>
                    <td className="num">
                      ₹
                      {item.discount
                        ? Math.floor(
                            (item.price - (item.price * item.discount) / 100) *
                              item.quantity
                          ).toFixed(2)
                        : (item.price * item.quantity).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan="6">Shipping</td>
                  <td className="num">
                    ₹
                    {(order.shippingMethod === "Standard" ? 60 : 120).toFixed(2)}
                  </td>
                </tr>
                <tr className="order-total-row">
                  <td colSpan="6">Total</td>
                  <td className="num">₹{Number(order.amount).toFixed(2)}</td>
                </tr>
              </tfoot>
            </table>
          </section>

          <section className="order-details-section">
            <h4>Update Order Status</h4>
            <div className="status-update-options">
              {STATUS_ACTIONS.map(({ status, icon }) => (
                <button
                  type="button"
                  key={status}
                  className={`status-update-btn ${
                    order.status === status ? "active" : ""
                  }`}
                  aria-pressed={order.status === status}
                  onClick={() => onUpdateStatus(status)}
                >
                  {icon}
                  <span>{status}</span>
                </button>
              ))}
            </div>
          </section>
        </div>

        <div className="adm-modal-footer">
          <button
            type="button"
            className="adm-btn adm-btn--ghost"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrderDetailsModal;