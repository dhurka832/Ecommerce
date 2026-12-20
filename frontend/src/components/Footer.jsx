import React from "react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="luxe-footer">
      <div className="luxe-container">
        <div className="footer-content">
          <div>
            <div className="footer-brand">
              LUXE<span className="luxe-brand-dot" />
            </div>
            <div className="footer-copy">
              Crafted for discerning collectors &amp; shoppers worldwide.
            </div>
          </div>
          <div className="footer-links">
            <Link to="/" className="footer-link">
              Catalog
            </Link>
            <Link to="/cart" className="footer-link">
              Shopping Bag
            </Link>
            <Link to="/wishlist" className="footer-link">
              Wishlist
            </Link>
            <Link to="/orders" className="footer-link">
              Order Status
            </Link>
          </div>
          <div className="footer-copy">© 2026 LUXE Studio Inc. All rights reserved.</div>
        </div>
      </div>
    </footer>
  );
}
