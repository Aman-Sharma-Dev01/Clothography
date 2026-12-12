import { selectProducts, matchesTag } from "../../assets/catalog";
import ProductsRegularOrListView from "../../components/CommonUis/ProductsRegularOrListView/ProductsRegularOrListView";
import DesktopGridToggleAndSort from "../../components/CommonUis/DesktopGridToggleAndSort/DesktopGridToggleAndSort";
import MobileSortAndFilter from "../../components/CommonUis/MobileSortAndFilter/MobileSortAndFilter";
import DesktopSideFilter from "../../components/CommonUis/DesktopSideFilter/DesktopSideFilter";
import ShopNowHeroBanner from "../../components/ShopNow/ShopNowHeroBanner/ShopNowHeroBanner";
import CategoryNav from "../../components/Home/CategoryNav/CategoryNav";
import { StoreContext } from "../../components/Context/StoreContext";
import { useContext, useEffect, memo } from "react";
import { useParams } from "react-router-dom";
import "./ShopNow.css";

const ShopNow = memo(() => {
  const { allProducts, sortBy, filters, search, categories, catalogStatus, banners, fetchHeroBanners, getTotalItems } = useContext(StoreContext);
  const { tag, category: activeCategory = "All" } = useParams();
  useEffect(() => { fetchHeroBanners(); }, [fetchHeroBanners]);
  const bannerData = banners.find((banner) => matchesTag(banner.tag, tag));
  const products = selectProducts(allProducts, { category: activeCategory, tag, sortBy, search, filters });

  const categoryTitle =
    activeCategory === "All"
      ? `${tag?.toUpperCase()} COLLECTION`
      : categories?.find((c) => c.id === activeCategory)?.name || activeCategory;

  return (
    <div className="luxury-shopnow-page">
      {/* Editorial Campaign Hero */}
      <ShopNowHeroBanner
        bannerData={bannerData}
        getTotalItems={getTotalItems}
        tag={tag}
      />

      {/* Category Pills */}
      <CategoryNav
        shop
        tag={tag}
      />

      <div className="shopnow-main-wrap">
        <header className="shopnow-header">
          <div className="shopnow-title-block">
            <span className="shopnow-eyebrow">EDITED SERIES</span>
            <h2 className="shopnow-h2">{categoryTitle}</h2>
            {catalogStatus === "ready" && <span className="shopnow-count-badge">
              {products?.length || 0} {products?.length === 1 ? "Piece" : "Pieces"}
            </span>}
          </div>

          <div className="shopnow-view-controls">
            <DesktopGridToggleAndSort />
          </div>
        </header>

        <div className="shopnow-body-layout">
          <aside className="shopnow-sidebar-pane">
            <DesktopSideFilter />
          </aside>

          <main className="shopnow-grid-pane">
            <ProductsRegularOrListView products={products} />
          </main>
        </div>
      </div>

      <MobileSortAndFilter />
    </div>
  );
});

export default ShopNow;
