import FlashSale from "../../Home/FlashSale/FlashSale";
import CartHeader from "../CartHeader/CartHeader";
import { FiShoppingBag } from "react-icons/fi";
import { Link } from "react-router-dom";
import { memo } from "react";
import "./EmptyCart.css";

const EmptyCart = memo(() => {
  return (
    <div className="luxury-empty-cart-page">
      <div className="cart-container">
        <CartHeader />
        <div className="empty-cart-stage">
          <div className="empty-bag-icon-wrap">
            <FiShoppingBag />
          </div>
          <h2 className="empty-bag-title">Your shopping bag is empty</h2>
          <p className="empty-bag-desc">
            Discover curated contemporary silhouettes tailored for effortless elegance.
          </p>
          <Link to="/collection/All" className="empty-bag-cta">
            EXPLORE THE COLLECTION
          </Link>
        </div>
      </div>
      <FlashSale />
    </div>
  );
});

export default EmptyCart;
