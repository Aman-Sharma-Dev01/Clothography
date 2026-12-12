import { availableSelection, availableStock } from "../../assets/catalog";
import ProductReviewSection from "../../components/ViewProduct/ProductReviewSection/ProductReviewSection";
import SimilarProducts from "../../components/ViewProduct/SimilarProducts/SimilarProducts";
import TodaysForYou from "../../components/Home/TodaysForYou/TodaysForYou";
import { StoreContext } from "../../components/Context/StoreContext";
import { useContext, useEffect, useRef, useState, memo } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FiChevronLeft, FiChevronRight, FiMinus, FiPlus, FiShoppingBag, FiHeart, FiShield, FiTruck, FiRefreshCw } from "react-icons/fi";
import { FaHeart, FaStar } from "react-icons/fa";
import { toast } from "react-toastify";
import "./ViewProduct.css";

const ViewProduct = memo(() => {
  const {
    allProducts,
    cartData,
    toggleCart,
    wishlistData,
    toggleWishlist,
    user, catalogStatus, fetchProductsData,
    token,
  } = useContext(StoreContext);

  const navigate = useNavigate();
  const reviewsRef = useRef(null);

  const { id } = useParams();
  const [product, setProduct] = useState({});
  const [mainImage, setMainImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [imageFailed, setImageFailed] = useState(false);
  const [activeSection, setActiveSection] = useState("description");
  const [expanded, setExpanded] = useState(false);

  const [quantity, setQuantity] = useState(1);
  const selectedColorSizeStock = availableStock(product, selectedColor, selectedSize);
  const handleQuantityChange = (change) => setQuantity((prev) => Math.max(1, Math.min(selectedColorSizeStock, prev + change)));

  const toggleSection = (section) => {
    setActiveSection(activeSection === section ? null : section);
  };

  // Photos for the chosen colour. Products created before per-colour uploads
  // exist have no `colorImages`, so they fall back to the shared gallery and
  // keep behaving exactly as before.
const getColorImages = (product, color) => {
  if (!color) return product?.images || [];
  const match = product?.colorImages?.find((entry) => entry.color === color);
  return match?.images?.length > 0 ? match.images : product?.images || [];
};

  const maxSelectable = selectedColorSizeStock;
  const handleSelectColor = (color) => {
    const next = availableSelection(product, { color, size: selectedSize, quantity });
    setSelectedColor(next.color);
    setSelectedSize(next.size);
    setQuantity(next.quantity);
    setMainImage(0);
  };
  const handleSelectSize = (size) => {
    setSelectedSize(size);
    setQuantity(Math.min(quantity, availableStock(product, selectedColor, size)));
  };
  const selection = { color: selectedColor, size: selectedSize, quantity };

  const handleScrollToReviews = () => {
    if (reviewsRef.current) {
      const offset = 80;
      const element = reviewsRef.current;
      const y = element.getBoundingClientRect().top + window.pageYOffset - offset;
      window.scrollTo({ top: y, behavior: "smooth" });
      setExpanded(true);
    }
  };

  const handleBuyNow = () => {
    if (!token) {
      toast.info("Please sign in to proceed to checkout.");
      navigate("/login");
    } else {
      navigate("/checkout", { state: { owner: user._id, items: [{ _id: id, ...selection }] } });
    }
  };

  useEffect(() => {
    const found = allProducts.find((item) => item._id === id);
    setProduct(found || {});
    if (!found) return;
    const initial = availableSelection(found);
    setSelectedSize(initial.size);
    setSelectedColor(initial.color);
    setQuantity(initial.quantity);
    setMainImage(0);
    setExpanded(false);
  }, [allProducts, id]);

  // Gallery the main frame and thumbnail strip render: scoped to the chosen
  // colour when the admin uploaded per-colour photos.
  const activeImages = getColorImages(product, selectedColor);
  // Clamp instead of crashing: the index can briefly exceed the list length
  // while the colour change and the product load settle.
  const currentImageIndex = Math.min(mainImage, Math.max(activeImages.length - 1, 0));
  const currentImageUrl = activeImages[currentImageIndex]?.url;

  // A different colour means a different set of files, so a previously failed
  // URL must not keep the frame blank.
  useEffect(() => {
    setImageFailed(false);
  }, [currentImageUrl]);

  const isWishlisted = Boolean(wishlistData?.[product?._id]);
  const isInCart = Boolean(cartData?.[product?._id]);
  if (catalogStatus === "loading") return <p className="catalog-empty-state" role="status">Loading product…</p>;
  if (catalogStatus === "error") return <div className="catalog-empty-state" role="alert"><p>This product could not be loaded.</p><button className="catalog-reset-btn" onClick={fetchProductsData}>Try again</button></div>;
  if (!product._id || product._id !== id) return <div className="catalog-empty-state"><h1>Product unavailable</h1><Link to="/collection/All">Browse the collection</Link></div>;

  const currentPrice = product.discount
    ? Math.floor(product.price - (product.price * product.discount) / 100)
    : product.price;

  return (
    <div className="luxury-view-product-page">
      <div className="product-view-main">
        {/* Left Column: Visual Gallery */}
        <div className="product-gallery-pane">
          <div className="main-display-frame">
            {currentImageUrl && !imageFailed ? (
              <img
                src={currentImageUrl}
                alt={
                  selectedColor
                    ? `${product.name} in ${selectedColor}`
                    : product.name
                }
                className="main-display-img"
                onError={() => setImageFailed(true)}
              />
            ) : (
              <div className="main-display-fallback">
                <FiShoppingBag aria-hidden="true" />
                <p>Image unavailable for this color</p>
              </div>
            )}

            {/* Gallery Navigation Controls */}
            {activeImages.length > 1 && (
              <div className="gallery-step-arrows">
                <button
                  className="gallery-nav-btn prev"
                  disabled={currentImageIndex === 0}
                  onClick={() => setMainImage(currentImageIndex - 1)}
                  aria-label="Previous image"
                >
                  <FiChevronLeft />
                </button>
                <button
                  className="gallery-nav-btn next"
                  disabled={currentImageIndex === activeImages.length - 1}
                  onClick={() => setMainImage(currentImageIndex + 1)}
                  aria-label="Next image"
                >
                  <FiChevronRight />
                </button>
              </div>
            )}

            {/* Badges */}
            <div className="view-product-badges">
              {product.discount ? (
                <span className="view-pill-badge discount">-{product.discount}%</span>
              ) : null}
              {product.stock === 0 ? (
                <span className="view-pill-badge sold-out">SOLD OUT</span>
              ) : null}
            </div>

            {/* Wishlist Button */}
            <button
              className={`view-wishlist-toggle ${isWishlisted ? "active" : ""}`}
              onClick={() => toggleWishlist(product._id)}
              aria-label="Toggle Wishlist"
            >
              {isWishlisted ? <FaHeart className="text-danger" /> : <FiHeart />}
            </button>
          </div>

          {/* Thumbnail Navigation Strip -- scoped to the selected color */}
          {activeImages.length > 1 && (
            <div
              className="thumbnail-strip"
              role="group"
              aria-label={`${selectedColor || "Product"} image thumbnails`}
            >
              {activeImages.map((image, idx) => (
                <button
                  key={image._id || idx}
                  type="button"
                  className={`thumb-btn ${currentImageIndex === idx ? "active" : ""}`}
                  onClick={() => setMainImage(idx)}
                  aria-label={`View image ${idx + 1} of ${activeImages.length}`}
                  aria-current={currentImageIndex === idx}
                >
                  <img
                    src={image.url}
                    alt={`${product.name} thumbnail ${idx + 1}`}
                  />
                </button>
              ))}
            </div>
          )}

          {selectedColor && activeImages.length > 0 && (
            <p className="gallery-color-caption">
              Showing {activeImages.length} photo
              {activeImages.length === 1 ? "" : "s"} for{" "}
              <strong>{selectedColor}</strong>
            </p>
          )}
        </div>

        {/* Right Column: Information & Atelier Actions */}
        <div className="product-summary-pane">
          <span className="product-brand-line">CLOTHOGRAPHY ATELIER • {product.category || "COLLECTION"}</span>
          <h1 className="product-title-text">{product.name}</h1>

          {/* Pricing */}
          <div className="product-price-block">
            <span className="price-primary">
              &#8377;{currentPrice?.toLocaleString("en-IN")}
            </span>
            {product.discount ? (
              <span className="price-secondary">
                &#8377;{Math.floor(product.price)?.toLocaleString("en-IN")}
              </span>
            ) : null}
            {product.discount ? (
              <span className="discount-tag">SAVINGS APPLIED</span>
            ) : null}
          </div>

          {/* Ratings link */}
          {product?.reviews?.length > 0 && (
            <button className="rating-anchor" onClick={handleScrollToReviews}>
              <div className="rating-stars">
                {[...Array(5)].map((_, i) => (
                  <FaStar
                    key={i}
                    className={i < Math.floor(product.rating || 0) ? "star active" : "star"}
                  />
                ))}
              </div>
              <span className="rating-number">({product.reviews.length} {product.reviews.length === 1 ? "review" : "reviews"})</span>
            </button>
          )}

          {/* Stock Alert */}
          {product.status === "Low Stock" && product.stock > 0 && (
            <div className="stock-warning">
              Only {product.stock} items remaining in this production run.
            </div>
          )}

          <div className="product-attributes-divider" />

          {/* Color Selection */}
          {product?.colors && product.colors.length > 0 && (
            <div className="option-group">
              <div className="option-header">
                <span className="option-label">COLOR:</span>
                <span className="option-selected-val">{selectedColor}</span>
              </div>
              <div className="color-swatch-list">
                {product.colors.map((color) => {
                  // A color is unavailable if no size in that color has stock
                  const colorHasStock = (product.sizes?.length ? product.sizes : [""]).some(
                    (size) => availableStock(product, color, size) > 0
                  );
                  const soldOut = !colorHasStock;
                  return (
                    <button
                      key={color}
                      className={`color-swatch-btn ${selectedColor === color ? "active" : ""} ${soldOut ? "sold-out" : ""}`}
                      onClick={() => handleSelectColor(color)}
                      disabled={product.stock === 0 || soldOut}
                      title={
                        soldOut
                          ? `${color} — sold out`
                          : color
                      }
                      aria-label={`Select color ${color}${soldOut ? ", sold out" : ""}`}
                      aria-pressed={selectedColor === color}
                    >
                      <span className="swatch-circle" style={{ backgroundColor: color }} />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size Selection */}
          {product?.sizes && product.sizes.length > 0 && (
            <div className="option-group">
              <div className="option-header">
                <span className="option-label">SIZE:</span>
                <span className="option-selected-val">{selectedSize}</span>
              </div>
              <div className="size-selector-grid">
                {product.sizes.map((size) => {
                  const left = availableStock(product, selectedColor, size);
                  const soldOut = left === 0;
                  return (
                    <button
                      key={size}
                      className={`size-box-btn ${
                        selectedSize === size ? "active" : ""
                      } ${soldOut ? "sold-out" : ""}`}
                      onClick={() => handleSelectSize(size)}
                      disabled={product.stock === 0 || soldOut}
                      title={
                        left === null
                          ? size
                          : `${size} — ${soldOut ? "sold out" : `${left} left`}`
                      }
                      aria-label={`Select size ${size}${
                        left === null ? "" : `, ${left} in stock`
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
              {selectedSize && selectedColorSizeStock !== null && (
                <p className="size-stock-note">
                  {selectedColorSizeStock > 0
                    ? `${selectedColorSizeStock} left in ${selectedColor} / ${selectedSize}`
                    : `${selectedColor} / ${selectedSize} is sold out`}
                </p>
              )}
            </div>
          )}

          {/* Quantity Selector */}
          <div className="option-group">
            <span className="option-label">QUANTITY</span>
            <div className="quantity-stepper">
              <button
                className="step-btn"
                onClick={() => handleQuantityChange(-1)}
                disabled={quantity <= 1 || maxSelectable === 0}
                aria-label="Decrease quantity"
              >
                <FiMinus />
              </button>
              <span className="step-val">{quantity}</span>
              <button
                className="step-btn"
                onClick={() => handleQuantityChange(1)}
                disabled={maxSelectable === 0 || quantity >= maxSelectable}
                aria-label="Increase quantity"
              >
                <FiPlus />
              </button>
            </div>
            {maxSelectable > 0 && maxSelectable <= 5 && (
              <p className="size-stock-note">Only {maxSelectable} left</p>
            )}
          </div>

          {/* Primary Action Buttons */}
          <div className="product-cta-cluster">
            {product.stock > 0 && maxSelectable > 0 ? (
              <>
                <button
                  className={`atelier-add-bag-btn ${isInCart ? "added" : ""}`}
                  onClick={() => toggleCart(product._id, selection)}
                >
                  <FiShoppingBag />
                  <span>{isInCart ? "REMOVE FROM BAG" : "ADD TO SHOPPING BAG"}</span>
                </button>
                <button className="atelier-buy-now-btn" onClick={handleBuyNow}>
                  PROCEED TO ORDER
                </button>
              </>
            ) : (
              <button className="atelier-sold-out-btn" disabled>
                CURRENTLY UNAVAILABLE
              </button>
            )}
          </div>

          {/* Variant availability note for multi-color products */}
          {product?.colors && product.colors.length > 1 && product?.sizes && product.sizes.length > 0 && (
            <p className="variant-stock-hint" style={{ marginTop: 12, fontSize: "0.8rem", color: "var(--color-text-tertiary)" }}>
              Stock varies by colour and size combination. Select a colour to see available sizes.
            </p>
          )}

          {/* House Commitments */}
          <div className="house-commitments-grid">
            <div className="commitment-item">
              <FiTruck className="commitment-icon" />
              <div>
                <h6>Complimentary Delivery</h6>
                <p>Express worldwide shipping on all orders</p>
              </div>
            </div>
            <div className="commitment-item">
              <FiRefreshCw className="commitment-icon" />
              <div>
                <h6>Discreet Exchanges</h6>
                <p>14-day complimentary boutique returns</p>
              </div>
            </div>
            <div className="commitment-item">
              <FiShield className="commitment-icon" />
              <div>
                <h6>Authentic Craft</h6>
                <p>Certified artisanal finishing & materials</p>
              </div>
            </div>
          </div>

          {/* Accordion: Description & Features */}
          <div className="editorial-accordions">
            <div className="accordion-row">
              <button
                className="accordion-toggle"
                onClick={() => toggleSection("description")}
              >
                <span>SARTORIAL DETAILS</span>
                <span className="toggle-sign">{activeSection === "description" ? "—" : "+"}</span>
              </button>
              {activeSection === "description" && (
                <div className="accordion-body">
                  <p>{product.description || "Designed with immaculate attention to drape and form. Cut from high-grade textile tailored for durability and breathability."}</p>
                </div>
              )}
            </div>

            {product?.features && product.features.length > 0 && (
              <div className="accordion-row">
                <button
                  className="accordion-toggle"
                  onClick={() => toggleSection("features")}
                >
                  <span>SPECIFICATIONS & FABRICATION</span>
                  <span className="toggle-sign">{activeSection === "features" ? "—" : "+"}</span>
                </button>
                {activeSection === "features" && (
                  <div className="accordion-body">
                    <ul className="spec-list">
                      {product.features.map((feature, idx) => (
                        <li key={idx}>{feature}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Product Reviews Accordion Integration */}
            <ProductReviewSection
              product={product}
              setProduct={setProduct}
              reviewsRef={reviewsRef}
              expanded={expanded}
              setExpanded={setExpanded}
            />
          </div>
        </div>
      </div>

      {/* Similar Silhouettes */}
      {product?.category && <SimilarProducts currentId={id} category={product.category} />}

      {/* Curated Recommendations */}
      <TodaysForYou />

      {/* Mobile Sticky Bar */}
      <div className="mobile-product-sticky-bar">
        <div className="mobile-price-preview">
          <span className="mob-label">TOTAL</span>
          <span className="mob-amount">&#8377;{(currentPrice * quantity).toLocaleString("en-IN")}</span>
        </div>
        {maxSelectable > 0 ? (
          <button
            className={`mob-cta-btn ${isInCart ? "added" : ""}`}
            onClick={() => toggleCart(product._id, selection)}
          >
            <FiShoppingBag />
            <span>{isInCart ? "IN BAG" : "ADD TO BAG"}</span>
          </button>
        ) : (
          <button className="mob-cta-btn sold-out" disabled>
            SOLD OUT
          </button>
        )}
      </div>
    </div>
  );
});

export default ViewProduct;
