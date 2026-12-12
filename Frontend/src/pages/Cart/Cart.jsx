import TodaysForYou from "../../components/Home/TodaysForYou/TodaysForYou";
import CartSummary from "../../components/Cart/CartSummary/CartSummary";
import { StoreContext } from "../../components/Context/StoreContext";
import CartHeader from "../../components/Cart/CartHeader/CartHeader";
import CartItems from "../../components/Cart/CartItems/CartItems";
import EmptyCart from "../../components/Cart/EmptyCart/EmptyCart";
import { useContext } from "react";
import "./Cart.css";

const Cart = () => {
  const { cartProducts, toggleCart, clearCart, catalogStatus, authChecked, fetchProductsData } = useContext(StoreContext);
  if (!authChecked || catalogStatus === "loading") return <p className="catalog-empty-state" role="status">Loading your bag…</p>;
  if (catalogStatus === "error") return <div className="catalog-empty-state" role="alert"><p>Your bag could not be loaded.</p><button className="catalog-reset-btn" onClick={fetchProductsData}>Try again</button></div>;
  if (cartProducts.length === 0) {
    return <EmptyCart />;
  }

  return (
    <div className="cart-container" data-aos="fade-up">
      <CartHeader />
      <div className="cart-content">
        <div className="cart-items">
          <CartItems
            cartItems={cartProducts}
            removeFromCart={toggleCart}
            clearCart={clearCart}
          />
        </div>
        <div className="cart-sidebar">
          <CartSummary />
        </div>
      </div>
      <TodaysForYou />
    </div>
  );
};

export default Cart;
