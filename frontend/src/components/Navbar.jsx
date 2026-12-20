import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useStore } from "../context/StoreContext";

export default function Navbar() {
  const { user, cartCount, wishlistCount, logout } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const urlQuery = new URLSearchParams(location.search).get("q") || "";
  const [searchInput, setSearchInput] = useState(urlQuery);
  const debounceRef = useRef(null);

  useEffect(() => {
    setSearchInput(urlQuery);
    setMobileOpen(false);
  }, [urlQuery, location.pathname]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  function handleSearchChange(e) {
    const val = e.target.value;
    setSearchInput(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (location.pathname === "/") {
      const trimmed = val.trim();
      if (!trimmed && urlQuery) {
        navigate("/");
        return;
      }
      if (trimmed) {
        debounceRef.current = setTimeout(() => {
          navigate(`/?q=${encodeURIComponent(trimmed)}`);
        }, 250);
      }
    }
  }

  function handleSearch(e) {
    e.preventDefault();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = searchInput.trim();
    navigate(trimmed ? `/?q=${encodeURIComponent(trimmed)}` : "/");
  }

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  return (
    <header className="luxe-header">
      <div className="luxe-container">
        <div className="luxe-nav-wrapper">
          <Link to="/" className="luxe-brand">
            <span>LUXE</span>
          </Link>

          <form className="luxe-search-form" onSubmit={handleSearch}>
            <div className="luxe-search-box">
              <i className="fa fa-search luxe-search-icon" />
              <input
                type="search"
                className="luxe-search-input"
                placeholder="Search curated luxury pieces..."
                value={searchInput}
                onChange={handleSearchChange}
              />
              <button type="submit" className="luxe-search-btn">
                <span>Find</span>
              </button>
            </div>
          </form>

          <nav className="luxe-nav-actions">
            {user ? (
              <>
                <Link to="/wishlist" className="luxe-nav-link" title="Your Wishlist">
                  <i className="fa-regular fa-heart" />
                  <span>Saved</span>
                  {wishlistCount > 0 && <span className="nav-count-badge">{wishlistCount}</span>}
                </Link>
                <Link to="/cart" className="luxe-nav-link" title="Shopping Cart">
                  <i className="fa fa-bag-shopping" />
                  <span>Bag</span>
                  {cartCount > 0 && <span className="nav-count-badge">{cartCount}</span>}
                </Link>
                <Link to="/orders" className="luxe-nav-link" title="Order History">
                  <i className="fa fa-box" />
                  <span>Orders</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="luxe-btn-primary"
                  style={{ padding: "8px 16px" }}
                >
                  <i className="fa fa-arrow-right-from-bracket" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="luxe-nav-link">
                  <i className="fa fa-arrow-right-to-bracket" />
                  <span>Sign In</span>
                </Link>
                <Link to="/register" className="luxe-btn-primary">
                  <span>Create Account</span>
                </Link>
              </>
            )}
          </nav>

          <button
            type="button"
            className="luxe-mobile-toggle"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            <i className={`fa ${mobileOpen ? "fa-times" : "fa-bars"}`} />
          </button>
        </div>
      </div>

      <div className={`luxe-mobile-menu ${mobileOpen ? "active" : ""}`}>
        <form onSubmit={handleSearch} style={{ marginBottom: "0.5rem" }}>
          <div className="luxe-search-box">
            <i className="fa fa-search luxe-search-icon" />
            <input
              type="search"
              className="luxe-search-input"
              placeholder="Search catalog..."
              value={searchInput}
              onChange={handleSearchChange}
            />
            <button type="submit" className="luxe-search-btn">
              Find
            </button>
          </div>
        </form>

        {user ? (
          <>
            <Link to="/wishlist" className="luxe-nav-link">
              <i className="fa-regular fa-heart" /> Wishlist ({wishlistCount})
            </Link>
            <Link to="/cart" className="luxe-nav-link">
              <i className="fa fa-bag-shopping" /> Shopping Bag ({cartCount})
            </Link>
            <Link to="/orders" className="luxe-nav-link">
              <i className="fa fa-box" /> Order History
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="luxe-btn-primary"
              style={{ width: "100%" }}
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="luxe-nav-link">
              <i className="fa fa-arrow-right-to-bracket" /> Sign In
            </Link>
            <Link to="/register" className="luxe-btn-primary" style={{ textAlign: "center" }}>
              Create Account
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
