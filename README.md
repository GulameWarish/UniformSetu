# UniformSetu – School Uniform E-commerce Website + Inventory CRM

**Tagline:** *Every School. Every Uniform. One Place.*

A production-oriented single-application React + Vite + TypeScript + Tailwind CSS + Supabase platform featuring a public institutional school uniform storefront and a private, realtime-synced Central Warehouse Inventory & School CRM.

---

## 1. Tech Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, React Router v7
- **Forms & Validation:** React Hook Form + Zod
- **Charts & Icons:** Recharts + Lucide React
- **Backend / Database:** Supabase PostgreSQL, Supabase Auth, Supabase Storage, Supabase Realtime
- **Public Enquiries:** Web3Forms (`VITE_WEB3FORMS_ACCESS_KEY`)
- **Hosting:** Cloudflare Pages (with `public/_redirects` SPA fallback)

---

## 2. Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your keys:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-publishable-key
   VITE_WEB3FORMS_ACCESS_KEY=your-web3forms-access-key
   ```
   > **Security Note:** Never put `SUPABASE_SERVICE_ROLE_KEY` in `.env` or frontend code.

3. **Run development server:**
   ```bash
   npm run dev
   ```

---

## 3. Supabase Database Setup & Migrations

Run the SQL scripts in your Supabase Dashboard (**SQL Editor**) in order:

1. `supabase/migrations/001_initial_schema.sql` — Creates all 14 normalized tables, UUID primary keys, indexes, constraints, `updated_at` triggers, and `public_catalog_variants` view.
2. `supabase/migrations/002_rpc_and_rls.sql` — Creates `is_admin()`, atomic row-locked RPC functions (`rpc_record_stock_movement`, `rpc_create_product_with_variants`, `rpc_reserve_order_stock`, `rpc_dispatch_order`, `rpc_cancel_order`), RLS policies, `product-images` Storage bucket, and Realtime publication.
3. `supabase/seed.sql` — Seeds the 16 default uniform categories.
4. `supabase/seed_products.sql` *(optional)* — Seeds a sample product with opening stock.

---

## 4. Secure Initial Admin Setup Guide

Public users **cannot** register themselves as administrators. To create your first admin:

1. Go to **Supabase Dashboard → Authentication → Users → Add User** and create an account with email + password (e.g., `admin@uniformsetu.com`).
2. Copy the newly created user's **UUID**.
3. Run the following SQL in the **Supabase SQL Editor**:
   ```sql
   INSERT INTO public.profiles (id, full_name, email, role, is_active)
   VALUES (
     'PASTE-USER-UUID-HERE',
     'UniformSetu Admin',
     'admin@uniformsetu.com',
     'admin',
     TRUE
   );
   ```
4. Sign in at `/admin/login`.

---

## 5. Inventory & Security Architecture

- **Single Centralized Warehouse:** All variants map 1-to-1 to `inventory_balances` (`physical_stock`, `available_stock`, `reserved_stock`, `issued_stock`, `returned_stock`, `damaged_stock`).
- **Atomic Transaction Ledger:** Stock quantities cannot be overwritten directly; every change goes through `rpc_record_stock_movement` with `FOR UPDATE` row locking, idempotency-key deduplication, and negative-stock rejection.
- **Order Lifecycle:** `rpc_reserve_order_stock` reserves inventory; `rpc_dispatch_order` deducts physical stock **exactly once**; `rpc_cancel_order` prevents duplicate reversals.
- **Append-Only Audit Trail:** `audit_logs` and `stock_movements` only allow `SELECT` and `INSERT` for admins (no `UPDATE` or `DELETE`).
- **Public Privacy:** Public visitors only see active, public products and `public_catalog_variants` (never `purchase_price` or stock quantities).

---

## 6. Deployment (GitHub + Cloudflare Pages)

1. Push this repository to GitHub.
2. In **Cloudflare Pages**, connect your GitHub repository:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. Add environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_WEB3FORMS_ACCESS_KEY`) in Cloudflare Pages Settings.
4. `public/_redirects` (`/* /index.html 200`) automatically handles React Router SPA fallback.
