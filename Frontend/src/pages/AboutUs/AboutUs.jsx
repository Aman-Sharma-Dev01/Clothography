import { memo } from "react";
import { Link } from "react-router-dom";
import "./AboutUs.css";

const AboutUs = memo(() => {
  return (
    <div className="luxury-about-page">
      {/* Editorial Header Banner */}
      <section className="about-editorial-hero">
        <span className="about-eyebrow">THE MAISON PHILOSOPHY</span>
        <h1 className="about-editorial-h1">The Craft of Understated Luxury</h1>
        <p className="about-editorial-intro">
          Clothography was established with an uncompromising premise: that contemporary elegance is defined not by excess, but by deliberate restraint, pure form, and enduring material integrity.
        </p>
      </section>

      {/* Narrative Section with Full-Bleed Image Pair */}
      <section className="about-narrative-section">
        <div className="about-grid-split">
          <div className="about-text-col">
            <span className="about-sec-tag">ARCHITECTURAL SILHOUETTES</span>
            <h2 className="about-sec-heading">Designed for Longevity, Cut for Presence</h2>
            <p className="about-body-text">
              Each garment begins in our design studio as an inquiry into proportion and movement. We favor clean geometric lines, softened by natural drape and unconstructed tailoring that conforms naturally to the wearer.
            </p>
            <p className="about-body-text">
              We reject fleeting trends in favor of perennial capsule essentials. Our seasonal editions build systematically upon preceding collections, allowing patrons to curate cohesive personal wardrobes that gain character with age.
            </p>
          </div>
          <div className="about-image-col">
            <img
              src="https://images.unsplash.com/photo-1509631179647-0177331693ae?q=80&w=1200"
              alt="Atelier Tailoring"
              className="about-image"
              loading="lazy"
            />
          </div>
        </div>

        <div className="about-grid-split reverse">
          <div className="about-text-col">
            <span className="about-sec-tag">MATERIAL ETHOS</span>
            <h2 className="about-sec-heading">Textile Provenance & Responsible Craft</h2>
            <p className="about-body-text">
              We source raw organic cottons, virgin wools, pure silks, and recycled technical yarns exclusively from European and Japanese heritage mills who uphold the highest ethical standards.
            </p>
            <ul className="about-values-list">
              <li>Low-impact organic fibers and botanical dyeing practices</li>
              <li>Artisanal small-batch production to eliminate surplus waste</li>
              <li>Rigorous garment finishing tested for dimensional stability</li>
              <li>Transparent supply relationships across every atelier partner</li>
            </ul>
          </div>
          <div className="about-image-col">
            <img
              src="https://images.unsplash.com/photo-1445205170230-053b83016050?q=80&w=1200"
              alt="Artisanal Fabric Craft"
              className="about-image"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      {/* Quote Banner */}
      <section className="about-quote-banner">
        <blockquote className="about-quote-text">
          “To wear Clothography is to choose composure. Clothes that listen before they speak.”
        </blockquote>
        <span className="about-quote-attribution">CLOTHOGRAPHY CREATIVE ATELIER</span>
      </section>

      {/* Navigation CTA */}
      <section className="about-cta-section">
        <h3 className="about-cta-title">Experience the Collection</h3>
        <Link to="/collection/All" className="about-cta-btn">
          EXPLORE THE ATELIER
        </Link>
      </section>
    </div>
  );
});

export default AboutUs;
