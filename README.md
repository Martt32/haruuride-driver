# Haruu Ride Driver Portal (`driver.haruuride.com`)

Web portal for Haruu Ride drivers: sign in / create a driver account, complete a driver profile, go online with live location reporting, see available ride requests in real time, accept trips, progress the trip lifecycle (`accepted → arrived → in_progress → completed`), review trip history and manage profile details.

## Stack

- Vite 8 + React 19
- Plain CSS design system using Haruu Ride brand tokens (`#0CC25F`, ink `#0F1A14`, page `#F5F7F6`, Spline Sans)
- Firebase Auth (email/password) for driver accounts in the unified `haruuride` Firebase project
- `socket.io-client` for live ride events (`new_ride`, `new_pool_ride`, `ride_cancelled`, ...)
- Cloudflare Workers Static Assets (`wrangler.jsonc`), worker proxies `/api/*` and `/socket.io/*` to the backend on leah (`https://145.241.225.141.nip.io`), custom domain `driver.haruuride.com`

## Run locally

```bash
npm install
npm run dev
npm run build
npm run lint
npm test
```

On this PC PowerShell blocks `npm.ps1`; use `npm.cmd run build` etc. Local dev uses the same-origin Vite dev server, so set `VITE_API_BASE_URL=http://localhost:5000` if you are not proxying `/api`.

## Environment

Copy `.env.example` to `.env.local` and fill in the public Firebase web config for the `haruuride` project (`VITE_FIREBASE_*`). Leave `VITE_API_BASE_URL` empty for deployment (the Cloudflare Worker proxies same-origin `/api` and `/socket.io`). `VITE_*` values are embedded in the browser bundle — only public client config belongs here, never service-account keys.

## API integration

All ride/driver endpoints use the Firebase ID token as `Authorization: Bearer <token>` against the existing backend:

- `POST /api/users/signup` (role `driver`), `GET /api/users/me`, `PUT /api/users/complete-profile`, `PATCH /api/users/profile`
- `GET /api/rides/available`, `GET /api/rides/nearby`, `GET /api/rides/mine`, `GET /api/rides/:rideId`
- `POST /api/rides/:rideId/accept`, `PATCH /api/rides/:rideId/status`, `PATCH /api/rides/:rideId/cancel`
- `PATCH /api/drivers/location`
- Socket.IO events: `new_ride`, `new_pool_ride`, `ride_accepted`, `ride_status_updated`, `ride_completed`, `ride_cancelled`

## Deploy

```bash
npm.cmd run build
npm.cmd run deploy
```

Cloudflare attaches `driver.haruuride.com` as a Workers custom domain and proxies API/socket paths to the leah backend, so the browser stays same-origin and no backend CORS change is needed.
