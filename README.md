# LoadNest frontend

React (JavaScript) + Vite storefront and admin area for the LoadNest API. Plain CSS, no UI library.

## Run it

```bash
cd frontend
cp .env.example .env      # set VITE_API_URL
npm install
npm run dev               # http://localhost:5173
npm run build             # production build in dist/
```

`VITE_API_URL` is the API base **including `/api/v1`**, for example `http://localhost:4000/api/v1` or `https://your-app.onrender.com/api/v1`.

## Deploy on Netlify

1. New site from Git, base directory `frontend`.
2. Build command `npm run build`, publish directory `dist` (already in `netlify.toml`).
3. Environment variable: `VITE_API_URL=https://<your-render-app>.onrender.com/api/v1`.
4. On Render, set **both** of these to your Netlify URL, then redeploy the API:
   - `CORS_ORIGINS` (so the browser may call the API)
   - `FRONTEND_URL` (Maya sends the buyer back to `FRONTEND_URL/orders/<id>?payment=return`)

The SPA redirect in `netlify.toml` makes deep links such as `/orders/123` work after a refresh.

## Pages and the API they use

| Page | Route | Endpoints |
|---|---|---|
| Home | `/` | `GET /categories`, `GET /products` |
| Vouchers | `/shop` | `GET /products` (search, category, price range, sort, pages) |
| Voucher | `/product/:id` | `GET /products/:id`, `POST /cart/items` |
| Cart | `/cart` | `GET/PATCH/DELETE /cart/items` |
| Checkout | `/checkout` | `POST /checkout` with an `Idempotency-Key`, then redirect to Maya |
| My orders | `/orders` | `GET /orders` |
| Order and codes | `/orders/:id` | `GET /orders/:id`, `POST /orders/:id/verify-payment`, `GET /orders/:id/codes`, `POST /orders/:id/cancel` |
| Top-up finder (AI) | `/finder` | `POST /ai/topup-finder` |
| Sign in / Create account | `/login`, `/register` | `POST /auth/login`, `POST /auth/register` |
| Admin | `/admin` | `/admin/dashboard`, `/admin/orders`, `/admin/products`, `/admin/coupons` |

## What the interface does on purpose

- **Never trusts the payment redirect.** When Maya returns the buyer to `?payment=return`, the order page calls `POST /orders/:id/verify-payment` (up to 6 times, 3 seconds apart) and only shows codes once the order is really `paid`.
- **Codes stay hidden.** They are fetched only for a paid order, shown masked, and revealed on click.
- **Double-click safe checkout.** One idempotency key per checkout attempt; a rejected request gets a fresh key.
- **Plain-language errors.** Daily limit, stock, coupon and validation errors from the API are turned into sentences, including when the buyer can purchase again (Manila time).
- Admin routes are hidden from customers in the UI, and the API enforces the role again on every call.

## Demo accounts (seed data, test only)

The backend seed script provisions the test-only demo accounts (`../loadnest-backend/prisma/seed.js`); the default password is `Password123!`.
All vouchers are fictional demo products and payments use the Maya sandbox.

## PWA (installable app)
LoadNest is a Progressive Web App: customers can install it from the browser to their home screen and it opens full screen like an app.

- Files: `public/manifest.webmanifest`, `public/sw.js` (service worker), `public/offline.html`, `public/icons/*`, `src/pwa.js`, `src/components/PwaPrompt.jsx`. No extra npm packages.
- The service worker runs **only in the production build** (`npm run build`, then `npm run preview`), never in `npm run dev`. It needs HTTPS (Netlify provides it) or localhost.
- What is cached: the offline page, icons, the manifest, the hashed build files in `/assets/` and Google Fonts. **API responses are never cached**, so orders, tokens and voucher codes always come live from the server. POST, PATCH and DELETE requests are never touched.
- Offline: pages are fetched fresh; with no connection the customer sees `offline.html` instead of a half-working shop. The app shows an "offline" bar if the connection drops while it is open.
- Updates: after you deploy, the next visit shows "A new version of LoadNest is ready" with a Refresh button. To change caching rules in `sw.js`, bump `VERSION` at the top of that file.
- Install prompt: Chrome and Edge on Android and desktop show "Install app" once; iPhone Safari shows a short "Add to Home Screen" hint. Both can be dismissed for 14 days.
- Test locally: `npm run build && npm run preview`, open http://localhost:4173, then in Chrome DevTools open Application > Manifest (installability) and Application > Service Workers; tick "Offline" and reload to see the offline page. Run Lighthouse > PWA for the report.
- `netlify.toml` sets `Cache-Control: no-cache` for `sw.js` and the manifest so updates are never stuck behind a cache.
