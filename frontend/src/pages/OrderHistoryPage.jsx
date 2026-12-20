import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useStore } from "../context/StoreContext";

export default function OrderHistoryPage() {
  const { user, authLoading, addToast } = useStore();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/login");
      return;
    }
    api
      .fetchOrders()
      .then((data) => setOrders(data.orders || []))
      .catch(() => addToast("Could not load order history.", "error"))
      .finally(() => setLoading(false));
  }, [authLoading, user, navigate, addToast]);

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
          <h1 className="luxe-section-title">Order History &amp; Tracking</h1>
          <p className="luxe-section-subtitle">
            {orders.length} order{orders.length === 1 ? "" : "s"} recorded in your personal client log
          </p>
        </div>
        <Link to="/" className="luxe-btn-outline">
          <i className="fa fa-compass" />
          <span>Browse Catalog</span>
        </Link>
      </div>

      {orders.length > 0 ? (
        <div className="order-history-list animate-fade-up">
          {orders.map((order) => (
            <div key={order.id} className="order-receipt-card">
              <div className="order-receipt-header">
                <div>
                  <div
                    style={{
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: 1,
                      color: "var(--accent-gold-dark)",
                    }}
                  >
                    Official Receipt {order.receipt_number}
                  </div>
                  <div
                    style={{
                      fontSize: "0.85rem",
                      color: "var(--text-muted)",
                      marginTop: 4,
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <i className="fa-regular fa-calendar" style={{ color: "var(--accent-gold)" }} />
                    <span>{order.created_at}</span>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                  {order.status === "Paid" ? (
                    <span className="order-badge-paid">
                      <i className="fa-solid fa-circle-check" /> Paid &amp; Processing
                    </span>
                  ) : (
                    <span
                      className="order-badge-paid"
                      style={{ background: "#f1f5f9", color: "var(--text-body)" }}
                    >
                      {order.status}
                    </span>
                  )}

                  <div
                    style={{
                      fontFamily: "var(--font-display)",
                      fontSize: "1.4rem",
                      fontWeight: 800,
                      color: "var(--text-dark)",
                    }}
                  >
                    ₹{Math.round(order.total_price)}
                  </div>
                </div>
              </div>

              <div
                style={{
                  margin: "1.25rem 0 1rem",
                  background: "#f8fafc",
                  border: "1px solid var(--border-light)",
                  borderRadius: "var(--radius-md)",
                  padding: "1rem 1.25rem",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
                    color: "var(--text-muted)",
                    marginBottom: "0.5rem",
                  }}
                >
                  <span style={{ color: "var(--accent-emerald)" }}>
                    <i className="fa-solid fa-check" /> Order Placed
                  </span>
                  <span style={{ color: "var(--accent-emerald)" }}>
                    <i className="fa-solid fa-check" /> Payment Authorized
                  </span>
                  <span style={{ color: "var(--accent-gold-dark)" }}>
                    <i className="fa-solid fa-box" /> Preparing Delivery
                  </span>
                  <span style={{ color: "var(--text-subtle)" }}>
                    <i className="fa-solid fa-truck" /> Dispatched
                  </span>
                </div>
                <div
                  style={{
                    height: 6,
                    background: "#e2e8f0",
                    borderRadius: "var(--radius-pill)",
                    overflow: "hidden",
                    position: "relative",
                  }}
                >
                  <div
                    style={{
                      width: "75%",
                      height: "100%",
                      background: "var(--accent-gold-gradient)",
                      borderRadius: "var(--radius-pill)",
                    }}
                  />
                </div>
              </div>

              <div
                style={{
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  color: "var(--text-subtle)",
                  marginTop: "1rem",
                }}
              >
                Acquired Pieces ({order.items.length}):
              </div>

              <div className="order-items-chip-deck">
                {order.items.length > 0 ? (
                  order.items.map((oi) => (
                    <div key={oi.id} className="order-item-pill">
                      <strong style={{ color: "var(--text-dark)" }}>{oi.product_name}</strong>{" "}
                      &nbsp;·&nbsp; Qty: {oi.quantity} &nbsp;·&nbsp; ₹{Math.round(oi.total_price)}
                    </div>
                  ))
                ) : (
                  <div className="order-item-pill">No item details recorded</div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="luxe-empty-card">
          <div className="luxe-empty-icon">
            <i className="fa-solid fa-box-open" />
          </div>
          <h2 className="luxe-empty-title">No Orders Yet</h2>
          <p className="luxe-empty-text">
            Your portfolio is currently awaiting its first order. Experience curated luxury shopping with 2-4 day express delivery.
          </p>
          <Link to="/" className="luxe-btn-primary">
            <i className="fa-solid fa-gem" />
            <span>Start Curating Your Style</span>
          </Link>
        </div>
      )}
    </div>
  );
}
