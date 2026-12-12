import { useContext, useRef, memo } from "react";
import { StoreContext } from "../../Context/StoreContext";
import { Link } from "react-router-dom";
import { FiHeart, FiShoppingBag, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { FaHeart } from "react-icons/fa";
import "./SimilarProducts.css";

const SimilarProducts = memo(({ category, currentId }) => {
  const { allProducts, wishlistData, toggleWishlist, toggleCart, cartData } =
    useContext(StoreContext);

  const similarList = allProducts.filter((p) => p.category === category && p._id !== currentId);
  const trackRef = useRef(null);


  const scrollLeft = () => {
    if (trackRef.current) {
      trackRef.current.scrollBy({ left: -360, behavior: "smooth" });
    }
  };

  const scrollRight = () => {
    if (trackRef.current) {
      trackRef.current.scrollBy({ left: 360, behavior: "smooth" });
    }
  };

  if (!similarList || similarList.length === 0) {
    return null;
  }

  return (
    <section className="similar-products-section">
      <div className="section-header-wrap">
        <div className="section-title-group">
          <span className="section-eyebrow">COORDINATING SILHOUETTES</span>
          <h2 className="section-heading">Similar Creations</h2>
        </div>

        <div className="carousel-nav-arrows">
          <button className="carousel-arrow-btn" onClick={scrollLeft} aria-label="Scroll left">
            <FiChevronLeft />
          </button>
          <button className="carousel-arrow-btn" onClick={scrollRight} aria-label="Scroll right">
            <FiChevronRight />
          </button>
        </div>
      </div>

      <div className="luxury-carousel-track" ref={trackRef}>
        {similarList.map((product) => {
          const isWishlisted = Boolean(wishlistData?.[product._id]);
          const isInCart = Boolean(cartData?.[product._id]);
          const discountPrice = product.discount
            ? Math.floor(product.price - (product.price * product.discount) / 100)
            : null;

          return (
            <div className="luxury-card-item" key={product._id}>
              <div className="luxury-card-media">
                <Link to={`/product/${product._id}`} className="card-image-link">
                  <img
                    src={product?.images?.[0]?.url || "/images/Lazy-Image.png"}
                    alt={product.name}
                    className="card-main-img"
                    loading="lazy"
                  />
                  {product?.images?.[1]?.url && (
                    <img
                      src={product.images[1].url}
                      alt={product.name}
                      className="card-hover-img"
                      loading="lazy"
                    />
                  )}
                </Link>

                <div className="card-badge-container">
                  {product.discount ? (
                    <span className="luxury-pill-badge discount">-{product.discount}%</span>
                  ) : null}
                  {product.stock === 0 ? (
                    <span className="luxury-pill-badge sold-out">SOLD OUT</span>
                  ) : product.tags?.includes("New") ? (
                    <span className="luxury-pill-badge">NEW</span>
                  ) : null}
                </div>

                <button
                  className={`card-wishlist-action ${isWishlisted ? "active" : ""}`}
                  onClick={() => toggleWishlist(product._id)}
                  aria-label="Wishlist"
                >
                  {isWishlisted ? <FaHeart className="text-danger" /> : <FiHeart />}
                </button>

                {product.stock > 0 && (
                  <button
                    className={`card-quick-bag-btn ${isInCart ? "added" : ""}`}
                    onClick={() => toggleCart(product._id)}
                  >
                    <FiShoppingBag />
                    <span>{isInCart ? "IN YOUR BAG" : "ADD TO BAG"}</span>
                  </button>
                )}
              </div>

              <div className="luxury-card-details">
                <span className="card-category-label">{product.category || "Atelier"}</span>
                <Link to={`/product/${product._id}`} className="card-product-title">
                  {product.name}
                </Link>

                <div className="card-price-row">
                  {discountPrice !== null ? (
                    <>
                      <span className="price-active">&#8377;{discountPrice.toLocaleString("en-IN")}</span>
                      <span className="price-struck">&#8377;{Math.floor(product.price).toLocaleString("en-IN")}</span>
                    </>
                  ) : (
                    <span className="price-active">&#8377;{product.price.toLocaleString("en-IN")}</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
});

export default SimilarProducts;
