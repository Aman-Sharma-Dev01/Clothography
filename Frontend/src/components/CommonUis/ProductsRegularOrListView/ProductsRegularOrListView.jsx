import { useContext, memo } from "react";
import { StoreContext } from "../../Context/StoreContext";
import { Link } from "react-router-dom";
import { FiHeart, FiShoppingBag, FiRotateCcw } from "react-icons/fi";
import { FaHeart } from "react-icons/fa";
import "./ProductsRegularOrListView.css";

const ProductsRegularOrListView = memo(({ products }) => {
  const {
    viewMode,
    allProducts, catalogStatus, fetchProductsData, search, setSearch, getActiveFiltersCount,
    wishlistData,
    toggleWishlist,
    cartData,
    toggleCart,
    clearAllFilters,
  } = useContext(StoreContext);

  if (catalogStatus === "loading") return <p role="status" className="catalog-empty-state">Loading collection…</p>;
  if (catalogStatus === "error") return (
    <div className="catalog-empty-state" role="alert">
      <h2>Collection unavailable</h2>
      <p>We couldn’t load the products.</p>
      <button className="catalog-reset-btn" onClick={fetchProductsData}>Try again</button>
    </div>
  );
  if (!allProducts.length) return (
    <div className="catalog-empty-state">
      <h2 className="empty-state-title">No products available yet</h2>
      <p className="empty-state-text">New arrivals will appear here when the collection is published.</p>
      <Link to="/" className="catalog-reset-btn">Return home</Link>
    </div>
  );
  const canReset = Boolean(search || getActiveFiltersCount());
  return (
    <>
      <div className={`catalog-products-container ${viewMode === "list" ? "catalog-list-view" : "catalog-grid-view"}`}>
        {products?.map((product) => {
          const isWishlisted = Boolean(wishlistData?.[product._id]);
          const isInCart = Boolean(cartData?.[product._id]);
          const discountPrice = product.discount
            ? Math.floor(product.price - (product.price * product.discount) / 100)
            : null;

          return (
            <div key={product._id} className="catalog-product-card">
              <div className="catalog-card-media">
                <Link to={`/product/${product._id}`} className="catalog-image-link">
                  <img
                    src={product?.images?.[0]?.url || "/images/Lazy-Image.png"}
                    alt={product.name}
                    className="catalog-main-img"
                    loading="lazy"
                  />
                  {product?.images?.[1]?.url && (
                    <img
                      src={product.images[1].url}
                      alt={product.name}
                      className="catalog-hover-img"
                      loading="lazy"
                    />
                  )}
                </Link>

                {/* Status Badges */}
                <div className="catalog-badge-stack">
                  {product.discount ? (
                    <span className="catalog-badge discount">-{product.discount}%</span>
                  ) : null}
                  {product.stock === 0 ? (
                    <span className="catalog-badge out-of-stock">SOLD OUT</span>
                  ) : product.tags?.includes("New") ? (
                    <span className="catalog-badge new">NEW</span>
                  ) : null}
                </div>

                {/* Wishlist Button */}
                <button
                  className={`catalog-wishlist-btn ${isWishlisted ? "active" : ""}`}
                  onClick={() => toggleWishlist(product._id)}
                  aria-label="Wishlist"
                >
                  {isWishlisted ? <FaHeart className="text-danger" /> : <FiHeart />}
                </button>

                {/* Quick Add to Bag on Grid */}
                {product.stock > 0 && (
                  <button
                    className={`catalog-quick-bag-btn ${isInCart ? "added" : ""}`}
                    onClick={() => toggleCart(product._id)}
                  >
                    <FiShoppingBag />
                    <span>{isInCart ? "IN BAG" : "ADD TO BAG"}</span>
                  </button>
                )}
              </div>

              {/* Product Info */}
              <div className="catalog-product-info">
                <div className="info-main">
                  <span className="catalog-product-category">{product.category || "Atelier"}</span>
                  <Link to={`/product/${product._id}`} className="catalog-product-title">
                    {product.name}
                  </Link>

                  <div className="catalog-price-row">
                    {discountPrice !== null ? (
                      <>
                        <span className="catalog-price-now">&#8377;{discountPrice.toLocaleString("en-IN")}</span>
                        <span className="catalog-price-was">&#8377;{Math.floor(product.price).toLocaleString("en-IN")}</span>
                      </>
                    ) : (
                      <span className="catalog-price-now">&#8377;{product.price.toLocaleString("en-IN")}</span>
                    )}
                  </div>
                </div>

                {/* Extra info for list view */}
                {viewMode === "list" && (
                  <div className="list-view-extra">
                    {product.description && (
                      <p className="list-description">{product.description}</p>
                    )}
                    <div className="list-actions">
                      <Link to={`/product/${product._id}`} className="list-view-details-btn">
                        VIEW DETAILS
                      </Link>
                      {product.stock > 0 && (
                        <button
                          className={`list-add-bag-btn ${isInCart ? "added" : ""}`}
                          onClick={() => toggleCart(product._id)}
                        >
                          <FiShoppingBag />
                          <span>{isInCart ? "IN BAG" : "ADD TO BAG"}</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {products?.length === 0 && (
        <div className="catalog-empty-state">
          <h4 className="empty-state-title">{canReset ? "No matching products" : "This collection is empty"}</h4>
          <p className="empty-state-text">
            {canReset ? "Try another search or clear your filters." : "Explore the rest of the collection."}
          </p>
          {canReset ? <button className="catalog-reset-btn" onClick={() => { clearAllFilters(); setSearch(""); }}>
            <FiRotateCcw />
            <span>CLEAR SEARCH AND FILTERS</span>
          </button> : <Link to="/collection/All" className="catalog-reset-btn">Browse all products</Link>}
        </div>
      )}
    </>
  );
});

export default ProductsRegularOrListView;
