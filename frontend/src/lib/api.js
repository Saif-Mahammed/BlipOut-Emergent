import axios from "axios";

export const API_BASE = process.env.REACT_APP_BACKEND_URL || process.env.REACT_APP_API_BASE_URL || "https://api.blipout.tech";
export const TOKEN_KEY = "blipout_token";

const http = axios.create({ baseURL: API_BASE, timeout: 10000 });
http.interceptors.request.use((cfg) => {
  const t = localStorage.getItem(TOKEN_KEY);
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

const data = (p) => p.then((r) => r.data?.data ?? r.data);
const idempotencyKey = () => globalThis.crypto?.randomUUID?.() || `checkout-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const withIdempotency = (key) => ({ headers: { "Idempotency-Key": key } });
const localCheckoutKeys = new Map();
const normalizeProfile = (profile = {}) => ({ ...profile, id: profile.id || profile.userId, role: profile.default_role || profile.role || "customer" });

function checkoutKeyFor(groups) {
  const canonical = JSON.stringify(groups || []);
  if (!localCheckoutKeys.has(canonical)) localCheckoutKeys.set(canonical, idempotencyKey());
  return localCheckoutKeys.get(canonical);
}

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
  verifyWidgetOtp: async (accessToken) => {
    const result = await data(http.post("/api/v1/auth/verify-widget-otp", { accessToken }));
    return { ...result, user: normalizeProfile(result.user || result.profile) };
  },
  session: async () => {
    const result = await data(http.get("/api/v1/profile/bootstrap"));
    const profile = result.profile || result.user || result;
    const store = result.stores?.[0];
    return { ...result, user: normalizeProfile({
      ...profile,
      store_id: profile.store_id || store?.id,
      store: profile.store || store,
    }) };
  },
  stores: async (params) => {
    const result = await data(http.get("/api/v1/public/stores", { params: { ...params, lon: params?.lon ?? params?.lng } }));
    const stores = result?.data?.map((store) => ({ ...store, name: store.name || store.business_name })) || result?.stores;
    return stores ? { ...result, stores, data: stores } : result;
  },
  store: async (id) => {
    const result = await data(http.get("/api/v1/stores/mine"));
    const stores = Array.isArray(result) ? result : result.stores || result.data || [];
    const store = stores.find((item) => String(item.id) === String(id)) || null;
    return { store: store && { ...store, name: store.name || store.business_name } };
  },
  products: async (params) => {
    if (!params?.storeId) return data(http.get("/api/v1/public/products", { params }));
    try {
      return await data(http.get("/api/v1/products", { params }));
    } catch (error) {
      if (![401, 403].includes(error?.response?.status)) throw error;
      return data(http.get("/api/v1/public/products", { params }));
    }
  },
  getCart: () => data(http.get("/api/v1/cart")),
  saveCart: (body) => data(http.put("/api/v1/cart", body)),
  createRazorpayOrder: async (body) => {
    const key = checkoutKeyFor(body.groups);
    const order = await data(http.post("/api/v1/payments/razorpay/create-order", body, withIdempotency(key)));
    return { ...order, id: order.id || order.orderId, key: order.key || order.keyId, checkoutSessionId: order.checkoutSessionId };
  },
  verifyRazorpay: async (body) => {
    const result = await data(http.post("/api/v1/payments/razorpay/verify", body));
    if (body.groups) localCheckoutKeys.delete(JSON.stringify(body.groups));
    return result.order ? result : { ...result, order: result.orders?.[0] || null };
  },
  createOrder: async (body) => {
    if (!body.groups) return data(http.post("/api/v1/orders", body));
    const result = await data(http.post("/api/v1/orders/checkout", body, withIdempotency(checkoutKeyFor(body.groups))));
    localCheckoutKeys.delete(JSON.stringify(body.groups));
    return result;
  },
  orders: () => data(http.get("/api/v1/orders")),
  order: (id) => data(http.get(`/api/v1/orders/${id}`)),
  rateOrder: (id, body) => data(http.post("/api/v1/engagement/reviews", { ...body, orderId: id })),
  wallet: () => data(http.get("/api/v1/wallet")),
  topupWallet: async (body) => {
    const order = await data(http.post("/api/v1/payments/razorpay/create-order", body));
    return { ...order, id: order.id || order.orderId, key: order.key || order.keyId };
  },
  createDispute: (body) => data(http.post("/api/v1/disputes", {
    orderId: body.orderId || body.order_id,
    disputeType: body.disputeType || body.reason || "order_issue",
    description: [body.description, body.refund_requested ? "Refund requested." : ""].filter(Boolean).join("\n"),
  })),
  updateStore: (id, body) => data(http.patch(`/api/v1/stores/${id}`, {
    ...body,
    isOpen: body.isOpen ?? body.is_open,
    deliveryEnabled: body.deliveryEnabled ?? body.delivery_enabled,
    pickupEnabled: body.pickupEnabled ?? body.pickup_enabled,
  })),
  storeOrders: (storeId) => data(http.get("/api/v1/orders", { params: { storeId } })),
  updateOrderStatus: (id, status) => data(http.patch(`/api/v1/orders/${id}/status`, { status })),
  uploadProof: (id, file) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("proofType", "handover_photo");
    return data(http.post(`/api/v1/orders/${id}/proofs`, fd));
  },
  createProduct: (body) => data(http.post("/api/v1/products", body)),
  updateProduct: (id, body) => data(http.patch(`/api/v1/products/${id}`, body)),
  settlements: (storeId) => data(http.get(`/api/v1/stores/${storeId}/payout-setup`)),
  storeDisputes: (storeId) => data(http.get("/api/v1/disputes", { params: { storeId } })),
  adminOverview: () => data(http.get("/api/admin/overview")),
  adminStores: () => data(http.get("/api/admin/stores")),
  adminUpdateStore: (id, body) => data(http.patch(`/api/admin/stores/${id}`, body)),
  adminDisputes: () => data(http.get("/api/admin/disputes")),
  resolveDispute: (id, body) => data(http.post(`/api/admin/disputes/${id}/resolve`, body)),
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
