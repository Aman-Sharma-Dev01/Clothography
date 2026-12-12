import { StoreContext } from "../../components/Context/StoreContext";
import { useContext, memo } from "react";
import { FiShoppingBag, FiTrash2, FiHeart } from "react-icons/fi";
import { Link } from "react-router-dom";
import "./Wishlist.css";

const Wishlist = memo(() => {
  const {
    toggleWishlist,
    toggleCart,
    cartData,
    authChecked, catalogStatus, fetchProductsData,
    wishlistProducts,
  } = useContext(StoreContext);

  if (!authChecked || catalogStatus === "loading") return <p className="catalog-empty-state" role="status">Loading saved items…</p>;
  if (catalogStatus === "error") return <div className="catalog-empty-state" role="alert"><p>Saved items could not be loaded.</p><button className="catalog-reset-btn" onClick={fetchProductsData}>Try again</button></div>;
  return (
    <div className="luxury-wishlist-page">
      <div className="wishlist-container">
        <header className="wishlist-header">
          <span className="wishlist-eyebrow">CLOTHOGRAPHY ATELIER</span>
          <h1 className="wishlist-title">Saved Creations</h1>
          <span className="wishlist-count-badge">
            {wishlistProducts?.length || 0} {wishlistProducts?.length === 1 ? "Piece" : "Pieces"}
          </span>
        </header>

        {(!wishlistProducts || wishlistProducts.length === 0) ? (
          <div className="empty-wishlist-state">
            <div className="empty-wishlist-icon">
              <FiHeart />
            </div>
            <h2 className="empty-wishlist-heading">Your Saved List is Empty</h2>
            <p className="empty-wishlist-text">
              Save your favorite silhouettes to curate your seasonal capsule wardrobe.
            </p>
            <Link to="/collection/All" className="wishlist-explore-btn">
              EXPLORE THE COLLECTION
            </Link>
          </div>
        ) : (
          <div className="wishlist-grid">
            {wishlistProducts.map((item) => {
              const isInCart = Boolean(cartData?.[item._id]);
              const discountPrice = item.discount
                ? Math.floor(item.price - (item.price * item.discount) / 100)
                : null;

              return (
                <div key={item._id} className="wishlist-card">
                  <div className="wishlist-media">
                    <Link to={`/product/${item._id}`} className="wishlist-img-link">
                      <img
                        src={item?.images?.[0]?.url || "/images/Lazy-Image.png"}
                        alt={item.name}
                        className="wishlist-main-img"
                        loading="lazy"
                      />
                      {item?.images?.[1]?.url && (
                        <img
                          src={item.images[1].url}
                          alt={item.name}
                          className="wishlist-hover-img"
                          loading="lazy"
                        />
                      )}
                    </Link>

                    {/* Remove from wishlist */}
                    <button
                      className="wishlist-remove-action"
                      onClick={() => toggleWishlist(item._id)}
                      title="Remove from saved items"
                      aria-label="Remove item"
                    >
                      <FiTrash2 />
                    </button>

                    {/* Stock / Discount Badges */}
                    <div className="wishlist-badge-stack">
                      {item.discount ? (
                        <span className="wishlist-pill-badge discount">-{item.discount}%</span>
                      ) : null}
                      {item.stock === 0 ? (
                        <span className="wishlist-pill-badge sold-out">SOLD OUT</span>
                      ) : null}
                    </div>

                    {/* Quick Add to Bag on Grid */}
                    {item.stock > 0 && (
                      <button
                        className={`wishlist-quick-bag-btn ${isInCart ? "added" : ""}`}
                        onClick={() => toggleCart(item._id)}
                      >
                        <FiShoppingBag />
                        <span>{isInCart ? "IN BAG" : "ADD TO BAG"}</span>
                      </button>
                    )}
                  </div>

                  {/* Info */}
                  <div className="wishlist-card-info">
                    <span className="wishlist-category-label">{item.category || "Atelier"}</span>
                    <Link to={`/product/${item._id}`} className="wishlist-product-title">
                      {item.name}
                    </Link>

                    <div className="wishlist-price-row">
                      {discountPrice !== null ? (
                        <>
                          <span className="wishlist-price-now">&#8377;{discountPrice.toLocaleString("en-IN")}</span>
                          <span className="wishlist-price-was">&#8377;{Math.floor(item.price).toLocaleString("en-IN")}</span>
                        </>
                      ) : (
                        <span className="wishlist-price-now">&#8377;{item.price.toLocaleString("en-IN")}</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
});

export default Wishlist;
