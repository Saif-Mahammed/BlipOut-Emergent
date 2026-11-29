const num = (v) => (v === undefined || v === null || v === "" ? null : Number(v));

export const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export const toStore = (s = {}) => ({
  id: String(s.id ?? s._id ?? ""),
  name: s.name ?? s.title ?? "Store",
  image: s.image ?? s.image_url ?? s.logo ?? s.logo_url ?? null,
  category: s.category ?? s.type ?? null,
  eta: num(s.eta ?? s.eta_minutes ?? s.delivery_eta),
  rating: num(s.rating ?? s.avg_rating),
  distance: num(s.distance_km ?? s.distance),
  isOpen: s.is_open ?? s.open ?? s.isOpen ?? true,
  deliveryEnabled: s.delivery_enabled ?? s.deliveryEnabled ?? true,
  address: s.address?.line1 ?? s.address ?? null,
});

export const toProduct = (p = {}) => ({
  id: String(p.id ?? p._id ?? ""),
  name: p.name ?? p.title ?? "Product",
  price: num(p.price ?? p.selling_price ?? p.sale_price) ?? 0,
  mrp: num(p.mrp ?? p.compare_at_price),
  image: p.image ?? p.image_url ?? p.images?.[0] ?? null,
  unit: p.unit ?? p.size ?? p.quantity_label ?? null,
  category: p.category?.name ?? p.category ?? null,
  storeId: String(p.store_id ?? p.storeId ?? p.store?.id ?? p.store?._id ?? ""),
  storeName: p.store_name ?? p.store?.name ?? null,
  inStock: (p.in_stock ?? p.available ?? (p.stock === undefined ? true : p.stock > 0)) !== false,
});

export const toOrder = (o = {}) => {
  const loc = o.delivery_location ?? o.location ?? o.address ?? {};
  return {
    id: String(o.id ?? o._id ?? ""),
    code: o.order_number ?? o.code ?? String(o.id ?? o._id ?? "").slice(-6).toUpperCase(),
    status: (o.status ?? "confirmed").toLowerCase(),
    fulfillment: o.fulfillment_type ?? "delivery",
    total: num(o.total ?? o.amount ?? o.grand_total) ?? 0,
    createdAt: o.created_at ?? o.createdAt ?? null,
    storeName: o.store?.name ?? o.store_name ?? null,
    items: (o.items ?? []).map((i) => ({
      name: i.name ?? i.product?.name ?? "Item",
      qty: i.quantity ?? i.qty ?? 1,
      price: num(i.price ?? i.product?.price) ?? 0,
    })),
    lat: num(loc.lat ?? loc.latitude),
    lng: num(loc.lng ?? loc.longitude),
    addressLabel: loc.label ?? loc.formatted ?? (typeof o.address === "string" ? o.address : null),
    proofUrl: o.proof_url ?? o.proof?.url ?? o.delivery_proof_url ?? null,
    rating: num(o.rating?.value ?? o.rating),
  };
};

export const pickToken = (d = {}) => d.token ?? d.accessToken ?? d.access_token ?? d.jwt ?? d.session?.token ?? null;
export const pickUser = (d = {}) => d.user ?? d.profile ?? (d.role ? d : null);
export const pickBalance = (d = {}) => num(d.balance ?? d.wallet?.balance ?? d.amount) ?? 0;
