import { Link } from "react-router-dom";
import { memo } from "react";
import "./PageNotFound.css";

const PageNotFound = memo(() => {
  return (
    <div className="luxury-notfound-page">
      <div className="notfound-card">
        <span className="notfound-code">404</span>
        <h1 className="notfound-title">Page Not Found</h1>
        <p className="notfound-text">
          The requested silhouette, editorial, or directory location does not exist or has been relocated within the atelier archives.
        </p>
        <div className="notfound-cta-cluster">
          <Link to="/" className="notfound-btn-primary">
            RETURN TO HOME
          </Link>
          <Link to="/collection/All" className="notfound-btn-secondary">
            EXPLORE COLLECTIONS
          </Link>
        </div>
      </div>
    </div>
  );
});

export default PageNotFound;
