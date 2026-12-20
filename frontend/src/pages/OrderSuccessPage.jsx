import React from "react";
import { Link, useLocation } from "react-router-dom";

export default function OrderSuccessPage() {
  const location = useLocation();
  const order = location.state?.order;

  return (
    <div className="luxe-container-sm" style={{ paddingTop: "3.5rem", paddingBottom: "3.5rem" }}>
      <div className="order-success-card animate-fade-up">
        <div className="success-sparkle-icon">
          <i className="fa-solid fa-check" />
        </div>

        <div
          style={{
            fontSize: "0.8rem",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "1.5px",
            color: "var(--accent-gold-dark)",
            marginBottom: "0.5rem",
          }}
        >
          Payment Authorized Successfully
        </div>

        <h1 style={{ fontSize: "2.2rem", marginBottom: "0.75rem" }}>Order Confirmed!</h1>

        {order && (
          <div style={{ fontWeight: 700, color: "var(--text-dark)", marginBottom: "0.75rem" }}>
            Receipt {order.receipt_number} · ₹{Math.round(order.total_price)}
          </div>
        )}

        <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", marginBottom: "2rem", lineHeight: 1.6 }}>
          Thank you for acquiring your pieces with LUXE. Your order has been securely processed through Stripe and is now being prepared for expedited dispatch.
        </p>

        <div
          style={{
            background: "#f8fafc",
            border: "1px solid var(--border-light)",
            borderRadius: "var(--radius-md)",
            padding: "1.25rem",
            marginBottom: "2rem",
            textAlign: "left",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: "0.5rem" }}>
            <i className="fa-solid fa-truck-fast" style={{ color: "var(--accent-gold)", fontSize: "1.2rem" }} />
            <span style={{ fontWeight: 700, fontSize: "0.9rem", color: "var(--text-dark)" }}>
              Estimated Express Dispatch
            </span>
          </div>
          <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", margin: 0 }}>
            Tracking details and live courier status updates will be logged in your client portfolio shortly.
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          <Link to="/orders" className="luxe-btn-gold" style={{ padding: 14, fontSize: "0.95rem" }}>
            <i className="fa-solid fa-box" />
            <span>View in Client Portfolio</span>
          </Link>
          <Link to="/" className="luxe-btn-secondary" style={{ padding: 14, fontSize: "0.95rem" }}>
            <i className="fa-solid fa-compass" />
            <span>Continue Exploring</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
