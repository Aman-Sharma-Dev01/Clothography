import { useState, useEffect, useContext, memo } from "react";
import { StoreContext } from "../../Context/StoreContext";
import { Link, useNavigate } from "react-router-dom";
import {
  FiSearch,
  FiShoppingBag,
  FiHeart,
  FiUser,
  FiMenu,
  FiX,
  FiHome,
  FiCompass,
  FiGrid,
  FiPackage,
  FiInfo,
  FiMail,
  FiChevronRight,
} from "react-icons/fi";
import "./Header.css";

const Header = memo(() => {
  const {
    wishlistData,
    cartData,
    setWishlistData,
    setCartData,
    setCartPreferences,
    search,
    setSearch,
    token,
    setToken,
    user,
    setUser,
  } = useContext(StoreContext);

  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [imageError, setImageError] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    const close = (event) => {
      if (event.key === "Escape") { setIsMobileMenuOpen(false); setIsSearchOpen(false); }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    if (search && search.trim()) {
      navigate("/collection/All");
      setIsSearchOpen(false);
      setIsMobileMenuOpen(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken("");
    setUser({
      name: "",
      email: "",
      profileImage: { url: "", filename: "" },
      _id: "",
    });
    setCartData({});
    setCartPreferences({});
    setWishlistData({});
    navigate("/");
  };

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const wishlistCount = Object.keys(wishlistData || {}).length;
  const cartCount = Object.keys(cartData || {}).length;

  return (
    <header className={`site-header ${isScrolled ? "scrolled" : ""}`}>
      {/* Top announcement ticker removed as per request */}

      <div className="main-header">
        <div className="header-inner">
          {/* Left / Desktop Navigation */}
          <div className="header-left">
            {/* Menu / Sidebar Toggle (Available on Desktop & Mobile) */}
            <button
              className="sidebar-drawer-toggle-btn"
              aria-expanded={isMobileMenuOpen} aria-label="Toggle navigation menu"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              <FiMenu className="header-icon-svg" />
              <span className="sidebar-btn-label">MENU</span>
            </button>

            <nav className="desktop-nav">
              <Link to="/collection/All" className="nav-link">COLLECTION</Link>
            </nav>
          </div>

          {/* Center: Brand Logo in luxury Didone / Bodoni typography */}
          <div className="brand-logo-container">
            <Link to="/" className="brand-logo">
              CLOTHOGRAPHY
            </Link>
          </div>

          {/* Right: Actions */}
          <div className="header-actions">
            {/* Search trigger */}
            <div className="search-wrapper">
              <button
                className="header-action-btn search-toggle-btn"
                aria-label="Search"
                onClick={() => setIsSearchOpen(!isSearchOpen)}
              >
                <FiSearch className="header-icon-svg" />
                <span className="header-action-label desktop-only">SEARCH</span>
              </button>

              {isSearchOpen && (
                <div className="header-search-flyout">
                  <form onSubmit={handleSearchSubmit} className="search-form">
                    <FiSearch className="flyout-search-icon" />
                    <input
                      type="text"
                      autoFocus
                      placeholder="Search collection, fabrics, styles..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                    <button
                      type="button"
                      className="close-search-btn" aria-label="Close search"
                      onClick={() => setIsSearchOpen(false)}
                    >
                      <FiX />
                    </button>
                  </form>
                </div>
              )}
            </div>



            {/* User Account / Profile */}
            <div className="account-menu-wrapper">
              {token ? (
                <Link to="/profile" className="header-action-btn profile-link-btn" title="My Account">
                  {user?.profileImage?.url && !imageError ? (
                    <img
                      src={user.profileImage.url}
                      alt="Profile"
                      className="header-avatar"
                      onError={() => setImageError(true)}
                    />
                  ) : (
                    <span className="avatar-initial">{user?.name?.charAt(0) || "U"}</span>
                  )}
                  <span className="header-action-label desktop-only">{user?.name?.split(" ")[0] || "ACCOUNT"}</span>
                </Link>
              ) : (
                <Link to="/login" className="header-action-btn login-link-btn" title="Sign In">
                  <FiUser className="header-icon-svg" />
                  <span className="header-action-label desktop-only">SIGN IN</span>
                </Link>
              )}
            </div>

            {/* Wishlist */}
            <Link to="/wishlist" className="header-action-btn icon-badge-link" title="Wishlist">
              <FiHeart className="header-icon-svg" />
              {wishlistCount > 0 && <span className="header-badge">{wishlistCount}</span>}
            </Link>

            {/* Cart / Shopping Bag */}
            <Link to="/cart" className="header-action-btn icon-badge-link" title="Shopping Bag">
              <FiShoppingBag className="header-icon-svg" />
              {cartCount > 0 && <span className="header-badge">{cartCount}</span>}
            </Link>
          </div>
        </div>
      </div>

      {/* Slide-in Navigation Sidebar / Drawer */}
      <div inert={!isMobileMenuOpen} className={`mobile-drawer ${isMobileMenuOpen ? "open" : ""}`}>
        <div className="mobile-drawer-overlay" onClick={() => setIsMobileMenuOpen(false)} />
        <div className="mobile-drawer-panel">
          <div className="drawer-header">
            <span className="drawer-title">CLOTHOGRAPHY</span>
            <button
              className="drawer-close"
              aria-label="Close menu"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <FiX />
            </button>
          </div>



          <div className="drawer-search">
            <form onSubmit={handleSearchSubmit}>
              <FiSearch className="search-icon-sm" />
              <input
                type="text"
                placeholder="Search collection, styles..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </form>
          </div>

          <nav className="drawer-nav">
            <div className="drawer-nav-section">
              <span className="drawer-section-title">COLLECTIONS</span>
              <Link to="/" onClick={() => setIsMobileMenuOpen(false)} className="drawer-nav-item">
                <span className="drawer-item-left"><FiHome className="drawer-nav-icon" /> HOME</span>
                <FiChevronRight className="drawer-nav-arrow" />
              </Link>
              <Link to="/collection/All" onClick={() => setIsMobileMenuOpen(false)} className="drawer-nav-item">
                <span className="drawer-item-left"><FiCompass className="drawer-nav-icon" /> ALL COLLECTIONS</span>
                <FiChevronRight className="drawer-nav-arrow" />
              </Link>
              <Link to="/collection/Shirts" onClick={() => setIsMobileMenuOpen(false)} className="drawer-nav-item">
                <span className="drawer-item-left"><FiGrid className="drawer-nav-icon" /> SHIRTS</span>
                <FiChevronRight className="drawer-nav-arrow" />
              </Link>
              <Link to="/collection/Jackets" onClick={() => setIsMobileMenuOpen(false)} className="drawer-nav-item">
                <span className="drawer-item-left"><FiGrid className="drawer-nav-icon" /> JACKETS</span>
                <FiChevronRight className="drawer-nav-arrow" />
              </Link>
            </div>

            <div className="drawer-nav-section">
              <span className="drawer-section-title">CLIENT SERVICES</span>
              <Link to="/orders" onClick={() => setIsMobileMenuOpen(false)} className="drawer-nav-item">
                <span className="drawer-item-left"><FiPackage className="drawer-nav-icon" /> MY ORDERS</span>
                <FiChevronRight className="drawer-nav-arrow" />
              </Link>
              <Link to="/wishlist" onClick={() => setIsMobileMenuOpen(false)} className="drawer-nav-item">
                <span className="drawer-item-left"><FiHeart className="drawer-nav-icon" /> SAVED CREATIONS</span>
                {wishlistCount > 0 && <span className="drawer-pill-badge">{wishlistCount}</span>}
                <FiChevronRight className="drawer-nav-arrow" />
              </Link>
              <Link to="/profile" onClick={() => setIsMobileMenuOpen(false)} className="drawer-nav-item">
                <span className="drawer-item-left"><FiUser className="drawer-nav-icon" /> ACCOUNT SETTINGS</span>
                <FiChevronRight className="drawer-nav-arrow" />
              </Link>
            </div>

            <div className="drawer-nav-section">
              <span className="drawer-section-title">THE MAISON</span>
              <Link to="/about" onClick={() => setIsMobileMenuOpen(false)} className="drawer-nav-item">
                <span className="drawer-item-left"><FiInfo className="drawer-nav-icon" /> ABOUT CLOTHOGRAPHY</span>
                <FiChevronRight className="drawer-nav-arrow" />
              </Link>
              <Link to="/contact" onClick={() => setIsMobileMenuOpen(false)} className="drawer-nav-item">
                <span className="drawer-item-left"><FiMail className="drawer-nav-icon" /> CONCIERGE & INQUIRIES</span>
                <FiChevronRight className="drawer-nav-arrow" />
              </Link>
            </div>
            

          </nav>

          <div className="drawer-footer">
            {!token ? (
              <Link
                to="/login"
                className="drawer-auth-btn"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                SIGN IN / REGISTER
              </Link>
            ) : (
              <button
                className="drawer-auth-btn logout-btn"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  handleLogout();
                }}
              >
                SIGN OUT
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
});

export default Header;
