import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useStore } from "../context/StoreContext";

export default function RegisterPage() {
  const { setUser, refreshCounts, addToast } = useStore();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password1, setPassword1] = useState("");
  const [password2, setPassword2] = useState("");
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setErrors({});
    setGeneralError("");
    setSubmitting(true);
    try {
      const res = await api.register({
        username,
        password1,
        password2,
      });
      setUser(res.user);
      await refreshCounts(res.user);
      addToast(`Welcome to LUXE, ${res.user.username}!`);
      navigate("/");
    } catch (err) {
      if (err.data?.errors) {
        setErrors(err.data.errors);
      }
      setGeneralError(err.message || "Registration failed.");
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
              Join an Elite Circle of Shoppers
            </h2>
            <p style={{ color: "rgba(255,255,255,0.7)", fontSize: "0.95rem", lineHeight: 1.6 }}>
              Register to unlock exclusive drop alerts, curated collections, and global express shipping benefits.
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
              <i className="fa-solid fa-gem" style={{ color: "#fbbf24" }} /> Complimentary Luxury Gift Packaging
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.82rem", color: "rgba(255,255,255,0.8)" }}>
              <i className="fa-solid fa-shield-check" style={{ color: "#fbbf24" }} /> Verified Authenticity Guarantee
            </div>
          </div>
        </div>

        <div className="auth-form-panel">
          <h1 className="auth-title">Create Account</h1>
          <p className="auth-subtitle">Join thousands experiencing modern curated luxury</p>

          {generalError && Object.keys(errors).length === 0 && (
            <div
              style={{
                background: "var(--accent-rose-light)",
                border: "1px solid var(--accent-rose)",
                borderRadius: "var(--radius-md)",
                padding: "1rem",
                marginBottom: "1.25rem",
                color: "var(--accent-rose)",
                fontSize: "0.85rem",
                fontWeight: 600,
              }}
            >
              {generalError}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="luxe-form-group">
              <label className="luxe-form-label">Username</label>
              <input
                type="text"
                className="luxe-input"
                placeholder="Choose a username"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
              {errors.username && (
                <div style={{ color: "var(--accent-rose)", fontSize: "0.78rem", fontWeight: 600, marginTop: 4 }}>
                  {errors.username.join(" ")}
                </div>
              )}
            </div>

            <div className="luxe-form-group">
              <label className="luxe-form-label">Password</label>
              <input
                type="password"
                className="luxe-input"
                placeholder="Create a strong password"
                required
                autoComplete="new-password"
                value={password1}
                onChange={(e) => setPassword1(e.target.value)}
              />
              {errors.password1 && (
                <div style={{ color: "var(--accent-rose)", fontSize: "0.78rem", fontWeight: 600, marginTop: 4 }}>
                  {errors.password1.join(" ")}
                </div>
              )}
            </div>

            <div className="luxe-form-group">
              <label className="luxe-form-label">Confirm Password</label>
              <input
                type="password"
                className="luxe-input"
                placeholder="Repeat your password"
                required
                autoComplete="new-password"
                value={password2}
                onChange={(e) => setPassword2(e.target.value)}
              />
              {errors.password2 && (
                <div style={{ color: "var(--accent-rose)", fontSize: "0.78rem", fontWeight: 600, marginTop: 4 }}>
                  {errors.password2.join(" ")}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="luxe-btn-gold"
              style={{ width: "100%", padding: 14, fontSize: "1rem", marginTop: "0.5rem" }}
            >
              <i className="fa-solid fa-user-plus" />
              <span>{submitting ? "Creating Account..." : "Create Membership Account"}</span>
            </button>
          </form>

          <div style={{ textAlign: "center", marginTop: "1.75rem", fontSize: "0.85rem", color: "var(--text-muted)" }}>
            Already a member?{" "}
            <Link to="/login" style={{ fontWeight: 700, color: "var(--accent-gold-dark)" }}>
              Sign in here
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
