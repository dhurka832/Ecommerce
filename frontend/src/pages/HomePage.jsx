import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useStore } from "../context/StoreContext";

export default function HomePage() {
  const { user, addToast, notifyStoreUpdated } = useStore();
  const location = useLocation();
  const navigate = useNavigate();

  const params = new URLSearchParams(location.search);
  const query = params.get("q") || "";
  const selectedCategory = params.get("category") || "";

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.fetchCategories().then((d) => setCategories(d.categories || [])).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .fetchProducts({ q: query, category: selectedCategory })
      .then((d) => {
        if (!cancelled) setProducts(d.products || []);
      })
      .catch(() => {
        if (!cancelled) setProducts([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query, selectedCategory]);

  async function handleAddToCart(e, product) {
    e.stopPropagation();
    if (!user) {
      navigate("/login");
      return;
    }
    try {
      const res = await api.addToCart(product.id, 1);
      addToast(res.message || `"${product.name}" added to cart!`);
      notifyStoreUpdated();
    } catch (err) {
      addToast(err.message || "Could not add to cart.", "error");
    }
  }

  async function handleAddToWishlist(e, product) {
    e.stopPropagation();
    if (!user) {
      navigate("/login");
      return;
    }
    try {
      const res = await api.addToWishlist(product.id);
      addToast(res.message || `"${product.name}" added to wishlist!`);
      notifyStoreUpdated();
    } catch (err) {
      addToast(err.message || "Could not save to wishlist.", "error");
    }
  }

  return (
    <div className="luxe-container">
      {!query && (
        <section className="luxe-hero-banner">
          <div className="hero-main-card">
            <div>
              <div className="hero-tag-badge">
                <span className="hero-tag-pulse" />
                <span>Editorial Edition 2026</span>
              </div>
              <h1 className="hero-title">
                Elevate Your <em>Standard</em> Of Living.
              </h1>
              <p className="hero-subtitle">
                Uncompromising craftsmanship meets timeless modern design. Explore our latest hand-picked pieces with global express delivery.
              </p>
              <div className="hero-cta-group">
                <a href="#catalog" className="luxe-btn-gold">
                  <span>Explore Collection</span>
                  <i className="fa fa-arrow-down" style={{ fontSize: "0.85rem" }} />
                </a>
                <Link
                  to="/wishlist"
                  className="luxe-btn-outline"
                  style={{ color: "#ffffff", borderColor: "rgba(255,255,255,0.25)" }}
                >
                  <i className="fa-regular fa-heart" />
                  <span>View Saved Items</span>
                </Link>
              </div>
            </div>

            <div className="hero-stats-row">
              <div className="hero-stat-item">
                <div className="hero-stat-num">100%</div>
                <div className="hero-stat-label">Authentic Guarantee</div>
              </div>
              <div className="hero-stat-item">
                <div className="hero-stat-num">2-4 Days</div>
                <div className="hero-stat-label">Express Delivery</div>
              </div>
              <div className="hero-stat-item">
                <div className="hero-stat-num">4.9 / 5</div>
                <div className="hero-stat-label">Customer Satisfaction</div>
              </div>
            </div>
          </div>
        </section>
      )}

      <section id="catalog" style={{ marginTop: query ? "2rem" : "3rem" }}>
        <div className="luxe-section-header">
          <div>
            <h2 className="luxe-section-title">
              {query
                ? `Results for "${query}"`
                : selectedCategory
                ? "Category Selection"
                : "Curated Collections"}
            </h2>
            <p className="luxe-section-subtitle">
              {products.length} exclusive piece{products.length === 1 ? "" : "s"} available for immediate acquisition
            </p>
          </div>
          {query && (
            <Link to="/" className="luxe-btn-outline">
              <i className="fa fa-times" />
              <span>Clear Search</span>
            </Link>
          )}
        </div>

        <div className="luxe-category-deck">
          <Link
            to="/"
            className={`category-card-pill ${!selectedCategory ? "active" : ""}`}
          >
            <i className="fa-solid fa-layer-group" />
            <span>All Pieces</span>
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/?category=${cat.id}`}
              className={`category-card-pill ${
                selectedCategory === String(cat.id) ? "active" : ""
              }`}
            >
              <i className="fa-solid fa-tag" />
              <span style={{ textTransform: "capitalize" }}>{cat.name}</span>
            </Link>
          ))}
        </div>

        {loading ? (
          <div className="luxe-empty-card">
            <i className="fa fa-spinner fa-spin" style={{ fontSize: "2rem", color: "var(--accent-gold)" }} />
            <p className="luxe-empty-text" style={{ marginTop: "1rem" }}>
              Loading curated catalog...
            </p>
          </div>
        ) : products.length > 0 ? (
          <div className="luxe-product-grid">
            {products.map((product, index) => (
              <div
                key={product.id}
                className="luxe-card"
                style={{ cursor: "pointer" }}
                onClick={() => navigate(`/product/${product.id}`)}
              >
                <div className="luxe-card-badges">
                  <span className="card-badge-cat">{product.category.name}</span>
                  {index === 0 && <span className="card-badge-featured">Top Pick</span>}
                </div>

                <div className="luxe-card-actions-top">
                  <button
                    type="button"
                    className="card-fav-btn"
                    title={user ? "Save to Wishlist" : "Sign in to save"}
                    onClick={(e) => handleAddToWishlist(e, product)}
                  >
                    <i className="fa-regular fa-heart" />
                  </button>
                </div>

                <div className="luxe-card-media">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="luxe-card-img"
                      loading="lazy"
                    />
                  ) : (
                    <div className="luxe-card-placeholder">
                      <i className="fa-solid fa-gem" />
                    </div>
                  )}
                </div>

                <div className="luxe-card-body">
                  <div className="luxe-card-rating">
                    <i className="fa-solid fa-star" />
                    <i className="fa-solid fa-star" />
                    <i className="fa-solid fa-star" />
                    <i className="fa-solid fa-star" />
                    <i className="fa-solid fa-star-half-stroke" />
                    <span>4.9</span>
                  </div>

                  <h3 className="luxe-card-title" title={product.name}>
                    {product.name}
                  </h3>
                  <p className="luxe-card-desc">{product.description}</p>

                  <div className="luxe-card-footer">
                    <div className="luxe-card-price-block">
                      <span className="luxe-card-price-label">Price</span>
                      <span className="luxe-card-price">₹{Math.round(product.price)}</span>
                    </div>

                    <button
                      type="button"
                      className="luxe-card-cart-btn"
                      title={user ? "Add to Bag" : "Sign in to add"}
                      onClick={(e) => handleAddToCart(e, product)}
                    >
                      <i className="fa-solid fa-bag-shopping" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="luxe-empty-card">
            <div className="luxe-empty-icon">
              <i className="fa-solid fa-magnifying-glass" />
            </div>
            <h3 className="luxe-empty-title">No Matching Pieces Found</h3>
            <p className="luxe-empty-text">
              We couldn&apos;t find items matching your search criteria. Try a different keyword or explore all collections.
            </p>
            <Link to="/" className="luxe-btn-primary">
              <span>Reset Filter &amp; Browse All</span>
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
