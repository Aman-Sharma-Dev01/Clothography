import OrderItemReview from "../OrderItemReview/OrderItemReview";
import { FaChevronDown } from "react-icons/fa";
import { useState } from "react";
import "./OrderReviewsIntegration.css";

const OrderReviewsIntegration = ({ order, setOrders, startExpanded = false }) => {
  const [expandReviews, setExpandReviews] = useState(startExpanded);

  // Only show review option for delivered orders
  if (order.status !== "Delivered") {
    return null;
  }

  const pendingCount = (order.items || []).filter(
    (item) => item.reviewed !== true
  ).length;

  return (
    <div className="order-reviews-section">
      <div className="order-reviews-header">
        <h3>Product Reviews</h3>
        <p>
          {pendingCount > 0
            ? `You have ${pendingCount} ${
                pendingCount === 1 ? "product" : "products"
              } to review`
            : "Thanks for reviewing your purchases"}
        </p>

        <button
          type="button"
          className="toggle-reviews-button"
          onClick={() => setExpandReviews((open) => !open)}
          aria-expanded={expandReviews}
        >
          {expandReviews ? "Hide Review Forms" : "Write Reviews"}
          <FaChevronDown
            style={{
              transform: expandReviews ? "rotate(180deg)" : "rotate(0deg)",
              transition: "transform 0.3s ease",
            }}
          />
        </button>
      </div>

      {expandReviews && (
        <div className="order-reviews-items">
          {(order.items || []).map((item, index) => (
            <OrderItemReview
              key={item._id || `${item.name}-${index}`}
              item={item}
              orderId={order._id}
              setOrders={setOrders}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default OrderReviewsIntegration;