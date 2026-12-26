# Ekta Food Products — E-Commerce, CMS & Admin Platform

**Every Shape. Every Taste. Every Moment.**

A complete, production-ready, Cloudflare-native e-commerce storefront, Recipe Corner, B2B distributor portal, Website Builder / Theme Customizer CMS, and Admin Dashboard built for **Ekta Food Products**.

---

## Architecture (100% Cloudflare Workers Compatible)

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19 + TypeScript + Vite 7 + Tailwind CSS v4 + React Router v7 + Framer Motion + Recharts |
| **Backend API** | Hono (TypeScript) on **Cloudflare Workers** (`src/worker/index.ts`) |
| **Static Assets & SPA** | **Cloudflare Workers Static Assets** via `@cloudflare/vite-plugin` (`not_found_handling: "single-page-application"`) |
| **Relational Database** | **Cloudflare D1** (`DB` binding) with normalized SQL migrations & integer minor-unit (paise) pricing |
| **Media Storage** | **Cloudflare R2** (`MEDIA` binding) for product images, banners, recipes & CMS uploads |
| **Caching & Rate Limits** | **Cloudflare KV** (`CACHE` binding) for public storefront config, sitemap cache & rate limiting (never authoritative for orders/payments/inventory) |
| **Bot Protection** | **Cloudflare Turnstile** (optional server-side verification via `TURNSTILE_SECRET_KEY`) |
| **PWA** | Web App Manifest, Service Worker (public assets only, never caches admin/checkout/auth), Offline fallback page |
| **Observability** | Workers Logs & Traces enabled in `wrangler.jsonc` with structured JSON logs |

---

## Key Features

### Storefront
- Dynamic CMS-driven Homepage (multi-slide Hero with subtle floating pasta shapes, Explore Collection, Interactive **"What's Your Pasta Mood?"** pairing finder, Bestsellers, Story timeline, Recipe Corner, Promo Banner, New Arrivals, Why Choose Us, B2B CTA, FAQ, Social Kitchen Feed, Newsletter).
- Shop All Products with live search, category filter, weight filter, in-stock filter, and sorting.
- Rich Product Detail Page with gallery zoom, dynamic weight variant selector, PIN code delivery check, nutritional/ingredient/cooking/storage tabs, verified reviews, related recipes, related products, JSON-LD `Product` schema, and sticky mobile Add to Cart.
- Recipe Corner with step-by-step instructions, JSON-LD `Recipe` schema, and one-click **"Add Required Pasta to Cart"**.
- Slide-out Mini Cart Drawer + dedicated Cart page with Save for Later, coupon codes, free-shipping progress bar, stock validation, and server-calculated totals/inclusive GST.
- Indian-optimized Checkout supporting Guest & Registered checkout, Cash on Delivery (active by default), and server-verified Razorpay / UPI (automatically enabled when credentials are set), with atomic inventory deduction & idempotency-key duplicate order prevention.
- Secure Order Tracking (`/track-order`) requiring order number + email/phone verification, with a visual 7-step progress timeline.
- Customer Account (`/account`) with order history, reorder, printable invoices, eligible cancellations (auto-restores stock), saved addresses, wishlist, and communication preferences.
- Bulk Orders (`/bulk-orders`), Become a Distributor (`/distributors`), About, Quality, Contact, Offers & Combos, FAQ, Legal Policies, Custom CMS Pages (`/p/:slug`), and Custom 404.

### Admin Portal (`/admin`)
- Secure first-time **Super Admin Setup** (permanently locked once created; optional `ADMIN_SETUP_TOKEN`).
- Role-Based Access Control (`super_admin`, `order_manager`, `product_manager`, `content_manager`, `analytics_viewer`).
- **Real-data Dashboard Overview** with date-range comparison, Recharts revenue & payment mix charts, bestsellers, recent orders, low-stock alerts, active visitors, and abandoned carts.
- **Order Management** with status/payment updates, courier tracking, auto stock restoration on cancel, refunds, printable invoices, history timeline, and CSV export.
- **Products, Categories & Inventory Management** with dynamic weight variants, images, duplicate/archive, CSV export, quick stock adjustments, and movement ledger.
- **Website Builder** — add, remove, duplicate, drag-and-drop reorder, enable/disable sections, save drafts, preview live (`/?preview=1`), publish, and restore previous published revisions.
- **Theme Customizer** — colors, typography, logo, button/footer style, light/warm-dark mode, announcement bar, animations, with live Desktop/Tablet/Mobile preview.
- **Navigation Manager**, **Custom Page Builder**, **R2 Media Library**, **Global Settings & Legal Policies**, **Serviceable PIN Codes**, **Marketing (Coupons, Promotions, Newsletter, Abandoned Carts)**, **B2B & Contact Enquiries**, **Recipes & Pasta Moods**, **Real Analytics**, and **Staff Users & Audit Logs**.

---

## Local Development Setup

```bash
# 1. Install dependencies
npm install

# 2. Generate Cloudflare Worker types (already generated, re-run after changing wrangler.jsonc)
npm run cf-typegen

# 3. Copy local secrets template (optional)
cp .dev.vars.example .dev.vars

# 4. Run D1 migrations locally (schema + system roles + default CMS homepage)
npm run db:migrate:local

# 5. (Optional) Load demonstration pasta catalog, recipes, moods & coupons
npm run db:seed:local

# 6. Start local dev server (runs React + Hono Worker + local D1/R2/KV)
npm run dev
```

On first visit to `/admin`, you will be prompted to create the initial **Super Admin** account.

---

## Testing & Verification

```bash
npm run typecheck   # TypeScript strict check
npm test            # Unit tests (money/GST math, Web Crypto PBKDF2/HMAC, CSV sanitization)
npm run build       # Production Vite + Cloudflare Workers build
```

---

## Cloudflare Deployment Instructions

### 1. Create Cloudflare Resources

```bash
# Authenticate Wrangler
npx wrangler login

# Create D1 database
npx wrangler d1 create ekta-food-db

# Create R2 media bucket
npx wrangler r2 bucket create ekta-food-media

# Create KV namespace for caching & rate limiting
npx wrangler kv namespace create CACHE
```

Copy the returned `database_id` (D1) and `id` (KV) into `wrangler.jsonc`, and set `SITE_URL` to your real production domain.

### 2. Apply Remote Database Migrations

```bash
npm run db:migrate:remote

# Optional: seed demo products & recipes so the storefront is populated before you replace them
npm run db:seed:remote
```

### 3. Configure Secrets (100% Optional — Launch Works Without Any Secrets!)

You do **not** need Razorpay, webhooks, Turnstile, Resend, or WhatsApp Cloud API secrets to launch and take real orders:
- Orders go straight into **Admin → Orders** using Cash on Delivery / Pay on Delivery.
- Just enter your plain WhatsApp phone number in **Admin → Settings** to enable:
  - A one-click **"Send Order on WhatsApp"** button on Order Confirmation.
  - A one-click **"Message Customer on WhatsApp"** button inside **Admin → Orders**.
  - A floating WhatsApp chat button for customers.

Only set the secrets below later if you decide to add automated integrations:

```bash
# Optional: protect /admin/setup before first Super Admin creation
npx wrangler secret put ADMIN_SETUP_TOKEN

# Optional: Razorpay online payments & UPI
npx wrangler secret put RAZORPAY_KEY_ID
npx wrangler secret put RAZORPAY_KEY_SECRET
npx wrangler secret put RAZORPAY_WEBHOOK_SECRET

# Optional: Cloudflare Turnstile bot protection
npx wrangler secret put TURNSTILE_SECRET_KEY

# Optional: Order & password reset emails (Resend)
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put EMAIL_FROM

# Optional: WhatsApp Business Cloud API
npx wrangler secret put WHATSAPP_API_TOKEN
npx wrangler secret put WHATSAPP_PHONE_NUMBER_ID
```

### 4. Deploy

```bash
npm run deploy
```

### 5. First-Time Administrator Setup

1. Open `https://<your-domain>/admin`.
2. Fill in your Super Admin name, email, and strong password (10+ characters), plus `ADMIN_SETUP_TOKEN` if you configured it.
3. Once created, `/api/admin/setup` is **permanently disabled** (`403`).

---

## Razorpay Setup Notes

- Without `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`, online payments are automatically disabled and **Cash on Delivery** operates end-to-end.
- Once keys are set, configure a Razorpay Webhook pointing to:
  `https://<your-domain>/api/checkout/webhooks/razorpay`
  subscribed to `payment.captured`, using the same secret stored in `RAZORPAY_WEBHOOK_SECRET`.

---

## Production Launch Checklist

- [ ] Replace placeholder D1 `database_id` and KV `id` in `wrangler.jsonc`.
- [ ] Update `SITE_URL` in `wrangler.jsonc` to your live domain.
- [ ] Complete `/admin` first-time Super Admin setup immediately after deploy.
- [ ] Replace all **Demo** product listings, prices, images, nutrition info, allergens, and recipes with verified Ekta Food Products data.
- [ ] Add verified business address, phone, email, GSTIN, and FSSAI license in **Admin → Settings**.
- [ ] Review and update Privacy Policy, Terms, Shipping Policy, and Cancellation & Refund Policy with legal-reviewed text.
- [ ] Disable the **Demo Disclaimer Banner** in **Admin → Settings** once verified data is published.
- [ ] Configure Razorpay secrets and verify a live test transaction if enabling online payments/UPI.
- [ ] Configure Cloudflare Turnstile & Resend email secrets for spam protection and automated emails.
- [ ] Verify `/sitemap.xml` and `/robots.txt` on your production domain and submit to Google Search Console.

---

## Important Note on Demonstration Assets

The initial `seeds/demo_seed.sql` records are clearly flagged `is_demo = 1` and contain **zero fabricated customer reviews, zero fabricated orders, and zero fabricated revenue analytics**. All images in `public/images/` are original generated editorial food assets ready to be replaced or supplemented through **Admin → Media Library** (R2).
