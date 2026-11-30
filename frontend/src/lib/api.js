import axios from "axios";

export const API_BASE = (process.env.REACT_APP_BACKEND_URL || process.env.REACT_APP_API_BASE_URL || "https://api.blipout.com").replace(/\/$/, "");
export const TOKEN_KEY = "blipout_token";

const http = axios.create({ baseURL: `${API_BASE}/api/v1`, timeout: 15000 });
http.interceptors.request.use((cfg) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

const data = (request) => request.then((response) => response.data?.data ?? response.data);
const fileBody = (file, field = "image") => {
  const body = new FormData();
  body.append(field, file);
  return body;
};
const list = (value, key) => Array.isArray(value) ? value : Array.isArray(value?.[key]) ? value[key] : Array.isArray(value?.data) ? value.data : [];
const isUuid = (value) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value || ""));
const productInput = (body = {}) => ({
  ...body,
  storeId: body.storeId || body.store_id,
  stockQty: Number(body.stockQty ?? body.stock_qty ?? body.stock ?? 0),
  imageUrl: body.imageUrl || body.image_url,
  comparePrice: body.comparePrice ?? body.mrp,
  isActive: body.isActive ?? body.is_active,
});
const storeInput = (body = {}) => {
  const { is_open: isOpen, delivery_enabled: deliveryEnabled, pickup_enabled: pickupEnabled, lat, lng, location_updated_at: locationUpdatedAt, specials_updated_at: specialsUpdatedAt, ...rest } = body;
  return {
    ...rest,
    ...(isOpen !== undefined && { visibilityActive: isOpen }),
    ...(deliveryEnabled !== undefined && { selfDeliveryEnabled: deliveryEnabled }),
    ...(pickupEnabled !== undefined && { pickupEnabled }),
    ...(lat !== undefined && { latitude: Number(lat) }),
    ...(lng !== undefined && { longitude: Number(lng) }),
    ...(locationUpdatedAt !== undefined && { locationUpdatedAt }),
    ...(specialsUpdatedAt !== undefined && { specialsUpdatedAt }),
    ...(Array.isArray(body.specials) && { specials: body.specials.map((item) => ({ ...item, price: item.price == null ? undefined : Number(item.price) })) }),
  };
};

export const errorMessage = (error) => {
  if (!error?.response) return "Can't reach BlipOut servers right now. Please try again shortly.";
  const payload = error.response.data || {};
  return payload.error?.message || payload.message || payload.error || (typeof payload.detail === "string" ? payload.detail : null) || `Request failed (${error.response.status})`;
};

export const asList = (value, ...keys) => {
  if (Array.isArray(value)) return value;
  for (const key of [...keys, "items", "results", "data"]) if (Array.isArray(value?.[key])) return value[key];
  return [];
};

const publicStores = (params = {}) => data(http.get("/public/stores", { params: {
  lat: params.lat,
  lon: params.lng ?? params.lon,
  search: params.search ?? params.q,
  limit: params.limit,
} }));
const publicProducts = (params = {}) => data(http.get(params.storeId ? "/products" : "/public/products", { params: {
  storeId: params.storeId,
  search: params.search ?? params.q,
  lat: params.lat,
  lon: params.lng ?? params.lon,
} }));
const ownStores = () => data(http.get("/stores/mine"));

export const api = {
  verifyWidgetOtp: (accessToken) => data(http.post("/auth/verify-widget-otp", { accessToken })),
  acceptTnc: (body, token) => data(http.post("/auth/tnc/accept", body, token
    ? { headers: { Authorization: `Bearer ${token}` } }
    : undefined)),
  session: () => data(http.get("/profile/bootstrap")),
  stores: publicStores,
  store: async (id) => {
    const owned = await ownStores();
    const store = list(owned, "stores").find((item) => String(item.id) === String(id));
    if (!store) throw new Error("Store not found");
    return { store };
  },
  products: publicProducts,
  getCart: () => data(http.get("/cart")),
  saveCart: (body) => data(http.put("/cart", { items: (body.items || []).map((item) => ({
    productId: item.productId || item.product_id,
    storeId: item.storeId || item.store_id,
    quantity: item.quantity,
    unitPrice: item.unitPrice ?? item.price,
  })) })),
  previewOrder: (body) => data(http.post("/orders/preview", body)),
  createRazorpayOrder: (body) => data(http.post("/payments/razorpay/create-order", body)),
  verifyRazorpay: (body) => data(http.post("/payments/razorpay/verify", {
    razorpay_order_id: body.razorpay_order_id,
    razorpay_payment_id: body.razorpay_payment_id,
    razorpay_signature: body.razorpay_signature,
  })),
  verifyStorePayment: (body) => data(http.post("/payments/razorpay/verify-store-order", {
    razorpay_order_id: body.razorpay_order_id,
    razorpay_payment_id: body.razorpay_payment_id,
    razorpay_signature: body.razorpay_signature,
    storeId: body.storeId,
  })),
  createOrder: (body) => data(http.post("/orders", body)),
  orders: () => data(http.get("/orders")),
  order: (id) => data(http.get(`/orders/${id}`)),
  rateOrder: (id, body) => data(http.post("/engagement/reviews", { orderId: id, rating: body.rating, comment: body.comment })),
  wallet: () => data(http.get("/wallet")),
  topupWallet: (body) => data(http.post("/payments/razorpay/create-order", { amount: body.amount })),
  createDispute: (body) => data(http.post("/disputes", body)),
  updateProfile: (body) => data(http.patch("/profile/me", { fullName: body.fullName ?? body.name })),
  createStore: (body) => data(http.post("/stores", body)),
  updateStore: (id, body) => data(http.patch(`/stores/${id}`, storeInput(body))),
  storeOrders: (storeId) => data(http.get("/orders", { params: { storeId } })),
  updateOrderStatus: (id, status) => data(http.patch(`/orders/${id}/status`, { status })),
  uploadProof: (id, file) => data(http.post(`/orders/${id}/proofs`, fileBody(file, "file"))),
  createProduct: (body) => data(http.post("/products", productInput(body))),
  updateProduct: (id, body) => data(http.patch(`/products/${id}`, productInput(body))),
  settlements: () => data(http.get("/vendor/earnings")),
  storeDisputes: () => data(http.get("/disputes")),
  adminOverview: () => data(http.get("/admin/stats")),
  adminStores: () => data(http.get("/admin/stores")),
  adminUpdateStore: (id, body) => data(http.patch(`/admin/stores/${id}/onboarding`, { onboardingStatus: body.status === "suspended" ? "rejected" : body.status })),
  adminDisputes: () => data(http.get("/disputes")),
  resolveDispute: (id, body) => data(http.post(`/disputes/${id}/resolve`, {
    status: body.resolution === "rejected" ? "rejected" : "resolved_for_user",
    refundAmount: body.resolution === "rejected" ? 0 : Number(body.amount || 0),
    resolutionSummary: body.resolution === "rejected" ? "Refund request reviewed and declined." : "Customer refund approved to BlipOut wallet.",
  })),
  uploadStoreCover: (id, file) => data(http.post(`/stores/${id}/banner`, fileBody(file))),
  favorites: () => data(http.get("/engagement/favorites")),
  addFavorite: (storeId) => data(http.post("/engagement/favorites", { storeId })),
  removeFavorite: async (storeId) => {
    const favorites = await data(http.get("/engagement/favorites"));
    const favorite = list(favorites, "favorites").find((item) => String(item.store_id || item.storeId) === String(storeId));
    if (!favorite?.id) return null;
    return data(http.delete(`/engagement/favorites/${favorite.id}`));
  },
  community: (params) => data(http.get("/public/community/posts", { params })),
  createPost: (body) => data(http.post("/public/community/posts", body)),
  likePost: (id) => data(http.post(`/public/community/posts/${id}/like`)),
  notifications: () => data(http.get("/notifications")),
  readNotifications: () => data(http.patch("/notifications/read-all")),
  storeReviews: (id) => data(http.get("/engagement/reviews", { params: { storeId: id } })),
  addReview: (id, body) => data(http.post("/engagement/reviews", { storeId: id, ...body })),
  cancelOrder: (id) => data(http.post(`/ai/orders/${id}/cancel`, { confirm: true })),
  aiRefund: (body) => data(http.post("/disputes", { orderId: body.orderId || body.order_id, disputeType: body.reason || "Order issue", description: body.description || "" })),
  aiChat: (body) => data(http.post("/ai/chat", { message: body.message, language: body.language || "en", context: { page: body.context?.page || "" } }, { timeout: 45000 })),
  aiScanProduct: async (file, storeId) => {
    if (!storeId || !isUuid(storeId)) throw new Error("Select your store before scanning a product.");
    const imageBase64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
      reader.onerror = () => reject(new Error("Could not read the selected photo."));
      reader.readAsDataURL(file);
    });
    return data(http.post("/vendor/ai-scan/product/register", { image_base64: imageBase64, mime_type: file.type, storeId }, { timeout: 60000 }));
  },
};

const scripts = {};
export const loadScript = (src) =>
  (scripts[src] ||= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = resolve;
    script.onerror = () => { delete scripts[src]; reject(new Error(`Failed to load ${src}`)); };
    document.body.appendChild(script);
  }));
