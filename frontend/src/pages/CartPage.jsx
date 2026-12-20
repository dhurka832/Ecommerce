import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useStore } from "../context/StoreContext";

export default function CartPage() {
  const { user, authLoading, syncVersion, addToast, setCartCount, refreshCounts } = useStore();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadCart = useCallback(async (showSpinner = false) => {
    if (!user) return;
    if (showSpinner) setLoading(true);
    try {
      const data = await api.fetchCart();
      setItems(data.items || []);
      setTotal(data.total || 0);
      setCartCount(data.item_count || 0);
    } catch {
      addToast("Could not load shopping bag.", "error");
    } finally {
      setLoading(false);
    }
  }, [user, addToast, setCartCount]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/login");
      return;
    }
    loadCart(syncVersion === 0);
  }, [authLoading, user, navigate, loadCart, syncVersion]);

  async function handleQuantityChange(item, nextQty) {
    try {
      const data = await api.updateCartItem(item.id, nextQty);
      setItems(data.items || []);
      setTotal(data.total || 0);
      setCartCount(data.item_count || 0);
    } catch (err) {
      addToast(err.message || "Failed to update quantity.", "error");
      refreshCounts();
    }
  }

  async function handleRemove(item) {
    try {
      const data = await api.removeCartItem(item.id);
      setItems(data.items || []);
      setTotal(data.total || 0);
      setCartCount(data.item_count || 0);
    } catch (err) {
      addToast(err.message || "Failed to remove item.", "error");
      refreshCounts();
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
          <h1 className="luxe-section-title">Your Shopping Bag</h1>
          <p className="luxe-section-subtitle">
            {items.length} curated item{items.length === 1 ? "" : "s"} in your private selection
          </p>
        </div>
        {items.length > 0 && (
          <Link to="/" className="luxe-btn-outline">
            <i className="fa fa-arrow-left" />
            <span>Continue Exploring</span>
          </Link>
        )}
      </div>

      {items.length > 0 ? (
        <div className="cart-layout animate-fade-up">
          <div className="cart-items-container">
            {items.map((item) => (
              <div key={item.id} className="cart-item-card">
                <div className="cart-item-thumb">
                  {item.product.image_url ? (
                    <img src={item.product.image_url} alt={item.product.name} />
                  ) : (
                    <i className="fa-solid fa-gem" style={{ color: "var(--text-subtle)", fontSize: "1.5rem" }} />
                  )}
                </div>

                <div className="cart-item-info">
                  <div className="cart-item-cat">{item.product.category.name}</div>
                  <h3 className="cart-item-name" title={item.product.name}>
                    {item.product.name}
                  </h3>
                  <div className="cart-item-unit-price">₹{Math.round(item.product.price)} per unit</div>

                  <div className="cart-qty-stepper">
                    <button
                      type="button"
                      className="stepper-btn"
                      disabled={item.quantity <= 1}
                      aria-label="Decrease quantity"
                      onClick={() => handleQuantityChange(item, item.quantity - 1)}
                    >
                      −
                    </button>

                    <span className="stepper-val">{item.quantity}</span>

                    <button
                      type="button"
                      className="stepper-btn"
                      aria-label="Increase quantity"
                      onClick={() => handleQuantityChange(item, item.quantity + 1)}
                    >
                      +
                    </button>

                    <button
                      type="button"
                      className="cart-remove-link"
                      style={{ background: "transparent", border: "none", cursor: "pointer" }}
                      onClick={() => handleRemove(item)}
                    >
                      <i className="fa fa-trash-can" style={{ marginRight: 4 }} /> Remove
                    </button>
                  </div>
                </div>

                <div className="cart-item-total">
                  <div className="luxe-card-price-label">Subtotal</div>
                  <div className="cart-item-total-price">₹{Math.round(item.total_price)}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="order-summary-card">
            <h2 className="summary-title">Summary</h2>

            <div className="summary-row">
              <span>Items Subtotal ({items.length})</span>
              <strong>₹{Math.round(total)}</strong>
            </div>

            <div className="summary-row">
              <span>Express Courier</span>
              <strong style={{ color: "var(--accent-emerald)" }}>Complimentary</strong>
            </div>

            <div className="summary-row">
              <span>Estimated Taxes</span>
              <strong>Included</strong>
            </div>

            <div className="summary-divider" />

            <div className="summary-total-row">
              <span>Total Due</span>
              <span className="summary-total-val">₹{Math.round(total)}</span>
            </div>

            <Link
              to="/checkout"
              className="luxe-btn-gold"
              style={{ width: "100%", padding: 14, textAlign: "center", fontSize: "1rem" }}
            >
              <i className="fa-solid fa-lock" />
              <span>Proceed to Secure Checkout</span>
            </Link>

            <div className="summary-trust-badge">
              <i className="fa-solid fa-shield-halved" style={{ color: "var(--accent-gold)" }} />
              <span>Protected with 256-bit encrypted checkout</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="luxe-empty-card">
          <div className="luxe-empty-icon">
            <i className="fa-solid fa-bag-shopping" />
          </div>
          <h2 className="luxe-empty-title">Your Shopping Bag is Empty</h2>
          <p className="luxe-empty-text">
            You haven&apos;t reserved any luxury items yet. Explore our curated catalogue and discover pieces crafted for you.
          </p>
          <Link to="/" className="luxe-btn-primary">
            <i className="fa-solid fa-compass" />
            <span>Discover Collections</span>
          </Link>
        </div>
      )}
    </div>
  );
}
