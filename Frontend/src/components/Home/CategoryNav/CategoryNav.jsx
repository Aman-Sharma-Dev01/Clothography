import { Link, NavLink } from "react-router-dom";
import "./CategoryNav.css";

const CategoryNav = ({ shop, collection, tag }) => {
  const categories = [
    { id: "All", name: "All Collections" },
    { id: "T-Shirts", name: "T-Shirts & Polos" },
    { id: "Shirts", name: "Tailored Shirts" },
    { id: "Jackets", name: "Coats & Jackets" },
    { id: "Pants", name: "Trousers & Chinos" },
    { id: "Shoes", name: "Footwear" },
    { id: "Bags", name: "Leather Bags" },
    { id: "Watches", name: "Timepieces" },
    { id: "Caps", name: "Accessories" },
  ];

  return (
    <nav className="luxury-category-nav" aria-label="Category Navigation">
      <div className="luxury-category-inner">
        {categories.map((category) => {
          let to = `/collection/${category.id}`;
          if (shop) to = `/shop/${encodeURIComponent(tag || "all")}/${category.id}`;
          else if (collection) to = `/collection/${category.id}`;

          const isNavLink = shop || collection;

          if (isNavLink) {
            return (
              <NavLink
                key={category.id}
                to={to}
                className={({ isActive }) =>
                  `luxury-category-tab ${isActive ? "active" : ""}`
                }
              >
                <span>{category.name}</span>
              </NavLink>
            );
          }

          return (
            <Link
              key={category.id}
              to={to}
              className="luxury-category-tab"
            >
              <span>{category.name}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default CategoryNav;
