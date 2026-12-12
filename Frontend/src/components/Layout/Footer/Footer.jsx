import { Link } from "react-router-dom";
import "./Footer.css";

const Footer = () => {
  return (
    <footer className="site-footer">
      <div className="footer-top-border" />
      <div className="footer-container">
        {/* Brand Statement / Column 1 */}
        <div className="footer-brand-col">
          <Link to="/" className="footer-brand-name">CLOTHOGRAPHY</Link>
          <p className="footer-tagline">
            Refined sartorial craft for the modern individual. Understated silhouettes made with uncompromising attention to form, texture, and longevity.
          </p>
        </div>

        {/* Column 2: Collections */}
        <div className="footer-col">
          <h4 className="footer-heading">COLLECTIONS</h4>
          <ul className="footer-links-list">
            <li><Link to="/collection/All">All Collections</Link></li>
            <li><Link to="/collection/Shirts">Shirts</Link></li>
            <li><Link to="/collection/Pants">Trousers</Link></li>
            <li><Link to="/collection/Jackets">Outerwear & Coats</Link></li>
            <li><Link to="/collection/Bags">Bags</Link></li>
          </ul>
        </div>

        {/* Column 3: Client Services */}
        <div className="footer-col">
          <h4 className="footer-heading">CLIENT SERVICES</h4>
          <ul className="footer-links-list">
            <li><Link to="/shipping-returns">Shipping & Returns</Link></li>
            <li><Link to="/orders">Order Tracking</Link></li>
            <li><Link to="/contact">Concierge & Inquiries</Link></li>
            <li><Link to="/profile">Personal Account</Link></li>
            <li><Link to="/wishlist">Saved Items</Link></li>
          </ul>
        </div>

        {/* Column 4: The House */}
        <div className="footer-col">
          <h4 className="footer-heading">THE HOUSE</h4>
          <ul className="footer-links-list">
            <li><Link to="/about">Our Philosophy</Link></li>
            <li><Link to="/contact">Atelier Directory</Link></li>
            <li><Link to="/contact?subject=Press%20inquiry">Press & Editorial</Link></li>
          </ul>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="footer-bottom">
        <div className="footer-bottom-inner">
          <span className="footer-copyright">
            © {new Date().getFullYear()} CLOTHOGRAPHY ATELIER. ALL RIGHTS RESERVED.
          </span>
        <div className="footer-legal-links">
          <Link to="/privacy">PRIVACY</Link>
          <Link to="/ordering">ORDERING INFORMATION</Link>
          <Link to="/contact?subject=Accessibility%20inquiry">ACCESSIBILITY SUPPORT</Link>
          <Link to="/admin-login" className="footer-admin-link">ADMIN LOGIN</Link>
        </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
