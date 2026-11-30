# Shelfy Online Bookstore

A full online bookstore web app: React + Vite + three.js (3D), with a real free Supabase (Postgres + Auth) backend. Built from the project SRS, AUTH, CAT and Data Model documents.

**Demo only.** Payments are simulated, no emails are sent, there are no AI features.

## Features
- 3,300 real books in 28 categories (data and covers from Open Library), server-side search, filters, sorting and paging.
- 3D book viewer and 3D home hero, dark mode, phone tab bar, live search suggestions, recently viewed, more by author, share link, in-stock filter, sticky add-to-cart bar.
- Full customer flow (cart, cash on delivery checkout, orders, reviews, wishlist, notifications) and an admin panel with three roles.

## Rename the store
Edit `src/brand.js` (name, tagline) and the logo in `src/components.jsx`, then rebuild.

## Run locally
```
npm install
npm run dev
```

## Demo accounts
Customers sign in at `#/login`. Staff sign in at `#/admin/login`.

| Email | Password |
|---|---|
| super@shelfy.demo | `Is0stC3TMfCo` |
| inventory@shelfy.demo | `ImdAoD3pmwS2` |
| orders@shelfy.demo | `WbTe8A75tnzM` |
| customer@shelfy.demo | `uykIPD8PKrhS` |

Other demo customers: `reader2@shelfy.demo` to `reader7@shelfy.demo`, password `Reader2026x<number>` (for example `Reader2026x2`).

These are throwaway demo credentials. Change the admin passwords before any real use.

## What is inside
- Customer: catalog with search, category filter, price range and sorting; book pages with an interactive 3D book; cart (guest cart merges on login); wishlist; checkout with cash on delivery or a simulated online payment; orders with tracking and cancel rules; reviews after delivery; notifications; password reset with an on-screen demo token.
- Admin (SuperAdmin, InventoryAdmin, OrderAdmin): dashboard, orders (confirm, ship, deliver, cancel), books (add, edit, archive, restore, never delete), categories, inventory, customers, admins, review moderation.
- Security: row-level security on every table; all writes go through server functions that check the role; shoppers never see stock numbers.

## Backend
`sql/` holds the schema, functions, catalog seed and demo data (run in order 01 to 04 in the Supabase SQL editor). `src/lib.js` holds the project URL and the public anon key (safe to publish).
