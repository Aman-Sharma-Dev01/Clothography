import { useContext, useMemo, useState } from "react";
import {
  FaStar,
  FaRegStar,
  FaChevronDown,
  FaThumbsUp,
  FaRegThumbsUp,
  FaUser,
  FaTrash,
} from "react-icons/fa";
import "./ProductReviewSection.css";
import { StoreContext } from "../../Context/StoreContext";
import { toast } from "react-toastify";
import { deleteProductReview } from "../../../services/services";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "positive", label: "Positive" },
  { id: "critical", label: "Critical" },
];

const ProductReviewSection = ({
  product,
  setProduct,
  reviewsRef,
  expanded,
  setExpanded,
}) => {
  const { user, token, fetchProductsData } = useContext(StoreContext);
  const [reviewFilter, setReviewFilter] = useState("all");
  const [helpfulReviews, setHelpfulReviews] = useState({});

  const reviews = useMemo(() => product?.reviews ?? [], [product]);

  const { average, distribution, filtered } = useMemo(() => {
    const counts = [0, 0, 0, 0, 0];
    let total = 0;

    reviews.forEach((review) => {
      const value = Number(review?.rating) || 0;
      total += value;
      const bucket = Math.floor(value) - 1;
      if (bucket >= 0 && bucket < 5) counts[bucket] += 1;
    });

    const visible = reviews.filter((review) => {
      if (reviewFilter === "positive") return (review?.rating ?? 0) >= 4;
      if (reviewFilter === "critical") return (review?.rating ?? 0) <= 2;
      return true;
    });

    return {
      average: reviews.length ? total / reviews.length : 0,
      // 5 stars first, matching the display order.
      distribution: [...counts].reverse(),
      filtered: visible,
    };
  }, [reviews, reviewFilter]);

  const handleHelpfulClick = (reviewId) => {
    setHelpfulReviews((prev) => ({
      ...prev,
      [reviewId]: !prev[reviewId],
    }));
  };

  const formatDate = (dateString) => {
    if (!dateString) return "";
    return new Date(dateString).toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const renderStars = (rating, className = "prs-star-row") => (
    <span className={className} aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) =>
        i <= Math.floor(rating) ? (
          <FaStar key={i} className="prs-star prs-star--on" />
        ) : (
          <FaRegStar key={i} className="prs-star" />
        )
      )}
    </span>
  );

  const handleDeleteReview = async (reviewId) => {
    if (user?.role !== "Admin") {
      toast.error("!Access Denied!");
      return;
    }

    try {
      const { data } = await deleteProductReview(token, product._id, reviewId);
      if (!data.success) throw new Error(data.message);
      setProduct((prev) => ({ ...prev, reviews: prev.reviews.filter((review) => review._id !== reviewId) }));
      await fetchProductsData();
      toast.success("Review deleted.");
    } catch (error) {
      toast.error(error.message || "Could not delete review.");
    }

  };

  const hasReviews = reviews.length > 0;

  return (
    <div className="product-review-section" ref={reviewsRef}>
      <button
        type="button"
        className="prs-header"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        aria-controls="prs-content"
      >
        <span className="prs-header-left">
          <span className="prs-heading">Reviews</span>
          {hasReviews && (
            <span className="prs-header-meta">
              <span className="prs-header-stars">
                <FaStar className="prs-star prs-star--on" />
                {average.toFixed(1)}
              </span>
              <span className="prs-header-count">
                {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
              </span>
            </span>
          )}
        </span>
        <FaChevronDown className={`prs-chevron ${expanded ? "is-open" : ""}`} />
      </button>

      {expanded && (
        <div className="prs-content" id="prs-content">
          {hasReviews ? (
            <>
              <div className="prs-summary">
                <div className="prs-score">
                  <span className="prs-score-value">
                    {average.toFixed(1)}
                  </span>
                  {renderStars(average, "prs-star-row prs-star-row--lg")}
                  <span className="prs-score-count">
                    {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
                  </span>
                </div>

                <div className="prs-bars">
                  {distribution.map((count, index) => {
                    const starNumber = 5 - index;
                    const percentage = reviews.length
                      ? (count / reviews.length) * 100
                      : 0;

                    return (
                      <div key={starNumber} className="prs-bar-row">
                        <span className="prs-bar-label">{starNumber}</span>
                        <span
                          className="prs-bar-track"
                          role="img"
                          aria-label={`${starNumber} star: ${count} reviews`}
                        >
                          <span
                            className="prs-bar-fill"
                            style={{ width: `${percentage}%` }}
                          />
                        </span>
                        <span className="prs-bar-value">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="prs-filters" role="group" aria-label="Filter reviews">
                {FILTERS.map((filter) => (
                  <button
                    key={filter.id}
                    type="button"
                    className={`prs-filter ${
                      reviewFilter === filter.id ? "is-active" : ""
                    }`}
                    aria-pressed={reviewFilter === filter.id}
                    onClick={() => setReviewFilter(filter.id)}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>

              <ul className="prs-list">
                {filtered.map((review, index) => {
                  const authorName =
                    review?.author?.name?.trim() || "Anonymous";
                  const initials = authorName
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part[0]?.toUpperCase() ?? "")
                    .join("");

                  return (
                    <li className="prs-card" key={review._id ?? index}>
                      <div className="prs-card-head">
                        <span className="prs-avatar">
                          {review?.author?.profileImage?.url ? (
                            <img
                              src={review.author.profileImage.url}
                              alt=""
                              loading="lazy"
                            />
                          ) : (
                            <span className="prs-avatar-fallback">
                              {initials || <FaUser />}
                            </span>
                          )}
                        </span>

                        <span className="prs-card-meta">
                          <span className="prs-author">{authorName}</span>
                          {review.createdAt && (
                            <span className="prs-date">
                              {formatDate(review.createdAt)}
                            </span>
                          )}
                        </span>

                        <span className="prs-card-rating">
                          {renderStars(review?.rating)}
                          <span className="prs-card-rating-value">
                            {Number(review?.rating ?? 0).toFixed(1)}
                          </span>
                        </span>
                      </div>

                      {review?.review && (
                        <p className="prs-comment">{review.review}</p>
                      )}

                      <div className="prs-card-actions">
                        <button
                          type="button"
                          className={`prs-action ${
                            helpfulReviews[review._id] ? "is-active" : ""
                          }`}
                          aria-pressed={!!helpfulReviews[review._id]}
                          onClick={() => handleHelpfulClick(review._id)}
                        >
                          {helpfulReviews[review._id] ? (
                            <FaThumbsUp />
                          ) : (
                            <FaRegThumbsUp />
                          )}
                          Helpful (
                          {(review.helpful || 0) +
                            (helpfulReviews[review._id] ? 1 : 0)}
                          )
                        </button>

                        {user?.role === "Admin" && (
                          <button
                            type="button"
                            className="prs-action prs-action--danger"
                            onClick={() => handleDeleteReview(review._id)}
                          >
                            <FaTrash />
                            Delete
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>

              {filtered.length === 0 && (
                <p className="prs-empty">
                  No reviews match this filter yet.
                </p>
              )}
            </>
          ) : (
            <p className="prs-empty">No reviews yet.</p>
          )}
        </div>
      )}
    </div>
  );
};

export default ProductReviewSection;