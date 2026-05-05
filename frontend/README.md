# Frontend (Angular)

This directory expects an Angular project. Two ways to populate it:

**Option A — fresh project**
```bash
cd ..    # back to repo root
npx -p @angular/cli ng new frontend --routing --style=scss --skip-install
npm install
```
After `ng new` runs, replace `frontend/src/environments/*` with the templates here so the production build picks up the Render API URL from Vercel's env vars.

**Option B — existing Angular app**
Copy your `src/`, `angular.json`, `tsconfig*.json`, and `package.json` into this folder. Confirm `angular.json` has:
- `outputPath: "dist/invoice-generator"` (or update `vercel.json` to match).
- `architect.build.configurations.production.fileReplacements` swapping `environment.ts` for `environment.prod.ts`.

## Local dev

The dev server proxies `/api/*` to the local backend (`localhost:3000`) so the SPA never hits CORS in development.

```bash
npm run start    # ng serve --proxy-config proxy.conf.json
```

## Production build

```bash
npm run build    # ng build --configuration production
```

Output lands in `dist/invoice-generator/`. Vercel builds this automatically.

## API URL injection

`environment.prod.ts` reads `API_BASE_URL` at build time. Vercel exposes the
project's environment variable to the build via `process.env.API_BASE_URL`,
which the prebuild script writes into `environment.prod.ts` before `ng build`.

See `package.json` `prebuild` script and `scripts/inject-env.cjs`.
