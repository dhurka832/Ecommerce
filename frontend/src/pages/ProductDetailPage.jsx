import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { useStore } from "../context/StoreContext";

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, addToast, notifyStoreUpdated } = useStore();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    api
      .fetchProduct(id)
      .then((data) => {
        if (!cancelled) setProduct(data.product);
      })
      .catch(() => {
        if (!cancelled) setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function handleAddToCart() {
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

  async function handleAddToWishlist() {
    if (!user) {
      navigate("/login");
      return;
    }
    try {
      const res = await api.addToWishlist(product.id);
      addToast(res.message || `"${product.name}" added to wishlist!`);
      notifyStoreUpdated();
    } catch (err) {
      addToast(err.message || "Could not add to wishlist.", "error");
    }
  }

  if (loading) {
    return (
      <div className="luxe-container" style={{ paddingTop: "3rem" }}>
        <div className="luxe-empty-card">
          <i className="fa fa-spinner fa-spin" style={{ fontSize: "2rem", color: "var(--accent-gold)" }} />
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="luxe-container" style={{ paddingTop: "3rem" }}>
        <div className="luxe-empty-card">
          <h2 className="luxe-empty-title">Product Not Found</h2>
          <p className="luxe-empty-text">The requested product could not be located in our catalog.</p>
          <Link to="/" className="luxe-btn-primary">
            Back to Catalog
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="luxe-container">
      <div className="product-detail-layout animate-fade-up">
        <div className="product-gallery-card">
          <div className="product-gallery-view">
            {product.image_url ? (
              <img src={product.image_url} alt={product.name} />
            ) : (
              <div className="luxe-card-placeholder">
                <i className="fa-solid fa-gem" />
              </div>
            )}
          </div>

          <div style={{ display: "flex", gap: "1rem", marginTop: "1.25rem", justifyContent: "center" }}>
            <div
              style={{
                background: "#f8fafc",
                border: "1px solid var(--border-light)",
                borderRadius: "var(--radius-sm)",
                padding: "8px 14px",
                fontSize: "0.78rem",
                fontWeight: 600,
                color: "var(--text-muted)",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <i className="fa-solid fa-circle-check" style={{ color: "var(--accent-emerald)" }} /> Verified Authentic
            </div>
            <div
              style={{
                background: "#f8fafc",
                border: "1px solid var(--border-light)",
                borderRadius: "var(--radius-sm)",
                padding: "8px 14px",
                fontSize: "0.78rem",
                fontWeight: 600,
                color: "var(--text-muted)",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <i className="fa-solid fa-box-open" style={{ color: "var(--accent-gold)" }} /> Luxury Packaging
            </div>
          </div>
        </div>

        <div className="product-info-card">
          <div className="product-breadcrumb">
            <Link to="/" style={{ color: "var(--text-subtle)" }}>
              Catalog
            </Link>
            <i className="fa fa-chevron-right" style={{ fontSize: "0.65rem" }} />
            <Link to={`/?category=${product.category.id}`} style={{ color: "var(--text-subtle)" }}>
              {product.category.name}
            </Link>
            <i className="fa fa-chevron-right" style={{ fontSize: "0.65rem" }} />
            <span style={{ color: "var(--text-dark)" }}>{product.name}</span>
          </div>

          <div style={{ marginBottom: "0.5rem" }}>
            <span className="card-badge-cat" style={{ display: "inline-block", marginBottom: "0.75rem" }}>
              {product.category.name}
            </span>
          </div>

          <h1 className="product-detail-title">{product.name}</h1>

          <div className="product-price-badge-row">
            <div className="product-main-price">₹{Math.round(product.price)}</div>
            <div className="product-unit-tag">/ piece inclusive of taxes</div>
            <div className="product-stock-tag">
              <i className="fa-solid fa-check" /> In Stock &amp; Ready to Dispatch
            </div>
          </div>

          <div className="product-desc-box">
            <div className="product-desc-title">Piece Overview</div>
            <p className="product-desc-text">{product.description}</p>
          </div>

          <div className="product-actions-bar">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="luxe-btn-gold"
                  style={{ flex: 2, padding: "14px 28px", fontSize: "1rem" }}
                >
                  <i className="fa-solid fa-bag-shopping" />
                  <span>Add to Shopping Bag</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddToWishlist}
                  className="luxe-btn-secondary"
                  style={{ flex: 1, padding: "14px 20px" }}
                >
                  <i className="fa-regular fa-heart" />
                  <span>Save to Wishlist</span>
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="luxe-btn-gold"
                style={{ width: "100%", padding: "14px 28px", fontSize: "1rem" }}
              >
                <i className="fa-solid fa-arrow-right-to-bracket" />
                <span>Sign In to Acquire</span>
              </Link>
            )}
          </div>

          <div className="product-perks-grid">
            <div className="product-perk-item">
              <i className="fa-solid fa-shield-halved" />
              <div>100% Guaranteed Authentic</div>
            </div>
            <div className="product-perk-item">
              <i className="fa-solid fa-truck-fast" />
              <div>Free Express Courier</div>
            </div>
            <div className="product-perk-item">
              <i className="fa-solid fa-rotate-left" />
              <div>7-Day Return Window</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
