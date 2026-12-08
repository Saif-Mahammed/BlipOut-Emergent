# BlipOut — Backend spec for the frontend (hand this to your backend builder)

Base URL: `REACT_APP_API_BASE_URL` (default https://api.blipout.tech). Auth: `Authorization: Bearer <token>`.
Responses may be raw or wrapped in `{ data: ... }`. Errors: `{ message }` + HTTP status.
Full older contract: `API_CONTRACT.md`. This file covers the AI, cancellation, refund, notification and scan parts.

## 0. Platform rule — no delivery management
- BlipOut does NOT track delivery. If a store has `delivery_enabled`, the store delivers by itself.
- Order statuses: `confirmed` → `preparing` → (`ready_for_pickup` | `out_for_delivery`) → `completed` | `cancelled`.
- The store marks `completed` (`PATCH /api/orders/:id/status {status:"completed"}`). No proof photos, no "delivered" disputes.

## 1. Auto-cancel + auto-refund (background worker, every 1 min)
- On order create set `auto_cancel_at = created_at + 10 min` (configurable) and return it on the order.
- Worker: orders still `confirmed` after `auto_cancel_at` → set `status:"cancelled"`, `cancelled_by:"ai"`,
  `cancel_reason:"Store didn't accept in 10 minutes"`, start the Razorpay refund, set `refund`, send notifications to both sides.
- Also auto-cancel when the store closes (`is_open:false`) while it has unaccepted orders.

## 2. Cancel endpoint
`POST /api/orders/:id/cancel { reason, by: "customer" | "store" }`
- Customer: allowed only while `confirmed` (not yet accepted). Store: allowed while `confirmed` (Decline).
- Always full refund to the original method (Razorpay refund API) or the wallet.
- Returns: `{ status:"cancelled", refund:{ status:"processing"|"processed", amount, note, decided_by:"ai" } }`

## 3. AI refund requests
`POST /api/ai/refund-request { order_id, reason, description, refund_requested }`
- The LLM gets the order (items, totals, status, timestamps, store's past refund rate, customer's refund history) plus the complaint.
- Returns `{ decision: "approved"|"rejected"|"escalated", amount, message }`.
- Rules for the LLM prompt: approve automatically if amount ≤ ₹300 AND the customer has < 3 refunds in 30 days AND the reason is a missing/wrong/damaged item;
  partial refund = value of the affected items only; escalate to admin when unsure or the amount is high; never refund "delivery" complaints (the store owns delivery) — escalate those to the store.
- On approval: run the Razorpay refund and attach to the order as `refund:{status,amount,note,decided_by:"ai"}`.
- Escalated cases go to the existing admin disputes queue (`/api/admin/disputes`).

## 4. Order fields the UI reads
`auto_cancel_at, cancel_reason, cancelled_by ("ai"|"store"|"customer"), refund:{status,amount,note,decided_by}`

## 5. Notifications
`GET /api/notifications` → `{ notifications:[{ id, title, body, kind, link, read, created_at }] }`; `POST /api/notifications/read` (mark all read).
- `kind` is one of: `order | cancel | refund | special | community | review | ai`
- Create notifications for: new order (store), accepted/ready/completed (customer), auto-cancel (both), refund decisions (customer),
  new review (store), favourite store posts specials (customers who saved it), reply/like on a community post.
- The UI checks every 20 s. Optional later: web push via VAPID.

## 6. AI chatbot
`POST /api/ai/chat { session_id, message, context:{ page, role, lat, lng, region } }`
→ `{ reply, actions?: [{ label, link }] }`
- Keep history per `session_id` in the DB (multi-turn). Use any LLM (e.g. Gemini Flash / GPT) with tools that call your own DB:
  `search_stores(lat,lng,q)`, `search_products(q)`, `get_my_orders()`, `cancel_order(id)` (same rules as §2), `refund_status(id)`,
  and for store owners `set_store_open(bool)`, `post_specials(list)`.
- Reply tone: friendly, short, a little local slang based on `region` (te/ta/kn/ml/mr/bn/hi). `actions[].link` must be an app route like `/orders` or `/shop`.

## 7. Single-scan product registration
`POST /api/ai/scan-product` multipart: `photo` (image), `store_id`
- Send the image to a vision LLM. It returns JSON
  `{ name, brand, category, unit, barcode, mrp, price, description, confidence (0-1) }`.
- Read the barcode (EAN) from the image if visible. Save the photo to object storage and return `image_url`.
- Response: `{ product: { ...fields, image_url } }`. The UI shows the fields as an editable form, then calls
  `POST /api/products { ...fields, store_id, price, mrp, stock, in_stock, image_url, source:"ai_scan" }`.

## 8. Already-wired endpoints (from the earlier rounds)
Cover upload `POST /api/stores/:id/cover`, specials + route (`PATCH /api/stores/:id`), favourites, community, reviews — see `API_CONTRACT.md` "Added".

## 9. Bulk shelf scan
`POST /api/ai/scan-shelf` multipart: `photo`, `store_id` (allow up to 12 MB, may take up to 90 s)
- Vision LLM lists EVERY distinct product visible on the shelf; also count the visible units as `stock`.
- Response: `{ products: [{ name, brand, category, unit, barcode, mrp, price, stock, description, confidence, image_url? }] }`
- Skip products the store already has (match by barcode or name+unit), or flag them as duplicates.
- The UI then calls `POST /api/products` once per selected row with `source:"ai_shelf_scan"` (a `POST /api/products/bulk` is optional later).
