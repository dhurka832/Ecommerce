import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useStore } from "../context/StoreContext";

const TEST_CARDS = [
  { label: "✅ Standard Success (4242...)", number: "4242424242424242" },
  { label: "❌ Card Declined (4000...)", number: "4000000000000002" },
  { label: "⚠️ Insufficient Funds (4000...9995)", number: "4000000000009995" },
];

export default function CheckoutPage() {
  const { user, authLoading, addToast, notifyStoreUpdated } = useStore();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [cardNumber, setCardNumber] = useState("");
  const [expMonth, setExpMonth] = useState("");
  const [expYear, setExpYear] = useState("");
  const [cvc, setCvc] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/login");
      return;
    }
    api
      .fetchCart()
      .then((data) => {
        setItems(data.items || []);
        setTotal(data.total || 0);
      })
      .catch(() => addToast("Could not load checkout items.", "error"))
      .finally(() => setLoading(false));
  }, [authLoading, user, navigate, addToast]);

  function formatCardInput(raw) {
    const digits = raw.replace(/\D/g, "").slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
  }

  function displayMaskedCard() {
    if (!cardNumber) return "•••• •••• •••• ••••";
    let display = cardNumber;
    while (display.length < 19) {
      if (display.length === 4 || display.length === 9 || display.length === 14) {
        display += " ";
      } else {
        display += "•";
      }
    }
    return display;
  }

  function displayExpiry() {
    const mm = expMonth ? String(expMonth).padStart(2, "0") : "MM";
    const yy = expYear ? String(expYear).slice(-2) : "YY";
    return `${mm}/${yy}`;
  }

  function applyTestCard(num) {
    setCardNumber(formatCardInput(num));
    setExpMonth("12");
    setExpYear("2028");
    setCvc("123");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.submitCheckout({
        card_number: cardNumber,
        exp_month: expMonth,
        exp_year: expYear,
        cvc,
      });
      notifyStoreUpdated();
      navigate("/order-success", { state: { order: res.order } });
    } catch (err) {
      addToast(err.message || "Payment failed.", "error");
    } finally {
      setSubmitting(false);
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
          <h1 className="luxe-section-title">Encrypted Checkout</h1>
          <p className="luxe-section-subtitle">
            Complete your transaction with bank-level encryption via Stripe
          </p>
        </div>
      </div>

      <div className="checkout-layout animate-fade-up">
        <div className="checkout-card">
          <div className="virtual-credit-card">
            <div className="card-top-row">
              <div className="card-chip" />
              <div className="card-logo">LUXE VIP</div>
            </div>

            <div className="card-number-display">{displayMaskedCard()}</div>

            <div className="card-bottom-row">
              <div className="card-holder-col">
                <span className="card-label-small">Cardholder</span>
                <span className="card-val-text">{user?.username?.toUpperCase()}</span>
              </div>
              <div className="card-holder-col" style={{ textAlign: "right" }}>
                <span className="card-label-small">Expires</span>
                <span className="card-val-text">{displayExpiry()}</span>
              </div>
            </div>
          </div>

          <div className="test-cards-card">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontSize: "0.8rem",
                fontWeight: 700,
                color: "var(--text-dark)",
              }}
            >
              <i className="fa-solid fa-wand-magic-sparkles" style={{ color: "var(--accent-gold)" }} />
              <span>1-Click Test Cards Simulator:</span>
            </div>
            <div className="test-card-chips">
              {TEST_CARDS.map((card) => (
                <button
                  key={card.number}
                  type="button"
                  className="test-chip"
                  onClick={() => applyTestCard(card.number)}
                >
                  {card.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="luxe-form-group">
              <label className="luxe-form-label">Card Number</label>
              <input
                type="text"
                className="luxe-input"
                placeholder="4242 4242 4242 4242"
                maxLength={19}
                required
                autoComplete="off"
                value={cardNumber}
                onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
              />
            </div>

            <div className="form-grid-2">
              <div className="luxe-form-group">
                <label className="luxe-form-label">Expiry Month</label>
                <input
                  type="number"
                  className="luxe-input"
                  placeholder="12"
                  min={1}
                  max={12}
                  required
                  value={expMonth}
                  onChange={(e) => setExpMonth(e.target.value)}
                />
              </div>
              <div className="luxe-form-group">
                <label className="luxe-form-label">Expiry Year</label>
                <input
                  type="number"
                  className="luxe-input"
                  placeholder="2028"
                  min={2024}
                  max={2050}
                  required
                  value={expYear}
                  onChange={(e) => setExpYear(e.target.value)}
                />
              </div>
            </div>

            <div className="luxe-form-group">
              <label className="luxe-form-label">Security CVC</label>
              <input
                type="text"
                className="luxe-input"
                placeholder="123"
                maxLength={4}
                required
                autoComplete="off"
                value={cvc}
                onChange={(e) => setCvc(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={submitting || items.length === 0}
              className="luxe-btn-gold"
              style={{ width: "100%", padding: 14, fontSize: "1.05rem", marginTop: "1rem" }}
            >
              <i className="fa-solid fa-lock" />
              <span>
                {submitting ? "Authorizing..." : `Authorize & Pay ₹${Math.round(total)}`}
              </span>
            </button>

            <div
              style={{
                textAlign: "center",
                marginTop: "1.25rem",
                fontSize: "0.78rem",
                color: "var(--text-muted)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <i className="fa-solid fa-shield-halved" style={{ color: "var(--accent-emerald)" }} />
              <span>Certified PCI DSS Level 1 Compliant Transaction</span>
            </div>
          </form>
        </div>

        <div className="order-summary-card">
          <h2 className="summary-title">Acquisition Review</h2>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "0.85rem",
              marginBottom: "1.5rem",
              maxHeight: 280,
              overflowY: "auto",
              paddingRight: 4,
            }}
          >
            {items.map((item) => (
              <div
                key={item.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  background: "#f8fafc",
                  border: "1px solid var(--border-light)",
                  borderRadius: "var(--radius-md)",
                  padding: "10px 12px",
                }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: "var(--radius-sm)",
                    background: "#ffffff",
                    overflow: "hidden",
                    flexShrink: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {item.product.image_url ? (
                    <img
                      src={item.product.image_url}
                      alt={item.product.name}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  ) : (
                    <i className="fa-solid fa-gem" style={{ color: "var(--text-subtle)" }} />
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: "0.88rem",
                      color: "var(--text-dark)",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {item.product.name}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    Qty: {item.quantity} × ₹{Math.round(item.product.price)}
                  </div>
                </div>
                <div style={{ fontWeight: 800, fontSize: "0.95rem", color: "var(--text-dark)" }}>
                  ₹{Math.round(item.total_price)}
                </div>
              </div>
            ))}
          </div>

          <div className="summary-row">
            <span>Subtotal</span>
            <strong>₹{Math.round(total)}</strong>
          </div>

          <div className="summary-row">
            <span>Insured Courier</span>
            <strong style={{ color: "var(--accent-emerald)" }}>Complimentary</strong>
          </div>

          <div className="summary-divider" />

          <div className="summary-total-row">
            <span>Grand Total</span>
            <span className="summary-total-val">₹{Math.round(total)}</span>
          </div>

          <Link to="/cart" className="luxe-btn-outline" style={{ width: "100%", textAlign: "center" }}>
            <i className="fa fa-arrow-left" />
            <span>Modify Bag Items</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
