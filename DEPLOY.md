# Deploy Guide — Path B (Vercel + Render)

## Repo layout

```
.
├── frontend/        Angular SPA — deploys to Vercel
├── backend/         Express + Prisma + SQLite — deploys to Render
├── vercel.json      Vercel config (frontend only)
├── render.yaml      Render Blueprint (backend service + persistent disk)
└── invoice.html     Original prototype (reference; not deployed)
```

## Local dev

```bash
npm install
npm run dev:backend     # http://localhost:3000  (Express)
npm run dev:frontend    # http://localhost:4200  (Angular, proxies /api -> :3000)
```

The Angular dev server uses `frontend/proxy.conf.json` so calls to `/api/*` go to the backend without CORS during development.

## Frontend → Vercel

1. Push the repo to GitHub.
2. On vercel.com → **Add New Project** → import the repo.
3. Vercel reads `vercel.json` automatically. The build runs `npm run build:frontend` which produces `frontend/dist/invoice-generator`.
4. Set **Environment Variables** (Project → Settings → Environment Variables):
   - `API_BASE_URL` → your Render backend URL (e.g. `https://invoice-api.onrender.com`)
5. First deploy gives you `https://<project>.vercel.app`. Use this URL when you set up the backend's `CORS_ORIGIN`.

The frontend reads `API_BASE_URL` at build time via `frontend/src/environments/environment.prod.ts`. To wire Vercel's env var into the build, generate the prod environment file before `ng build` (see `frontend/README.md`).

## Backend → Render

1. On render.com → **New** → **Blueprint** → connect the repo.
2. Render reads `render.yaml` and creates the service with a 1 GB persistent disk mounted at `/data`.
3. Set the one secret marked `sync: false`:
   - `CORS_ORIGIN` → the Vercel URL from above (e.g. `https://invoice.vercel.app`).
4. Deploy. Render runs `prisma generate && tsc`, then `node dist/server.js` on port 10000.
5. The SQLite database lives at `/data/invoice.db` and survives restarts/redeploys.
6. Health check: `GET /api/health` → 200.

## Wiring the two together

- Frontend `https://invoice.vercel.app` calls API at `https://invoice-api.onrender.com/api/*`.
- Express CORS allows the Vercel origin via `CORS_ORIGIN`.
- Both auto-redeploy on push to main.

## Known free-tier quirks

- **Render free** sleeps after 15 min idle. First request after sleep takes ~30 s to wake. Acceptable for a single-user invoice tool.
- **Vercel free** has unlimited static deploys. SPA hosting is fast (CDN-backed).
- For SQLite migrations on Render, run `npx prisma migrate deploy` as part of the build command (already in `render.yaml`).
