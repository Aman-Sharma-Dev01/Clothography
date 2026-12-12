import { useState, useEffect, useMemo, useCallback, useContext, useRef } from "react";
import { StoreContext } from "../../components/Context/StoreContext";
import { getOrders } from "../../services/services";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  FaFilter,
  FaChevronRight,
  FaChevronLeft,
  FaBox,
  FaTruck,
  FaCheckCircle,
  FaTimesCircle,
  FaShippingFast,
  FaMapMarkerAlt,
  FaCalendarAlt,
  FaCreditCard,
  FaMoneyBillWave,
  FaRegCreditCard,
  FaCopy,
  FaRedo,
  FaExclamationTriangle,
  FaBoxOpen,
} from "react-icons/fa";
import OrderReviewsIntegration from "../../components/Orders/OrderReviewsIntegration/OrderReviewsIntegration";
import "./Orders.css";

/* ------------------------------------------------------------------ *
 * Status model. Timeline state is derived from `status` rather than
 * from `statusProgress`, so it stays correct even if that stored
 * number drifts out of sync.
 * ------------------------------------------------------------------ */

const STATUS_FLOW = ["Placed", "Processing", "Shipped", "Delivered"];

const STATUS_META = {
  Placed: { color: "#996666", Icon: FaRegCreditCard },
  Processing: { color: "#f59e0b", Icon: FaBox },
  Shipped: { color: "#3b82f6", Icon: FaTruck },
  Delivered: { color: "#10b981", Icon: FaCheckCircle },
  Cancelled: { color: "#ef4444", Icon: FaTimesCircle },
};

const FILTERS = ["all", ...STATUS_FLOW, "Cancelled"];

const PAYMENT_META = {
  Paid: { color: "#10b981" },
  Pending: { color: "#f59e0b" },
  Refunded: { color: "#8a7862" },
};

/* ---------------------------- helpers ----------------------------- */

const toNumber = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const formatINR = (value) =>
  toNumber(value).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

const statusMeta = (status) =>
  STATUS_META[status] || { color: "#6b7280", Icon: FaExclamationTriangle };

/** Short, stable reference the customer can quote to support. */
const orderRef = (order) =>
  order?.trackingId || (order?._id ? `ORD-${String(order._id).slice(-8)}` : "—");

/** Price of a single unit after the line's discount. */
const unitPrice = (item) => {
  const base = toNumber(item?.price);
  const pct = toNumber(item?.discount);
  return base - (base * pct) / 100;
};

const lineTotal = (item) => unitPrice(item) * Math.max(1, toNumber(item?.quantity));

const itemQty = (item) => Math.max(1, toNumber(item?.quantity));

/**
 * Shipping fee actually charged. `shippingMethod` is stored capitalised
 * ("Standard" / "Express"), so the comparison must be case-insensitive —
 * a plain `=== "express"` silently billed every order as Standard.
 */
const shippingFor = (method, standard, express) =>
  String(method ?? "").trim().toLowerCase() === "express" ? express : standard;

/**
 * Price breakdown derived from the stored line items rather than by
 * subtracting a guessed fee from the total, so a coupon shows up as its
 * own row instead of inflating the subtotal.
 */
const buildBreakdown = (order, shippingCost, expressShippingCost) => {
  const items = Array.isArray(order?.items) ? order.items : [];
  const itemsSubtotal = items.reduce((sum, item) => sum + lineTotal(item), 0);
  const shipping = shippingFor(
    order?.shippingMethod,
    shippingCost,
    expressShippingCost
  );
  const total = toNumber(order?.amount);

  // Anything the customer actually paid beyond items + shipping is a discount.
  // Stored prices are floats, so sub-rupee residue is rounding noise (e.g.
  // 719.1 + 60 = 779.1 against a stored total of 779) and must not surface
  // as a bogus "Discount ₹0.10" row.
  const rawDiscount = itemsSubtotal + shipping - total;
  const hasDiscount = total > 0 && rawDiscount >= 1;

  return {
    subtotal: hasDiscount
      ? itemsSubtotal
      : Math.max(0, Math.round((total - shipping) * 100) / 100),
    shipping,
    total,
    discount: hasDiscount ? Math.round(rawDiscount * 100) / 100 : 0,
  };
};

/** Splits the stored comma-separated address into readable lines. */
const addressLines = (address) =>
  String(address ?? "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

const hasPendingReviews = (order) =>
  order?.status === "Delivered" &&
  Array.isArray(order?.items) &&
  order.items.some((item) => item.reviewed !== true);

const stepState = (status, step) => {
  if (status === "Cancelled") {
    return step === "Placed" ? "done" : "cancelled";
  }
  const current = STATUS_FLOW.indexOf(status);
  const index = STATUS_FLOW.indexOf(step);
  if (current === -1 || index === -1) return "todo";
  if (index < current) return "done";
  if (index === current) return "current";
  return "todo";
};

/* ------------------------------------------------------------------ */

const Orders = () => {
  const { token, authChecked, shippingCost, expressShippingCost } =
    useContext(StoreContext);

  const [orders, setOrders] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [startExpanded, setStartExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const detailRef = useRef(null);
  const navigate = useNavigate();

  const isLoggedIn = Boolean(authChecked && token);

  const loadOrders = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const res = await getOrders(token);
      if (res?.data?.success) {
        const list = Array.isArray(res.data.orders) ? res.data.orders : [];
        // Newest first. Done explicitly rather than with Array.prototype
        // .toReversed(), which is ES2023 and absent on older browsers.
        setOrders(
          [...list].sort(
            (a, b) => new Date(b.date || 0) - new Date(a.date || 0)
          )
        );
      } else {
        setOrders([]);
        setLoadError(
          res?.data?.message || "We couldn't load your orders. Please try again."
        );
      }
    } catch (error) {
      setOrders([]);
      setLoadError(
        error?.response?.data?.message ||
          "We couldn't reach the server. Check your connection and try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  // Fetch only when identity changes — not every time an order is opened.
  useEffect(() => {
    if (!authChecked) return;
    if (!token) {
      setOrders([]);
      setIsLoading(false);
      return;
    }
    loadOrders();
  }, [authChecked, token, loadOrders]);

  // Derived, not duplicated state: the detail view always reflects the
  // freshest copy of the order (e.g. after a review marks it reviewed).
  const selectedOrder = useMemo(
    () => orders.find((order) => order._id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  const filteredOrders = useMemo(
    () =>
      statusFilter === "all"
        ? orders
        : orders.filter((order) => order.status === statusFilter),
    [orders, statusFilter]
  );

  const counts = useMemo(() => {
    const map = { all: orders.length };
    for (const key of FILTERS) {
      if (key === "all") continue;
      map[key] = orders.filter((order) => order.status === key).length;
    }
    return map;
  }, [orders]);

  const openOrder = useCallback((id, { focusReviews = false } = {}) => {
    setStartExpanded(focusReviews);
    setSelectedOrderId(id);
    // The list may have been scrolled down; start the detail view at the top.
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const closeOrder = useCallback(() => {
    setSelectedOrderId(null);
    setStartExpanded(false);
  }, []);

  useEffect(() => {
    // Keep the review section reachable when opened straight from a card.
    if (!selectedOrder || !startExpanded) return;
    const id = window.setTimeout(() => {
      document
        .querySelector(".order-reviews-section")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 120);
    return () => window.clearTimeout(id);
  }, [selectedOrder, startExpanded]);

  const copyTrackingId = async (trackingId) => {
    try {
      await navigator.clipboard.writeText(trackingId);
      toast.success("Tracking ID copied to clipboard");
    } catch {
      toast.error("Couldn't copy the tracking ID");
    }
  };

  /* ------------------------------ render ------------------------------ */

  if (!authChecked) {
    return (
      <div className="orders-container orders-container--centered">
        <div className="orders-skeleton-grid" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="orders-skeleton-card" />
          ))}
        </div>
        <span className="visually-hidden">Checking your session…</span>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="orders-container">
        <div className="no-orders" data-aos="fade-up">
          <div className="no-orders-icon">
            <FaBoxOpen />
          </div>
          <h2>Sign in to see your orders</h2>
          <p>Your order history and tracking live in your account.</p>
          <button
            className="luxury-btn"
            onClick={() => navigate("/login")}
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="orders-container">
        <div className="orders-title-skeleton" aria-hidden="true" />
        <div className="orders-skeleton-grid" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="orders-skeleton-card" />
          ))}
        </div>
        <span className="visually-hidden">Loading your orders…</span>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="orders-container">
        <div className="no-orders" data-aos="fade-up">
          <div className="no-orders-icon">
            <FaExclamationTriangle />
          </div>
          <h2>Something went wrong</h2>
          <p>{loadError}</p>
          <button className="luxury-btn" onClick={loadOrders}>
            <FaRedo />
            <span>Try Again</span>
          </button>
        </div>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="orders-container">
        <div className="no-orders" data-aos="fade-up">
          <div className="no-orders-icon">
            <FaBoxOpen />
          </div>
          <h2>No orders yet</h2>
          <p>Once you place an order it will appear here with live tracking.</p>
          <Link to="/collection/All" className="luxury-btn">
            Start Shopping
          </Link>
        </div>
      </div>
    );
  }

  /* ------------------------------ list view ------------------------------ */

  if (!selectedOrder) {
    return (
      <div className="orders-container" data-aos="fade-up">
        <div className="orders-header">
          <div>
            <h1 className="orders-title">Your Orders</h1>
            <p className="orders-count">
              {orders.length} {orders.length === 1 ? "order" : "orders"}
            </p>
          </div>
          <div className="orders-actions">
            <button
              type="button"
              className={`filter-toggle-btn ${showFilters ? "active" : ""}`}
              onClick={() => setShowFilters((open) => !open)}
              aria-expanded={showFilters}
              aria-controls="orders-filters"
            >
              <FaFilter />
              <span>Filter</span>
            </button>
          </div>
        </div>

        <div
          id="orders-filters"
          className={`filter-pills ${showFilters ? "filter-pills--open" : ""}`}
        >
          {FILTERS.map((key) => {
            const isAll = key === "all";
            const label = isAll ? "All" : key;
            const empty = counts[key] === 0;
            return (
              <button
                type="button"
                key={key}
                className={`filter-pill ${statusFilter === key ? "active" : ""}`}
                onClick={() => setStatusFilter(key)}
                aria-pressed={statusFilter === key}
              >
                {label}
                <span className="filter-pill-count">{counts[key]}</span>
                {empty && <span className="visually-hidden">no orders</span>}
              </button>
            );
          })}
        </div>

        {filteredOrders.length === 0 ? (
          <div className="no-orders">
            <div className="no-orders-icon">
              <FaBox />
            </div>
            <h2>No {statusFilter.toLowerCase()} orders</h2>
            <p>Try a different status filter to see your other orders.</p>
            <button
              type="button"
              className="luxury-btn"
              onClick={() => {
                setStatusFilter("all");
                setShowFilters(false);
              }}
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="orders-grid">
            {filteredOrders.map((order, index) => {
              const { color, Icon } = statusMeta(order.status);
              const reviewable = hasPendingReviews(order);
              const itemCount = Array.isArray(order.items) ? order.items.length : 0;

              return (
                <article
                  key={order._id}
                  className="order-card"
                  data-aos="fade-up"
                  data-aos-delay={Math.min(index, 6) * 50}
                >
                  <button
                    type="button"
                    className="order-card-open"
                    onClick={() => openOrder(order._id)}
                    aria-label={`View details for order ${orderRef(order)}`}
                  >
                    <div className="order-card-header">
                      <div className="order-id">
                        <span>Order</span>
                        <span className="order-id-value">{orderRef(order)}</span>
                      </div>
                      <span
                        className="order-status"
                        style={{
                          backgroundColor: `${color}1f`,
                          color,
                          borderColor: `${color}33`,
                        }}
                      >
                        <Icon aria-hidden="true" />
                        <span>{order.status || "Unknown"}</span>
                      </span>
                    </div>

                    {order.status !== "Cancelled" && (
                      <div
                        className="order-progress"
                        role="progressbar"
                        aria-valuenow={toNumber(order.statusProgress)}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label="Fulfilment progress"
                      >
                        <div className="progress-bar">
                          <div
                            className="progress-fill"
                            style={{
                              width: `${toNumber(order.statusProgress)}%`,
                              backgroundColor: color,
                            }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="order-items-preview">
                      <div className="order-items-images">
                        {(order.items || []).slice(0, 4).map((item, i) => (
                          <div
                            key={item._id || `${item.name}-${i}`}
                            className="item-image-container"
                            style={{ zIndex: 10 - i }}
                          >
                            <img
                              src={item.image || "/images/Lazy-Image.png"}
                              alt={item.name || "Product"}
                              loading="lazy"
                              onError={(e) => {
                                e.currentTarget.src =
                                  "/images/Lazy-Image.png";
                              }}
                            />
                            {toNumber(item.discount) > 0 && (
                              <span className="item-discount">
                                {toNumber(item.discount)}%
                              </span>
                            )}
                          </div>
                        ))}
                        {itemCount > 4 && (
                          <div className="more-items">+{itemCount - 4}</div>
                        )}
                      </div>
                      <span className="order-items-count">
                        {itemCount} {itemCount === 1 ? "item" : "items"}
                      </span>
                    </div>

                    <div className="order-meta">
                      <div className="order-meta-item">
                        <FaCalendarAlt aria-hidden="true" />
                        <span>{formatDate(order.date)}</span>
                      </div>
                      <div className="order-meta-item">
                        <FaShippingFast aria-hidden="true" />
                        <span>{order.shippingMethod || "Standard"}</span>
                      </div>
                      <div className="order-total">
                        <span>{"\u20B9"}{formatINR(order.amount)}</span>
                      </div>
                    </div>
                  </button>

                  <div className="order-card-footer">
                    {reviewable && (
                      <button
                        type="button"
                        className="view-details-btn view-details-btn--review"
                        onClick={(e) => {
                          e.stopPropagation();
                          openOrder(order._id, { focusReviews: true });
                        }}
                      >
                        <span>Write Reviews</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="view-details-btn"
                      onClick={() => openOrder(order._id)}
                    >
                      <span>View Details</span>
                      <FaChevronRight aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  /* ----------------------------- detail view ----------------------------- */

  const { color, Icon: StatusIcon } = statusMeta(selectedOrder.status);
  const breakdown = buildBreakdown(
    selectedOrder,
    shippingCost,
    expressShippingCost
  );
  const address = addressLines(selectedOrder.deliveryAddress);
  const payment = selectedOrder.payment || "Pending";
  const paymentColor = (PAYMENT_META[payment] || { color: "#6b7280" }).color;
  const cancelled = selectedOrder.status === "Cancelled";
  const itemTotalCount = (selectedOrder.items || []).reduce(
    (sum, item) => sum + itemQty(item),
    0
  );

  return (
    <div className="orders-container" data-aos="fade-up">
      <div className="order-detail-header" ref={detailRef}>
        <button type="button" className="back-button" onClick={closeOrder}>
          <FaChevronLeft aria-hidden="true" />
          <span>Back to Orders</span>
        </button>
      </div>

      <div className="order-detail-content">
        <div className="order-detail-main">
          <section className="order-summary-card">
            <div className="order-summary-header">
              <div>
                <span className="order-summary-header-id">
                  {orderRef(selectedOrder)}
                </span>
                <p className="order-summary-header-date">
                  Placed on {formatDate(selectedOrder.date)}
                </p>
              </div>
              <span
                className="order-status order-status--large"
                style={{
                  backgroundColor: `${color}1f`,
                  color,
                  borderColor: `${color}33`,
                }}
              >
                <StatusIcon aria-hidden="true" />
                <span>{selectedOrder.status || "Unknown"}</span>
              </span>
            </div>

            {cancelled ? (
              <div className="order-cancelled-note">
                <FaTimesCircle aria-hidden="true" />
                <p>
                  This order was cancelled. Any amount paid has been refunded to
                  your original payment method.
                </p>
              </div>
            ) : (
              <div className="order-timeline">
                <ol className="timeline-steps">
                  <li
                    className="timeline-track"
                    aria-hidden="true"
                    style={{ "--step-color": color }}
                  >
                    <span
                      className="timeline-progress"
                      // Exposed as a custom property so the stylesheet can
                      // drive it horizontally on desktop, vertically on mobile.
                      style={{
                        "--progress": `${toNumber(selectedOrder.statusProgress)}%`,
                        backgroundColor: color,
                      }}
                    />
                  </li>
                  {STATUS_FLOW.map((step) => {
                    const stepIcon = {
                      Placed: FaBox,
                      Processing: FaBox,
                      Shipped: FaTruck,
                      Delivered: FaCheckCircle,
                    }[step];
                    const StepIcon = stepIcon;
                    const state = stepState(selectedOrder.status, step);
                    return (
                      <li
                        key={step}
                        className={`timeline-step timeline-step--${state}`}
                        style={{ "--step-color": color }}
                        aria-current={state === "current" ? "step" : undefined}
                      >
                        <span className="step-icon">
                          <StepIcon aria-hidden="true" />
                        </span>
                        <span className="step-label">{step}</span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
          </section>

          <div className="order-info-grid">
            <section className="info-card">
              <div className="info-card-header">
                <FaMapMarkerAlt aria-hidden="true" />
                <h3>Shipping Address</h3>
              </div>
              <div className="info-card-content">
                {address.length ? (
                  <address className="info-address">
                    {address.map((line, i) => (
                      <span key={i}>{line}</span>
                    ))}
                  </address>
                ) : (
                  <p>No address on file</p>
                )}
              </div>
            </section>

            <section className="info-card">
              <div className="info-card-header">
                {/card|online|netbanking/i.test(selectedOrder.paymentMethod || "") ? (
                  <FaCreditCard aria-hidden="true" />
                ) : (
                  <FaMoneyBillWave aria-hidden="true" />
                )}
                <h3>Payment</h3>
              </div>
              <div className="info-card-content">
                <p>{selectedOrder.paymentMethod || "Not recorded"}</p>
                <span
                  className="payment-pill"
                  style={{
                    backgroundColor: `${paymentColor}1f`,
                    color: paymentColor,
                    borderColor: `${paymentColor}33`,
                  }}
                >
                  {payment}
                </span>
              </div>
            </section>

            <section className="info-card">
              <div className="info-card-header">
                <FaShippingFast aria-hidden="true" />
                <h3>Shipping</h3>
              </div>
              <div className="info-card-content">
                <p>
                  {selectedOrder.shippingMethod
                    ? `${selectedOrder.shippingMethod} delivery`
                    : "Standard delivery"}
                </p>
                {selectedOrder.trackingId && (
                  <div className="tracking-id">
                    <span className="tracking-id-label">Tracking ID</span>
                    <span className="tracking-id-value">
                      {selectedOrder.trackingId}
                    </span>
                    <button
                      type="button"
                      className="copy-btn"
                      onClick={() => copyTrackingId(selectedOrder.trackingId)}
                      aria-label="Copy tracking ID"
                    >
                      <FaCopy aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </section>
          </div>

          <section className="order-items-card">
            <div className="order-items-card-header">
              <h3>Order Items</h3>
              <span className="order-items-card-count">
                {itemTotalCount} {itemTotalCount === 1 ? "unit" : "units"}
              </span>
            </div>
            <div className="order-items-list">
              {(selectedOrder.items || []).map((item, index) => (
                <div
                  key={item._id || `${item.name}-${index}`}
                  className="order-item"
                >
                  <div className="item-image">
                    <img
                      src={item.image || "/images/Lazy-Image.png"}
                      alt={item.name || "Product"}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.src =
                          "/images/Lazy-Image.png";
                      }}
                    />
                    {toNumber(item.discount) > 0 && (
                      <span className="item-discount">
                        {toNumber(item.discount)}% off
                      </span>
                    )}
                  </div>
                  <div className="item-details">
                    <h4>{item.name || "Product"}</h4>
                    <div className="item-meta">
                      {item.color && (
                        <span className="item-meta-chip">
                          <span
                            className="color-dot"
                            style={{ backgroundColor: item.color }}
                            aria-hidden="true"
                          />
                          {item.color}
                        </span>
                      )}
                      {item.size && (
                        <span className="item-meta-chip">Size {item.size}</span>
                      )}
                      <span className="item-meta-chip">
                        Qty {itemQty(item)}
                      </span>
                    </div>
                    <Link
                      to={`/product/${item.productId}`}
                      className="item-view-link"
                    >
                      View product
                    </Link>
                  </div>
                  <div className="item-price">
                    <span className="current-price">
                      {"\u20B9"}
                      {formatINR(unitPrice(item))}
                    </span>
                    {toNumber(item.discount) > 0 && (
                      <span className="original-price">
                        {"\u20B9"}
                        {formatINR(item.price)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <OrderReviewsIntegration
            order={selectedOrder}
            setOrders={setOrders}
            startExpanded={startExpanded}
          />
        </div>

        <aside className="order-detail-sidebar">
          <section className="price-summary-card">
            <h3>Price Details</h3>
            <div className="price-summary">
              <div className="price-row">
                <span>Subtotal</span>
                <span>{"\u20B9"}{formatINR(breakdown.subtotal)}</span>
              </div>
              {breakdown.discount > 0 && (
                <div className="price-row price-row--discount">
                  <span>Discount</span>
                  <span>−{"\u20B9"}{formatINR(breakdown.discount)}</span>
                </div>
              )}
              <div className="price-row">
                <span>Shipping</span>
                <span>
                  {breakdown.shipping > 0
                    ? `\u20B9${formatINR(breakdown.shipping)}`
                    : "Free"}
                </span>
              </div>
              <div className="price-row price-row--total">
                <span>Total</span>
                <span>{"\u20B9"}{formatINR(breakdown.total)}</span>
              </div>
            </div>
          </section>

          <section className="help-card">
            <h3>Need Help?</h3>
            <p>
              Questions about this order? Our client services team can help with
              delivery, returns or exchanges.
            </p>
            <Link to="/contact" className="text-button">
              Contact Support
            </Link>
            <span className="help-card-ref">
              Quote reference {orderRef(selectedOrder)}
            </span>
          </section>
        </aside>
      </div>
    </div>
  );
};

export default Orders;