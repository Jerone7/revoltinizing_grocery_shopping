import { useState, useEffect } from "react";
import { api } from "../services/api";
import "./Banner.css";

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || "").replace(/\/+$/, "");

const normalizeBannerType = (type) => {
  const value = `${type || ""}`.trim().toLowerCase();
  if (!value) return "";
  if (value === "main" || value.startsWith("main_") || value.startsWith("main-")) return "main";
  if (value === "sub" || value.startsWith("sub_") || value.startsWith("sub-")) return "sub";
  return value;
};

const isBannerEnabled = (banner) =>
  banner?.is_enabled === undefined ||
  banner?.is_enabled === null ||
  banner?.is_enabled === true ||
  Number(banner?.is_enabled) === 1;

const buildBannerImageUrl = (banner) => {
  const rawImage = `${banner?.image || ""}`.trim();
  if (!rawImage) return "";
  if (/^https?:\/\//i.test(rawImage)) return rawImage;

  const normalized = rawImage.replace(/^\/+/, "").replace(/^banners\//i, "");
  const normalizedType = normalizeBannerType(banner?.type);
  const pathWithFolder = /^(main|sub|main[-_]?banner|sub[-_]?banner)\//i.test(normalized)
    ? normalized
    : `${normalizedType || "main"}/${normalized}`;
  const encodedPath = pathWithFolder
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  if (!supabaseUrl) return rawImage;
  return `${supabaseUrl}/storage/v1/object/public/banners/${encodedPath}`;
};

const Banner = () => {
  const [mainBanners, setMainBanners] = useState([]);
  const [subBanners, setSubBanners] = useState([]);
  const [activeMainIndex, setActiveMainIndex] = useState(0);

  useEffect(() => {
    api
      .get("/banners")
      .then((res) => {
        const banners = Array.isArray(res.data) ? res.data : [];
        const normalizedBanners = banners.map((banner) => ({
          ...banner,
          normalizedType: normalizeBannerType(banner.type),
          imageUrl: buildBannerImageUrl(banner),
        }));
        const mains = normalizedBanners.filter(
          (banner) => banner.normalizedType === "main" && isBannerEnabled(banner)
        );
        const subs = normalizedBanners.filter(
          (banner) => banner.normalizedType === "sub" && isBannerEnabled(banner)
        );

        setMainBanners(mains);
        setSubBanners(subs);
        setActiveMainIndex(0);
      })
      .catch((err) => console.error("Error fetching banners:", err));
  }, []);

  useEffect(() => {
    if (mainBanners.length <= 1) return undefined;

    const intervalId = window.setInterval(() => {
      setActiveMainIndex((prev) => (prev + 1) % mainBanners.length);
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, [mainBanners]);

  const activeMainBanner = mainBanners[activeMainIndex] || null;

  const handlePrevSlide = () => {
    setActiveMainIndex((prev) => (prev - 1 + mainBanners.length) % mainBanners.length);
  };

  const handleNextSlide = () => {
    setActiveMainIndex((prev) => (prev + 1) % mainBanners.length);
  };

  return (
    <div className="hero-banner">
      {/* Main hero banner image */}
      <div
        className="hero-section"
        style={
          activeMainBanner?.imageUrl
            ? undefined
            : {
              background: "linear-gradient(135deg, #f6d365 0%, #0C831F 100%)",
            }
        }
      >
        {activeMainBanner?.imageUrl && (
          <img
            className="hero-main-image"
            src={activeMainBanner.imageUrl}
            alt="Main banner"
            loading="lazy"
          />
        )}

        <div className="hero-content">
          <h1>Stock up on daily essentials</h1>
          <p>
            Get farm-fresh goodness &amp; a range of exotic fruits, vegetables,
            eggs &amp; more
          </p>
          <a href="#categories" className="hero-btn">
            Shop Now
          </a>
        </div>

        {mainBanners.length > 1 && (
          <>
            <button
              type="button"
              className="hero-slide-btn hero-slide-btn--prev"
              aria-label="Previous banner"
              onClick={handlePrevSlide}
            >
              &#8249;
            </button>
            <button
              type="button"
              className="hero-slide-btn hero-slide-btn--next"
              aria-label="Next banner"
              onClick={handleNextSlide}
            >
              &#8250;
            </button>
            <div className="hero-slide-dots" aria-label="Banner slide indicators">
              {mainBanners.map((banner, index) => (
                <button
                  type="button"
                  key={banner.id || `main-banner-${index}`}
                  className={`hero-slide-dot ${index === activeMainIndex ? "is-active" : ""}`}
                  aria-label={`Go to banner ${index + 1}`}
                  onClick={() => setActiveMainIndex(index)}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Sub-banner promo cards */}
      <div className="promo-cards">
        {subBanners.length > 0 ? (
          subBanners.map((banner) => (
            <div
              key={banner.id}
              className="promo-card"
              style={banner.imageUrl ? { backgroundImage: `url(${banner.imageUrl})` } : {}}
            />
          ))
        ) : (
          <>
            <div className="promo-card promo-card--pharmacy">
              <span className="promo-card-emoji">&#128138;</span>
              <div>
                <h3>Pharmacy at your doorstep</h3>
                <p>Quick medicine delivery</p>
              </div>
            </div>
            <div className="promo-card promo-card--pet">
              <span className="promo-card-emoji">&#128062;</span>
              <div>
                <h3>Pet care supplies at your door</h3>
                <p>Everything for your furry friends</p>
              </div>
            </div>
            <div className="promo-card promo-card--baby">
              <span className="promo-card-emoji">&#128118;</span>
              <div>
                <h3>Baby care essentials</h3>
                <p>Diapers, food &amp; more</p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Banner;
