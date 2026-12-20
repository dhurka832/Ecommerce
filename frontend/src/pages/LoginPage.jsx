import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useStore } from "../context/StoreContext";

export default function LoginPage() {
  const { setUser, refreshCounts, addToast } = useStore();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function fillDemoCredentials() {
    setUsername("Dhurka");
    setPassword("Dhurka@345");
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await api.login(username, password);
      setUser(res.user);
      await refreshCounts(res.user);
      addToast(`Welcome back, ${res.user.username}!`);
      navigate("/");
    } catch (err) {
      setError(err.message || "Invalid username or password.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-split-card animate-fade-up">
        <div className="auth-visual-panel">
          <div>
            <div className="luxe-brand" style={{ color: "#ffffff", marginBottom: "2rem" }}>
              <span>LUXE</span>
              <span className="luxe-brand-dot" />
            </div>
            <h2 style={{ fontSize: "2.2rem", color: "#ffffff", lineHeight: 1.2, marginBottom: "1rem" }}>
              Access Your Curated Portfolio
            </h2>
            <p style={{ color: "rgba(255,255,255,0.7)", fontSize: "0.95rem", lineHeight: 1.6 }}>
              Sign in to access your curated portfolio, synchronized wishlists, and express 1-click checkout.
            </p>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem",
              borderTop: "1px solid rgba(255,255,255,0.1)",
              paddingTop: "1.5rem",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.82rem", color: "rgba(255,255,255,0.8)" }}>
              <i className="fa-solid fa-circle-check" style={{ color: "#fbbf24" }} /> Member-Only Limited Edition Pieces
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.82rem", color: "rgba(255,255,255,0.8)" }}>
              <i className="fa-solid fa-circle-check" style={{ color: "#fbbf24" }} /> Real-Time Courier Tracking
            </div>
          </div>
        </div>

        <div className="auth-form-panel">
          <h1 className="auth-title">Welcome Back</h1>
          <p className="auth-subtitle">Enter your credentials to manage your acquisitions</p>

          {error && (
            <div
              style={{
                background: "var(--accent-rose-light)",
                border: "1px solid var(--accent-rose)",
                borderRadius: "var(--radius-md)",
                padding: "1rem",
                marginBottom: "1.5rem",
                color: "var(--accent-rose)",
                fontSize: "0.85rem",
                fontWeight: 600,
              }}
            >
              {error}
            </div>
          )}

          <div className="test-cards-card" style={{ marginBottom: "1.5rem" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <div style={{ fontSize: "0.82rem", color: "var(--text-body)" }}>
                <div style={{ fontWeight: 700, color: "var(--text-dark)", marginBottom: 4 }}>
                  <i className="fa-solid fa-key" style={{ color: "var(--accent-gold)", marginRight: 6 }} />
                  Demo Account
                </div>
                <div>
                  Username: <strong>Dhurka</strong> &nbsp;·&nbsp; Password: <strong>Dhurka@345</strong>
                </div>
              </div>
              <button
                type="button"
                className="test-chip"
                onClick={fillDemoCredentials}
              >
                Fill Demo Credentials
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="luxe-form-group">
              <label className="luxe-form-label">Username</label>
              <input
                type="text"
                className="luxe-input"
                placeholder="Enter username"
                required
                autoFocus
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div className="luxe-form-group">
              <label className="luxe-form-label">Password</label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPass ? "text" : "password"}
                  className="luxe-input"
                  placeholder="Enter password"
                  required
                  autoComplete="current-password"
                  style={{ paddingRight: 42 }}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  style={{
                    position: "absolute",
                    right: 12,
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "transparent",
                    border: "none",
                    color: "var(--text-subtle)",
                    cursor: "pointer",
                    padding: 4,
                  }}
                  aria-label="Toggle password visibility"
                >
                  <i className={`fa ${showPass ? "fa-eye-slash" : "fa-eye"}`} />
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="luxe-btn-gold"
              style={{ width: "100%", padding: 14, fontSize: "1rem", marginTop: "0.5rem" }}
            >
              <i className="fa-solid fa-arrow-right-to-bracket" />
              <span>{submitting ? "Signing In..." : "Sign In to Account"}</span>
            </button>
          </form>

          <div style={{ textAlign: "center", marginTop: "1.75rem", fontSize: "0.85rem", color: "var(--text-muted)" }}>
            New to LUXE?{" "}
            <Link to="/register" style={{ fontWeight: 700, color: "var(--accent-gold-dark)" }}>
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
