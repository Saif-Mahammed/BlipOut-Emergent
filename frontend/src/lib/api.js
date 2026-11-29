import axios from "axios";

export const API_BASE = process.env.REACT_APP_API_BASE_URL || "https://api.blipout.tech";
export const TOKEN_KEY = "blipout_token";

const http = axios.create({ baseURL: API_BASE, timeout: 10000 });
http.interceptors.request.use((cfg) => {
  const t = localStorage.getItem(TOKEN_KEY);
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

const data = (p) => p.then((r) => r.data?.data ?? r.data);

export const errorMessage = (e) => {
  if (!e?.response) return "Can't reach BlipOut servers right now. Please try again shortly.";
  const d = e.response.data || {};
  return d.message || d.error || (typeof d.detail === "string" ? d.detail : null) || `Request failed (${e.response.status})`;
};

export const asList = (d, ...keys) => {
  if (Array.isArray(d)) return d;
  for (const k of [...keys, "items", "results", "data"]) if (Array.isArray(d?.[k])) return d[k];
  return [];
};

export const api = {
  verifyWidgetOtp: (accessToken) => data(http.post("/api/auth/verify-widget-otp", { accessToken })),
  session: () => data(http.get("/api/session")),
  stores: (params) => data(http.get("/api/stores", { params })),
  store: (id) => data(http.get(`/api/stores/${id}`)),
  products: (params) => data(http.get("/api/products", { params })),
  getCart: () => data(http.get("/api/cart")),
  saveCart: (body) => data(http.post("/api/cart", body)),
  createRazorpayOrder: (body) => data(http.post("/api/razorpay/create-order", body)),
  verifyRazorpay: (body) => data(http.post("/api/razorpay/verify", body)),
  createOrder: (body) => data(http.post("/api/orders", body)),
  orders: () => data(http.get("/api/orders")),
  order: (id) => data(http.get(`/api/orders/${id}`)),
  rateOrder: (id, body) => data(http.post(`/api/orders/${id}/rating`, body)),
  wallet: () => data(http.get("/api/wallet")),
  topupWallet: (body) => data(http.post("/api/wallet/topup", body)),
  createDispute: (body) => data(http.post("/api/disputes", body)),
  updateProfile: (body) => data(http.patch("/api/profile", body)),
  createStore: (body) => data(http.post("/api/stores", body)),
  updateStore: (id, body) => data(http.patch(`/api/stores/${id}`, body)),
  storeOrders: (storeId) => data(http.get("/api/orders", { params: { storeId } })),
  updateOrderStatus: (id, status) => data(http.patch(`/api/orders/${id}/status`, { status })),
  uploadProof: (id, file) => {
    const fd = new FormData();
    fd.append("photo", file);
    return data(http.post(`/api/orders/${id}/proof`, fd));
  },
  createProduct: (body) => data(http.post("/api/products", body)),
  updateProduct: (id, body) => data(http.patch(`/api/products/${id}`, body)),
  settlements: (storeId) => data(http.get(`/api/stores/${storeId}/settlements`)),
  storeDisputes: (storeId) => data(http.get("/api/disputes", { params: { storeId } })),
  adminOverview: () => data(http.get("/api/admin/overview")),
  adminStores: () => data(http.get("/api/admin/stores")),
  adminUpdateStore: (id, body) => data(http.patch(`/api/admin/stores/${id}`, body)),
  adminDisputes: () => data(http.get("/api/admin/disputes")),
  resolveDispute: (id, body) => data(http.post(`/api/admin/disputes/${id}/resolve`, body)),
  uploadStoreCover: (id, file) => {
    const fd = new FormData();
    fd.append("photo", file);
    return data(http.post(`/api/stores/${id}/cover`, fd));
  },
  favorites: () => data(http.get("/api/favorites")),
  addFavorite: (storeId) => data(http.post("/api/favorites", { store_id: storeId })),
  removeFavorite: (storeId) => data(http.delete(`/api/favorites/${storeId}`)),
  community: (params) => data(http.get("/api/community", { params })),
  createPost: (body) => data(http.post("/api/community", body)),
  likePost: (id) => data(http.post(`/api/community/${id}/like`)),
  notifications: () => data(http.get("/api/notifications")),
  readNotifications: () => data(http.post("/api/notifications/read")),
  storeReviews: (id) => data(http.get(`/api/stores/${id}/reviews`)),
  addReview: (id, body) => data(http.post(`/api/stores/${id}/reviews`, body)),
  cancelOrder: (id, body) => data(http.post(`/api/orders/${id}/cancel`, body)),
  aiRefund: (body) => data(http.post("/api/ai/refund-request", body)),
  aiChat: (body) => data(http.post("/api/ai/chat", body, { timeout: 45000 })),
  aiScanProduct: (file, storeId) => {
    const fd = new FormData();
    fd.append("photo", file);
    if (storeId) fd.append("store_id", storeId);
    return data(http.post("/api/ai/scan-product", fd, { timeout: 45000 }));
  },
};

const scripts = {};
export const loadScript = (src) =>
  (scripts[src] ||= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src; s.async = true;
    s.onload = resolve;
    s.onerror = () => { delete scripts[src]; reject(new Error(`Failed to load ${src}`)); };
    document.body.appendChild(s);
  }));
