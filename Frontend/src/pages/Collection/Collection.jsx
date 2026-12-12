import { selectProducts } from "../../assets/catalog";
import ProductsRegularOrListView from "../../components/CommonUis/ProductsRegularOrListView/ProductsRegularOrListView";
import DesktopGridToggleAndSort from "../../components/CommonUis/DesktopGridToggleAndSort/DesktopGridToggleAndSort";
import MobileSortAndFilter from "../../components/CommonUis/MobileSortAndFilter/MobileSortAndFilter";
import DesktopSideFilter from "../../components/CommonUis/DesktopSideFilter/DesktopSideFilter";
import CategoryNav from "../../components/Home/CategoryNav/CategoryNav";
import { StoreContext } from "../../components/Context/StoreContext";
import { useContext, memo } from "react";
import { useParams } from "react-router-dom";
import "./Collection.css";

const Collection = memo(() => {
  const { allProducts, sortBy, filters, search, categories, catalogStatus } = useContext(StoreContext);
  const { category: activeCategory = "All" } = useParams();
  const products = selectProducts(allProducts, { category: activeCategory, sortBy, search, filters });

  const categoryTitle =
    activeCategory === "All"
      ? "The Complete Collection"
      : categories?.find((c) => c.id === activeCategory)?.name || activeCategory;

  return (
    <div className="luxury-collection-page">
      {/* Category Navigation Pills */}
      <CategoryNav collection />

      <div className="collection-main-wrap">
        {/* Header with Title & Controls */}
        <header className="collection-header">
          <div className="collection-title-block">
            <span className="collection-eyebrow">CLOTHOGRAPHY ATELIER</span>
            <h1 className="collection-h1">{categoryTitle}</h1>
            {catalogStatus === "ready" && <span className="collection-count-badge">
              {products?.length || 0} {products?.length === 1 ? "Silhouette" : "Silhouettes"}
            </span>}
          </div>

          <div className="collection-view-controls">
            <DesktopGridToggleAndSort />
          </div>
        </header>

        {/* Catalog Layout: Sidebar + Grid */}
        <div className="collection-body-layout">
          <aside className="collection-sidebar-pane">
            <DesktopSideFilter />
          </aside>

          <main className="collection-grid-pane">
            <ProductsRegularOrListView products={products} />
          </main>
        </div>
      </div>

      {/* Mobile Sticky Filter & Sort bar + Modals */}
      <MobileSortAndFilter />
    </div>
  );
});

export default Collection;
