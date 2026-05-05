// Local dev — calls go to /api/* and the Angular dev server proxies them
// to http://localhost:3000 (see frontend/proxy.conf.json).
export const environment = {
  production: false,
  apiBaseUrl: '/api',
};
