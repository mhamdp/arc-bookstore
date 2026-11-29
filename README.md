# ARC Online Bookstore

A full online bookstore web app: React + Vite + three.js (3D), with a real free Supabase (Postgres + Auth) backend. Built from the ARC SRS, AUTH, CAT and Data Model documents.

**Demo only.** Payments are simulated, no emails are sent, there are no AI features.

## Run locally
```
npm install
npm run dev
```

## Demo accounts
Customers sign in at `#/login`. Staff sign in at `#/admin/login`.

| Email | Password |
|---|---|
| super@arcbooks.demo | `Is0stC3TMfCo` |
| inventory@arcbooks.demo | `ImdAoD3pmwS2` |
| orders@arcbooks.demo | `WbTe8A75tnzM` |
| customer@arcbooks.demo | `uykIPD8PKrhS` |

Other demo customers: `reader2@arcbooks.demo` to `reader7@arcbooks.demo`, password `Reader2026x<number>` (for example `Reader2026x2`).

These are throwaway demo credentials. Change the admin passwords before any real use.

## What is inside
- Customer: catalog with search, category filter, price range and sorting; book pages with an interactive 3D book; cart (guest cart merges on login); wishlist; checkout with cash on delivery or a simulated online payment; orders with tracking and cancel rules; reviews after delivery; notifications; password reset with an on-screen demo token.
- Admin (SuperAdmin, InventoryAdmin, OrderAdmin): dashboard, orders (confirm, ship, deliver, cancel), books (add, edit, archive, restore, never delete), categories, inventory, customers, admins, review moderation.
- Security: row-level security on every table; all writes go through server functions that check the role; shoppers never see stock numbers.

## Backend
`sql/` holds the schema, functions, catalog seed and demo data (run in order 01 to 04 in the Supabase SQL editor). `src/lib.js` holds the project URL and the public anon key (safe to publish).
