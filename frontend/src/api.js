function getCsrfToken() {
  const match = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : "";
}

async function apiFetch(url, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const headers = { ...(options.headers || {}) };

  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const csrf = getCsrfToken();
    if (csrf) {
      headers["X-CSRFToken"] = csrf;
    }
  }

  const res = await fetch(url, {
    credentials: "same-origin",
    ...options,
    method,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error || data.reply || `Request failed (${res.status})`);
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}

export const api = {
  fetchMe: () => apiFetch("/api/auth/me/"),
  login: (username, password) =>
    apiFetch("/api/auth/login/", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),
  register: (payload) =>
    apiFetch("/api/auth/register/", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  logout: () => apiFetch("/api/auth/logout/", { method: "POST" }),

  fetchCategories: () => apiFetch("/api/categories/"),
  fetchProducts: ({ q = "", category = "" } = {}) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    const qs = params.toString();
    return apiFetch(`/api/products/${qs ? `?${qs}` : ""}`);
  },
  fetchProduct: (id) => apiFetch(`/api/products/${id}/`),

  fetchCart: () => apiFetch("/api/cart/"),
  addToCart: (productId, quantity = 1) =>
    apiFetch(`/api/cart/add/${productId}/`, {
      method: "POST",
      body: JSON.stringify({ quantity }),
    }),
  updateCartItem: (itemId, quantity) =>
    apiFetch(`/api/cart/update/${itemId}/`, {
      method: "POST",
      body: JSON.stringify({ quantity }),
    }),
  removeCartItem: (itemId) =>
    apiFetch(`/api/cart/remove/${itemId}/`, { method: "DELETE" }),

  fetchWishlist: () => apiFetch("/api/wishlist/"),
  addToWishlist: (productId) =>
    apiFetch(`/api/wishlist/add/${productId}/`, { method: "POST" }),
  removeWishlistItem: (itemId) =>
    apiFetch(`/api/wishlist/remove/${itemId}/`, { method: "DELETE" }),

  submitCheckout: (payload) =>
    apiFetch("/api/checkout/", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  fetchOrders: () => apiFetch("/api/orders/"),

  sendChatMessage: (message) =>
    apiFetch("/api/chatbot/", {
      method: "POST",
      body: JSON.stringify({ message }),
    }),
};
