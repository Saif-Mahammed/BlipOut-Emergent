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

## Added for Store & Admin (Nov 2026)
- Checkout payload now also has `groups:[{store_id, fulfillment_type, delivery_fee:0, items:[{product_id, quantity}]}]`; top-level `fulfillment_type` is the shared value or "mixed"; stores need `delivery_enabled`, `pickup_enabled`
- Store owner's session user must include `store_id`
- PATCH /api/stores/:id `{is_open}` / `{delivery_enabled, pickup_enabled:true}`
- GET /api/orders?storeId= ; PATCH /api/orders/:id/status `{status}` ; POST /api/orders/:id/proof multipart field `photo`
- PATCH /api/products/:id `{in_stock}` or `{price, mrp}` ; POST /api/products `{name, price, mrp, unit, category, image_url, in_stock, store_id}`
- GET /api/stores/:id/settlements (NOT in your list) → `[{id, amount, status, period, order_count}]`
- GET /api/disputes?storeId= (NOT in your list)
- GET /api/admin/overview → `{active_orders, gmv_today, open_disputes, watchdog_status}`
- GET /api/admin/stores ; PATCH /api/admin/stores/:id `{status:"approved"|"suspended"}`
- GET /api/admin/disputes (NOT in your list) ; POST /api/admin/disputes/:id/resolve `{resolution:"razorpay_refund"|"wallet_credit", amount}`

- PATCH /api/profile `{name, role:"customer"}` (NEW — needed to save customer names)
- POST /api/stores `{name, vendor_type:"shop"|"thela", owner_name, pickup_enabled, delivery_enabled, lat?, lng?, location_updated_at?}`; stores should return `vendor_type`, `lat`, `lng`

## Added (Nov 2026) — needed on server for new features
- POST /api/stores/:id/cover (multipart field `photo`) → { cover_url }
- PATCH /api/stores/:id { specials: [{name, price}], specials_updated_at } ; GET store returns `specials`, `specials_updated_at`, `cover_url`
- GET /api/favorites → [store_id] | [{store_id}] ; POST /api/favorites { store_id } ; DELETE /api/favorites/:storeId
- GET /api/community?lat&lng → { posts:[{id,text,kind(tip|ask|deal),author_name,area,likes,liked,created_at}] } ; POST /api/community { text, kind, area, lat, lng } ; POST /api/community/:id/like (toggle)
- GET /api/notifications → { notifications:[{id,title,body,kind(order|special|community|review),link,read,created_at}] } ; POST /api/notifications/read
- GET /api/stores/:id/reviews → { reviews:[{id,rating,comment,author_name,created_at}] } ; POST /api/stores/:id/reviews { rating, comment } ; store returns rating, review_count
- PATCH /api/stores/:id accepts route_point {lat,lng,at} (server appends to today's route); store returns route_today:[{lat,lng,at}]
