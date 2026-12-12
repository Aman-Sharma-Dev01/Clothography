import { availableStock } from "../../../assets/catalog";
import { StoreContext } from "../../Context/StoreContext";
import { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { FaArrowLeft } from "react-icons/fa6";
import { FaTrash } from "react-icons/fa";
import "./CartItems.css";

const PLACEHOLDER_IMAGE = "/images/Lazy-Image.png";

const getUnitPrice = (item) =>
  item.discount
    ? item.price - (item.price * item.discount) / 100
    : Math.floor(item.price);

const formatPrice = (value) =>
  Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });

const ColorOptions = ({ colors, selectedColor, onSelect, disabled }) => (
  <div className="cart-item-color-options">
    {colors.map((color) => (
      <button
        key={color}
        type="button"
        className={`cart-item-color-option ${
          selectedColor === color ? "selected" : ""
        }`}
        onClick={() => onSelect(color)}
        disabled={disabled(color)}
        title={color}
        aria-label={`Select color ${color}`}
        aria-pressed={selectedColor === color}
      >
        <span
          className="cart-item-color-circle"
          style={{ backgroundColor: color }}
        />
        <span className="color-name">{color}</span>
      </button>
    ))}
  </div>
);

const SizeOptions = ({ sizes, selectedSize, onSelect, disabled }) => (
  <div className="size-options">
    {sizes.map((size) => (
      <button
        key={size}
        type="button"
        className={`cart-item-size-option ${
          selectedSize === size ? "selected" : ""
        }`}
        onClick={() => onSelect(size)}
        disabled={disabled(size)}
        aria-label={`Select size ${size}`}
        aria-pressed={selectedSize === size}
      >
        {size}
      </button>
    ))}
  </div>
);

const CartItems = ({
  cartItems,
  removeFromCart,
  clearCart,
}) => {
  const { selectCartVariant } = useContext(StoreContext);
  const navigate = useNavigate();
  const handleBack = () => navigate("/collection/All");
  const handleCartDataToOrder = (key, value, id) => {
    const item = cartItems.find((product) => product._id === id);
    selectCartVariant(item, { ...item, [key]: value });
  };

  if (!cartItems || cartItems.length === 0) {
    return null;
  }

  return (
    <div className="cart-items-container" data-aos="fade-up">
      <div className="cart-items-header">
        <span className="product-col">Product</span>
        <span className="color-col">Colors</span>
        <span className="size-col">Sizes</span>
        <span className="price-col">Price</span>
        <span className="quantity-col">Quantity</span>
        <span className="total-col">Total</span>
        <span className="action-col" aria-hidden="true"></span>
      </div>

      <div className="cart-items-list">
        {cartItems.map((item) => {
          const quantity = item.quantity;
          const maxStock = availableStock(item, item.color, item.size);
          const isOutOfStock = !maxStock;
          // Show the photo of the colour selected in this row rather than
          // always the first gallery image.
          const selectedColorImage =
            item.colorImages?.find(
              (entry) => entry.color === item.color
            )?.images?.[0]?.url;
          const thumbnail = selectedColorImage || item.images?.[0]?.url;

          return (
            <div className="cart-item" key={item._id}>
              <div className="product-col">
                <div className="cart-item-image">
                  <img
                    src={thumbnail || PLACEHOLDER_IMAGE}
                    alt={item.name}
                    loading="lazy"
                  />
                  {item.discount ? (
                    <span className="discount-badge">-{item.discount}%</span>
                  ) : null}
                  {isOutOfStock ? (
                    <span className="out-of-stock">Out of Stock</span>
                  ) : null}
                </div>
                <div className="cart-product-details">
                  <h3>{item.name}</h3>
                  <div className="product-meta">
                    <span className="large-screen-product-colors">
                      <span className="meta-label">Color:</span>
                      <ColorOptions
                        colors={item.colors || []}
                        selectedColor={item.color}
                        onSelect={(color) =>
                          handleCartDataToOrder("color", color, item._id)
                        }
                        disabled={(color) => !(item.sizes?.length ? item.sizes : [""]).some((size) => availableStock(item, color, size) > 0)}
                      />
                    </span>
                    <span className="large-screen-product-sizes">
                      <span className="meta-label">Size:</span>
                      <SizeOptions
                        sizes={item.sizes || []}
                        selectedSize={item.size}
                        onSelect={(size) =>
                          handleCartDataToOrder("size", size, item._id)
                        }
                        disabled={(size) => !availableStock(item, item.color, size)}
                      />
                    </span>
                  </div>
                </div>
              </div>

              <div className="color-col">
                <ColorOptions
                  colors={item.colors || []}
                  selectedColor={item.color}
                  onSelect={(color) =>
                    handleCartDataToOrder("color", color, item._id)
                  }
                  disabled={(color) => !(item.sizes?.length ? item.sizes : [""]).some((size) => availableStock(item, color, size) > 0)}
                />
              </div>

              <div className="size-col">
                <SizeOptions
                  sizes={item.sizes || []}
                  selectedSize={item.size}
                  onSelect={(size) =>
                    handleCartDataToOrder("size", size, item._id)
                  }
                  disabled={(size) => !availableStock(item, item.color, size)}
                />
              </div>

              <div className="price-col">
                <div className="cart-item-price">
                  <span className="cart-item-current-price">
                    {formatPrice(Math.floor(getUnitPrice(item)))}
                  </span>
                  {item.discount ? (
                    <span className="original-price">
                      {formatPrice(item.price)}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="quantity-col">
                <div className="cart-quantity-control">
                  <button
                    type="button"
                    className="cart-quantity-btn minus"
                    onClick={() => {
                      handleCartDataToOrder(
                        "quantity",
                        Math.max(1, quantity - 1),
                        item._id
                      );

                    }}
                    disabled={quantity <= 1 || isOutOfStock}
                    aria-label={`Decrease quantity of ${item.name}`}
                  >
                    -
                  </button>
                  <input
                    type="number"
                    className="quantity-display"
                    value={quantity}
                    onChange={(e) => {
                      const next = Math.max(
                        1,
                        Math.min(
                          Math.trunc(Number(e.target.value)) || 1,
                          maxStock ?? Number.POSITIVE_INFINITY
                        )
                      );
                      handleCartDataToOrder("quantity", next, item._id);

                    }}
                    disabled={isOutOfStock}
                    min="1"
                    max={maxStock ?? undefined}
                    aria-label={`Quantity of ${item.name}`}
                  />
                  <button
                    type="button"
                    className="cart-quantity-btn plus"
                    onClick={() => {
                      const next = quantity + 1;
                      handleCartDataToOrder("quantity", next, item._id);

                    }}
                    disabled={
                      (maxStock !== null && quantity >= maxStock) ||
                      isOutOfStock
                    }
                    aria-label={`Increase quantity of ${item.name}`}
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="total-col">
                <span className="item-total">
                  {formatPrice(Math.floor(getUnitPrice(item) * quantity))}
                </span>
              </div>

              <div className="action-col">
                <button
                  type="button"
                  className="remove-btn"
                  onClick={() => removeFromCart(item._id)}
                  aria-label={`Remove ${item.name} from cart`}
                >
                  <FaTrash />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="cart-actions">
        <button type="button" className="continue-shopping" onClick={handleBack}>
          <FaArrowLeft />
          Continue Shopping
        </button>
        <button type="button" className="clear-cart" onClick={clearCart}>
          <FaTrash />
          Clear Cart
        </button>
      </div>
    </div>
  );
};

export default CartItems;
