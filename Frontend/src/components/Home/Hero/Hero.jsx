import { useState, useEffect, useContext, memo } from "react";
import { StoreContext } from "../../Context/StoreContext";
import { Link } from "react-router-dom";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import "./Hero.css";

const Hero = memo(() => {
  const { fetchHeroBanners, banners } = useContext(StoreContext);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    fetchHeroBanners();
  }, [fetchHeroBanners]);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setTimeout(() => {
      setIsAnimating(true);
      setCurrentSlide((index) => (index + 1) % banners.length);
    }, 6000);
    return () => clearTimeout(timer);
  }, [banners.length, currentSlide]);

  useEffect(() => {
    if (!isAnimating) return;
    const timer = setTimeout(() => setIsAnimating(false), 600);
    return () => clearTimeout(timer);
  }, [isAnimating, currentSlide]);

  const goToSlide = (index) => {
    setIsAnimating(true);
    setCurrentSlide((index + banners.length) % banners.length);
  };
  const nextSlide = () => goToSlide(currentSlide + 1);
  const prevSlide = () => goToSlide(currentSlide - 1);

  const slide = banners[currentSlide] || banners[0];
  const tagClean = (slide?.tag || "New").replace("#", "");

  return (
    <section className="hero-editorial">
      {/* Background Image Layer — Recommended: 1200x675px (16:9), max 5MB */}
      <div className="hero-editorial-bg-wrap">
        <img
          key={currentSlide}
          src={slide?.image?.url || "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=2000"}
          alt={slide?.title || "Clothography Collection"}
          className={`hero-editorial-img ${isAnimating ? "fade-in" : ""}`}
        />
        </div>

      {/* Foreground Content — Using admin banner fields */}
      <div className="hero-editorial-container">
        <div className="hero-editorial-content">
          <span className="hero-editorial-season">
            {slide?.tag || "NEW COLLECTION"}
          </span>
          <h1 className="hero-editorial-title">
            {slide?.title || "Clothography"}
          </h1>
          {slide?.discount && (
            <span className="hero-editorial-discount">
              {slide.discount}
            </span>
          )}
          {slide?.description && (
            <p className="hero-editorial-description">
              {slide.description}
            </p>
          )}

          <div className="hero-editorial-actions">
            <Link to={slide?.tag ? `/shop/${encodeURIComponent(tagClean)}/All` : "/collection/All"} className="hero-primary-btn">
              SHOP NOW
            </Link>
            <Link to="/collection/All" className="hero-secondary-link">
              COLLECTIONS
            </Link>
          </div>
        </div>

        {/* Slide navigation controls */}
        {banners.length > 1 && (
          <div className="hero-editorial-controls">
            <div className="slide-counter">
              <span className="current-num">0{currentSlide + 1}</span>
              <span className="divider">/</span>
              <span className="total-num">0{banners.length}</span>
            </div>

            <div className="slide-pills">
              {banners.map((_, idx) => (
                <button
                  key={idx}
                  className={`slide-pill ${currentSlide === idx ? "active" : ""}`}
                  onClick={() => goToSlide(idx)}
                  aria-label={`Slide ${idx + 1}`}
                />
              ))}
            </div>

            <div className="slide-arrows">
              <button className="arrow-btn" onClick={prevSlide} aria-label="Previous Slide">
                <FiChevronLeft />
              </button>
              <button className="arrow-btn" onClick={nextSlide} aria-label="Next Slide">
                <FiChevronRight />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
});

export default Hero;

