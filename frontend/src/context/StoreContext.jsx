import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { api } from "../api";

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);
  const [wishlistCount, setWishlistCount] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [syncVersion, setSyncVersion] = useState(0);

  const userRef = useRef(null);
  userRef.current = user;

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = "success") => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast]
  );

  const refreshCounts = useCallback(async (activeUser) => {
    const targetUser = activeUser !== undefined ? activeUser : userRef.current;
    if (!targetUser) {
      setCartCount(0);
      setWishlistCount(0);
      return;
    }
    try {
      const [cartData, wishlistData] = await Promise.all([
        api.fetchCart(),
        api.fetchWishlist(),
      ]);
      setCartCount(cartData.item_count || 0);
      setWishlistCount(wishlistData.count || 0);
    } catch {
      // Ignore transient count fetch errors
    }
  }, []);

  const notifyStoreUpdated = useCallback(() => {
    setSyncVersion((v) => v + 1);
    refreshCounts();
  }, [refreshCounts]);

  const loadSession = useCallback(async () => {
    setAuthLoading(true);
    try {
      const data = await api.fetchMe();
      const nextUser = data.authenticated ? data.user : null;
      userRef.current = nextUser;
      setUser(nextUser);
      await refreshCounts(nextUser);
    } catch {
      userRef.current = null;
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, [refreshCounts]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const logout = useCallback(async () => {
    await api.logout();
    userRef.current = null;
    setUser(null);
    setCartCount(0);
    setWishlistCount(0);
    addToast("Signed out successfully.");
  }, [addToast]);

  return (
    <StoreContext.Provider
      value={{
        user,
        setUser,
        authLoading,
        cartCount,
        setCartCount,
        wishlistCount,
        setWishlistCount,
        toasts,
        addToast,
        dismissToast,
        refreshCounts,
        notifyStoreUpdated,
        syncVersion,
        loadSession,
        logout,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
