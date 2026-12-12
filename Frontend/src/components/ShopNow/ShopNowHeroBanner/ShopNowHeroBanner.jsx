import { memo } from "react";

const ShopNowHeroBanner = memo(({ bannerData, getTotalItems, tag }) => {
  if (!bannerData || !bannerData.title) return null;

  return (
    <div className="shop-editorial-hero">
      <div className="shop-hero-media">
        <img
          src={bannerData?.image?.url || "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=2000"}
          alt={bannerData?.title || "Campaign Banner"}
          className="shop-hero-img"
        />
        <div className="shop-hero-scrim" />
      </div>

      <div className="shop-hero-overlay-content">
        <span className="shop-hero-tag">
          {bannerData?.tag || `#${tag}`} {bannerData?.discount ? `• ${bannerData.discount}` : ""}
        </span>
        <h1 className="shop-hero-headline">{bannerData?.title}</h1>
        {bannerData?.description && (
          <p className="shop-hero-desc">{bannerData.description}</p>
        )}
        <div className="shop-hero-count">
          <span>{typeof getTotalItems === "function" ? getTotalItems(`#${tag}`) : 0} Curated Pieces</span>
        </div>
      </div>
    </div>
  );
});

export default ShopNowHeroBanner;
