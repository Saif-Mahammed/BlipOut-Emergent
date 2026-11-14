# Blipout — PRD
## Problem
Premium responsive hyperlocal e-commerce prototype (INR, India) with Blip AI shopping assistant, light/dark themes, simulated checkout/delivery. Keep simple & low cost.

## Architecture
- Backend FastAPI: `/api/catalog` (static catalog in catalog.py), `/api/chat` SSE streaming via emergentintegrations Gemini 3 Flash (EMERGENT_LLM_KEY); demo mode keyword replies if key missing. No DB needed.
- Frontend React + Tailwind + framer-motion + shadcn; ShopContext holds cart (in memory, clears on refresh by user choice), location, filters.

## Implemented (Jun 2026)
- Header (location selector, search, theme toggle, cart badge), hero, categories, trending rail, featured grid, catalog with search/category/sort
- Cart drawer with bill & free-delivery progress; simulated checkout + animated tracker (clearly labeled)
- Blip AI floating chat: streaming, prompt chips, product chips with Add, live/demo indicator
- Tested: 100% backend & frontend (iteration_1)
- Jun 2026: Warm orange/golden theme, Bricolage Grotesque + Instrument Sans fonts, cursor glow, parallax everywhere, promo banner, refined cards, multi-page (/, /shop, /deals) — tested iteration_2 100%

## Backlog
- P1: product detail quick view, saved addresses
- P2: wishlist, chat history persistence

- Jun 2026: Instrument Serif italic accents, Hinglish copy + Hinglish-flavoured Blip AI, custom round cursor (dot + trailing ring), 'How it works' parallax section, new footer with parallax CTA, link columns, wordmark
- Jun 2026: Dark mode default (storageKey blipout-theme), scroll progress bar, Blip AI playful nickname openers (e.g. hungry -> 'Samajh mein aa gaya, Cookie Monster!'), 'I'm hungry!' prompt chip
