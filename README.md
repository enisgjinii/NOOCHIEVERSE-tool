# Noochieverse Sneakerfarm

Browser-first 2D/isometric Sneakerfarm prototype for the Noochieverse creative direction.

## Setup

```bash
pnpm install
pnpm dev
```

## Concept

The app presents a fixed-angle, god-mode sneaker farm where real sneaker purchases become seeds, production becomes a shared growth cycle, and customers become persistent citizens in the world.

## Current Implementation

- Next.js App Router entry at `app/page.tsx`
- Interactive React/CSS isometric world with pan, wheel zoom, object selection, and edit-map mode
- Batch #4 counters, phase timeline, social presence, nearby chat, contextual command bar, and right-side detail panels
- Mock Shopify bridge using `https://nooch.earth/products/the-269`
- Local state persistence for entering, joining, planting, watering, impact perks, and edited map layout

## Mocked For Now

- Checkout completion is simulated in local UI state
- Product photography is represented by a styled placeholder
- Social presence and chat are local mock data
- Impact purchases are mocked and persisted to localStorage

## Future Integration Points

- Replace the Shopify URL handoff with a dedicated Storefront/Admin bridge
- Replace local social state with WebSocket, Supabase, Firebase, or another realtime backend
- Replace material/product placeholders with CMS-managed media and production updates

---

## Author & maintainer

**Enis Gjini** — Full-Stack Engineer & founder of [ANEN Builds](https://anenbuilds.com)  
Kosovo · Available worldwide

I build software for products that don't fit into templates — real-time 3D configurators, custom commerce platforms, business software and AI-powered tools — from the first interface to the infrastructure behind it.

**Noochieverse Sneakerfarm** is part of my project portfolio. It is built with Next.js, React, Three.js, Tailwind, TypeScript. See [AUTHOR.md](AUTHOR.md) for my full profile.

[GitHub](https://github.com/enisgjinii) · [Portfolio](https://enis-gjini.framer.website/) · [ANEN Builds](https://anenbuilds.com) · [LinkedIn](https://linkedin.com/in/enisgjinii) · [hello@enis.dev](mailto:hello@enis.dev)
