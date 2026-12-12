import { salePrice } from "../../../assets/catalog";
import { StoreContext } from "../../Context/StoreContext";
import { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { FaCcMastercard, FaCcPaypal, FaCcVisa, FaLock } from "react-icons/fa";
import { toast } from "react-toastify";
import "./CartSummary.css";

const CartSummary = () => {
  const { token, cartProducts, shippingCost, user } =
    useContext(StoreContext);
  const navigate = useNavigate();

  const hasItems = cartProducts.length > 0 && cartProducts.every((p) => p.quantity > 0);
  const safeSubtotal = cartProducts.reduce((sum, p) => sum + salePrice(p) * p.quantity, 0);

  const total = hasItems ? safeSubtotal + shippingCost : 0;

  const formatPrice = (price) =>
    (price || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    });

  const handleGoToCheckout = () => {
    if (!token) {
      toast.info("Please login to proceed to checkout.");
      navigate("/login");
    } else {
      navigate("/checkout", { state: { owner: user._id, items: cartProducts.map(({ _id, quantity, color, size }) => ({ _id, quantity, color, size })) } });
    }
  };

  return (
    <div
      className="cart-summary"
      data-aos="fade-up"
      data-aos-delay={100 + 2 * 50}
    >
      <h2 className="summary-title">Order Summary</h2>
      <div className="summary-row">
        <span>Subtotal</span>
        <span>{formatPrice(Math.floor(safeSubtotal))}</span>
      </div>
      <div className="summary-row">
        <span>Shipping</span>
        <span>{formatPrice(hasItems ? shippingCost : 0)}</span>
      </div>
      <div className="summary-total">
        <span>Total</span>
        <span>{formatPrice(Math.floor(total))}</span>
      </div>
      <button
        type="button"
        className="checkout-btn"
        disabled={!hasItems}
        onClick={handleGoToCheckout}
      >
        <FaLock /> Secure Checkout
      </button>
      {!hasItems && <p>Remove sold-out items to continue to checkout.</p>}
      <div className="payment-methods">
        <FaCcVisa />
        <FaCcMastercard />
        <FaCcPaypal />
      </div>
    </div>
  );
};

export default CartSummary;
