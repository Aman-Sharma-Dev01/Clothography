import { memo } from "react";
import { Link } from "react-router-dom";
import Hero from "../../components/Home/Hero/Hero";
import CategoryNav from "../../components/Home/CategoryNav/CategoryNav";
import FlashSale from "../../components/Home/FlashSale/FlashSale";
import TodaysForYou from "../../components/Home/TodaysForYou/TodaysForYou";
import Newsletter from "../../components/Home/Newsletter/Newsletter";
import "./Home.css";

const Home = memo(() => {
  return (
    <div className="luxury-home-page">
      {/* Campaign Hero Banner */}
      <Hero />

      {/* High-fashion Category Pill Navigation */}
      <CategoryNav />

      {/* Limited Seasonal Releases (Flash Sale) */}
      <FlashSale />

      {/* Promotional Banner */}
      <section className="promo-banner-section" style={{ backgroundColor: "var(--color-bg)", padding: "60px 32px" }}>
        <div className="promo-banner-inner" style={{ maxWidth: "var(--max-width)", margin: "0 auto", display: "flex", alignItems: "center", gap: "40px" }}>
          <div className="promo-banner-image" style={{ flex: "1" }}>
            <img 
              src="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?q=80&w=1200" 
              alt="Models" 
              style={{ width: "100%", borderRadius: "16px", objectFit: "cover", height: "400px" }} 
            />
          </div>
          <div className="promo-banner-content" style={{ flex: "1", textAlign: "center" }}>
            <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "3rem", fontStyle: "italic", color: "var(--color-accent)", marginBottom: "16px" }}>The everyday collection</h2>
            <p style={{ fontSize: "1.1rem", color: "var(--color-text-secondary)", marginBottom: "32px", fontStyle: "italic" }}>
              Explore the latest shirts, trousers and outerwear.
            </p>
            <Link to="/collection/All" className="hero-primary-btn" style={{ padding: "12px 40px", fontSize: "1rem" }}>
              Shop Now
            </Link>
          </div>
        </div>
      </section>

      {/* Editors' Selection (Today's For You) */}
      <TodaysForYou />

      {/* Instagram Banner */}
      <section className="instagram-banner" style={{ backgroundColor: "var(--color-bg)", padding: "80px 32px", display: "flex", justifyContent: "center" }}>
        <div className="instagram-inner" style={{ maxWidth: "var(--max-width)", width: "100%", border: "2px solid var(--color-border-light)", padding: "4px", backgroundColor: "#EAE3D4", display: "flex", alignItems: "center", gap: "40px" }}>
          <div style={{ flex: "1.5", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", padding: "16px" }}>
            <img src="https://images.unsplash.com/photo-1529374255404-311a2a4f1fd9?q=80&w=600" alt="Insta 1" style={{ width: "100%", height: "200px", objectFit: "cover" }} />
            <img src="https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?q=80&w=600" alt="Insta 2" style={{ width: "100%", height: "200px", objectFit: "cover" }} />
            <img src="https://images.unsplash.com/photo-1520975954732-57dd22299614?q=80&w=600" alt="Insta 3" style={{ width: "100%", height: "200px", objectFit: "cover" }} />
            <img src="https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=600" alt="Insta 4" style={{ width: "100%", height: "200px", objectFit: "cover" }} />
          </div>
          <div style={{ flex: "1", paddingRight: "40px" }}>
            <h2 style={{ fontFamily: "var(--font-geometric)", fontSize: "2rem", color: "var(--color-accent)", marginBottom: "16px", fontStyle: "italic" }}>Inside Clothography</h2>
            <Link to="/about" style={{ textDecoration: "underline", color: "var(--color-text)", fontWeight: "600", display: "inline-flex", alignItems: "center", gap: "8px" }}>
              Discover the house
            </Link>
          </div>
        </div>
      </section>

      {/* Editorial Newsletter */}
      <Newsletter />
    </div>
  );
});

export default Home;
