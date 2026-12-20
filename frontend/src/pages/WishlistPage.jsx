import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useStore } from "../context/StoreContext";

export default function WishlistPage() {
  const { user, authLoading, syncVersion, addToast, setWishlistCount, refreshCounts } = useStore();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadWishlist = useCallback(async (showSpinner = false) => {
    if (!user) return;
    if (showSpinner) setLoading(true);
    try {
      const data = await api.fetchWishlist();
      setItems(data.items || []);
      setWishlistCount(data.count || 0);
    } catch {
      addToast("Could not load wishlist.", "error");
    } finally {
      setLoading(false);
    }
  }, [user, addToast, setWishlistCount]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/login");
      return;
    }
    loadWishlist(syncVersion === 0);
  }, [authLoading, user, navigate, loadWishlist, syncVersion]);

  async function handleRemove(item) {
    try {
      const data = await api.removeWishlistItem(item.id);
      setItems(data.items || []);
      setWishlistCount(data.count || 0);
    } catch (err) {
      addToast(err.message || "Could not remove from wishlist.", "error");
      refreshCounts();
    }
  }

  async function handleMoveToCart(product) {
    try {
      const res = await api.addToCart(product.id, 1);
      addToast(res.message || `"${product.name}" added to cart!`);
      refreshCounts();
    } catch (err) {
      addToast(err.message || "Could not add to bag.", "error");
    }
  }

  if (loading || authLoading) {
    return (
      <div className="luxe-container" style={{ paddingTop: "3rem" }}>
        <div className="luxe-empty-card">
          <i className="fa fa-spinner fa-spin" style={{ fontSize: "2rem", color: "var(--accent-gold)" }} />
        </div>
      </div>
    );
  }

  return (
    <div className="luxe-container" style={{ paddingTop: "2rem" }}>
      <div className="luxe-section-header">
        <div>
          <h1 className="luxe-section-title">Your Private Wishlist</h1>
          <p className="luxe-section-subtitle">
            {items.length} reserved piece{items.length === 1 ? "" : "s"} saved for future acquisition
          </p>
        </div>
        {items.length > 0 && (
          <Link to="/" className="luxe-btn-outline">
            <i className="fa fa-compass" />
            <span>Explore Catalog</span>
          </Link>
        )}
      </div>

      {items.length > 0 ? (
        <div className="luxe-product-grid animate-fade-up">
          {items.map((item) => (
            <div key={item.id} className="luxe-card">
              <div className="luxe-card-badges">
                <span className="card-badge-cat">{item.product.category.name}</span>
              </div>

              <div className="luxe-card-actions-top">
                <button
                  type="button"
                  className="card-fav-btn"
                  style={{ color: "var(--accent-rose)" }}
                  title="Remove from wishlist"
                  onClick={() => handleRemove(item)}
                >
                  <i className="fa-solid fa-heart" />
                </button>
              </div>

              <div
                className="luxe-card-media"
                style={{ cursor: "pointer" }}
                onClick={() => navigate(`/product/${item.product.id}`)}
              >
                {item.product.image_url ? (
                  <img
                    src={item.product.image_url}
                    alt={item.product.name}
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
                <h3 className="luxe-card-title" title={item.product.name}>
                  {item.product.name}
                </h3>
                <p className="luxe-card-desc">{item.product.description}</p>

                <div className="luxe-card-footer">
                  <div className="luxe-card-price-block">
                    <span className="luxe-card-price-label">Price</span>
                    <span className="luxe-card-price">₹{Math.round(item.product.price)}</span>
                  </div>

                  <button
                    type="button"
                    className="luxe-btn-primary"
                    style={{ padding: "8px 16px", fontSize: "0.82rem" }}
                    onClick={() => handleMoveToCart(item.product)}
                  >
                    <i className="fa-solid fa-bag-shopping" />
                    <span>Add to Bag</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="luxe-empty-card">
          <div className="luxe-empty-icon">
            <i className="fa-regular fa-heart" />
          </div>
          <h2 className="luxe-empty-title">Your Wishlist is Empty</h2>
          <p className="luxe-empty-text">
            Tap the heart icon on any piece to save it to your private portfolio and receive priority availability notifications.
          </p>
          <Link to="/" className="luxe-btn-primary">
            <i className="fa-solid fa-gem" />
            <span>Explore Exclusive Catalog</span>
          </Link>
        </div>
      )}
    </div>
  );
}
