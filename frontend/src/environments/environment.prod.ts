// Production — apiBaseUrl is rewritten by scripts/inject-env.cjs at build time
// using the Vercel project's API_BASE_URL env var.
export const environment = {
  production: true,
  apiBaseUrl: '__API_BASE_URL__',
};
