import "./CartHeader.css";
import { memo } from "react";

const CartHeader = memo(() => {
  return (
    <div className="luxury-cart-header">
      <span className="cart-header-eyebrow">CLOTHOGRAPHY ATELIER</span>
      <h1 className="cart-header-title">Shopping Bag</h1>
      <div className="cart-header-line" />
    </div>
  );
});

export default CartHeader;
