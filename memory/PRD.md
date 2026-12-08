# BlipOut — PRD
## Current scope (Nov 2026 redesign)
Frontend-only, slate/grey, mobile-first hyperlocal commerce client for the user's own API (`REACT_APP_API_BASE_URL`, default https://api.blipout.tech — currently not reachable). No fake data. Old Blipout demo (orange theme, demo catalog, Blip AI chat) removed from the UI; the old FastAPI backend in /app/backend is unused by the new UI.

## Implemented
- `src/lib/api.js` centralised client (Bearer JWT), `normalize.js` field mapping, loading skeletons, error/empty states, toasts
- /login: MSG91 OTP widget → POST verify-widget-otp → role redirect; role-switcher pill (preview only)
- / : location picker (Google Places when REACT_APP_GOOGLE_MAPS_KEY set, else current location), 10 km radius preview, stores row, category pills, product grid with steppers
- Store-grouped cart drawer: delivery/pickup, Pay with Razorpay (create-order → checkout → verify → order), Pay with Wallet, ₹100/200/500 top-up
- /orders: list + live 5-step tracker (15s polling), static map, proof photo viewer, rating modal, report-issue/refund drawer
- /account, /store, /driver, /admin placeholders; mobile bottom tabs
- Tested iteration_4: 100% (graceful states only; real data/payments untestable until server is live)

- Nov 2026: Store Owner dashboard (/store: open & delivery switches, KPIs, order queue with proof upload & Maps link, catalog manager, settlements & returns) and Admin console (/admin: KPIs, live order monitor + drawer, store approvals, disputes with refund/wallet credit). Driver role removed. Per-store checkout rule (delivery toggle or locked pickup, ₹0 fee). Tested iteration_5 with mocked API.

- Nov 2026: Public role switcher removed; nav and routes gated by session user.role (/store: store_owner|admin, /admin: admin only, else redirect /); discovery-first hero; store cards with km away, open badge, fulfillment badge, Get Directions + Browse Store; offline 'Connecting to BlipOut stores...' state. Tested iteration_6 100%.

- Nov 2026: Visual/UX polish — card shadows, Open Now live dot, amber pickup-only badge, gradient store covers + monogram, quick/category filter strip, bottom-sheet location picker (GPS + OSM/Google search), 3-slide onboarding, custom MSG91 OTP sheet (+91, OTP boxes, resend timer, profile step stored locally), sticky cart bar, 4-step order timeline + Navigate to Store. Tested iteration_7.

- Nov 2026: Landing page at / (shop moved to /shop), warm cream/ink/marigold palette + Fraunces/Figtree, Sign in/Sign up tabs, 3-way signup (Customer/Shop/Thela) creating store via POST /api/stores {vendor_type}, Shop vs Thela · Live Spot badges, Shops/Thelas filters, thela GPS pin on /store. Tested iteration_8.

- Nov 2026: Outfit headings (softer), landing parallax + floating pins + Tenglish marquee, translate switch (Google Translate widget: en/te/hi/ta/kn/ur), /shop List/Map view (Google Maps if key, radar fallback), customer name saved via PATCH /api/profile (new endpoint, falls back locally).

## Backlog
- P0: user's server live + CORS; Google Maps browser key; MSG91 widget default country India
- P1: store owner, driver, admin dashboards
- P2: bring Blip AI back on real products
See API_CONTRACT.md.

## Nov 2026 update
- Store cover photo upload (Store Console → Storefront tab), shown on cards + map card
- Thela/shop "Today's specials" daily menu (resets daily via specials_updated_at), shown on cards + map card
- Favourite stores (heart; synced to /api/favorites, cached locally; Favourites filter, favs sorted first)
- Community page /community (tips/asks/deals, likes, 15s live polling); bottom tab + nav link
- Stores list auto-refreshes every 30s (live thela spots/specials)
- Region-aware slang (te/ta/kn/ml/mr/bn/hi by nearest city) on landing, home, community
- Translate: 9 languages, Google Translate widget, React DOM patch to avoid crashes, region-suggested language
- Backlog: server must implement endpoints in API_CONTRACT.md "Added" section
- Notifications bell (server poll 20s + local favourite-specials alerts, phone push via browser Notification API)
- Thela route trail (route_point on each pin, animated dashed trail on map, "N stops today")
- Store ratings & reviews dialog from card rating chip
- No platform delivery tracking: store self-delivers; statuses end at "completed"; proof photos removed
- AI: Blip AI chatbot (session-based, /api/ai/chat), AI auto-cancel countdown + customer cancel + store Decline with auto-refund, AI refund requests with instant decision UI
- Single-scan product registration (camera → /api/ai/scan-product → editable form → add to inventory)
- Backend how-to for all of it: /app/memory/BACKEND_SPEC.md
- Bulk shelf scan (/api/ai/scan-shelf → editable multi-row list → add selected)
