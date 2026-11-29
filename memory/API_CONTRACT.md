# BlipOut frontend ↔ api.blipout.tech contract (what the UI sends/reads)
All calls: `Authorization: Bearer <token>`. Responses may be wrapped in `{data: ...}`. Lists may be arrays or `{items|results|data|stores|products|orders: [...]}`.

- POST /api/auth/verify-widget-otp `{accessToken}` → `{token, user:{role, name?, phone?}}` (role: customer|store_owner|driver|admin)
- GET /api/session → `{user}` (401 signs the user out)
- GET /api/stores?lat&lng → stores `{id, name, image?, eta_minutes?, rating?, distance_km?, is_open, delivery_enabled}`
- GET /api/products?storeId&q → products `{id, name, price, mrp?, image?, unit?, category?, store_id, in_stock?}`
- POST /api/cart `{items:[{product_id, store_id, quantity}]}`
- POST /api/razorpay/create-order `{items, fulfillment_type, address:{label,lat,lng}, amount}` → `{id|order_id, amount(paise), currency, key|key_id}`
- POST /api/razorpay/verify `{razorpay_order_id, razorpay_payment_id, razorpay_signature, ...order payload | purpose:"wallet_topup", amount}` → may return `{order}`; if not, UI calls POST /api/orders
- POST /api/orders `{items, fulfillment_type, address, amount, payment_method:"razorpay"|"wallet", razorpay_*?}`
- GET /api/orders, GET /api/orders/:id → `{id, order_number?, status, fulfillment_type, total, created_at, store:{name}, items:[{name, quantity, price}], delivery_location:{lat,lng,label}, proof_url?, rating?}`
- POST /api/orders/:id/rating `{rating, comment}` (NOT in the user's list — needs adding on the server)
- GET /api/wallet → `{balance}`; POST /api/wallet/topup `{amount}` → Razorpay order (or updated balance)
- POST /api/disputes `{order_id, reason, description, refund_requested}`
- CORS must allow the frontend origin.
