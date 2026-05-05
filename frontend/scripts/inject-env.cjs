/* eslint-disable */
// Injects API_BASE_URL into environment.prod.ts before `ng build`.
// Vercel exposes the project env vars via process.env to the build container.
const fs = require('fs');
const path = require('path');

const apiBase = process.env.API_BASE_URL;
if (!apiBase) {
  console.error('inject-env: API_BASE_URL is not set.');
  console.error('Set it in Vercel → Project → Settings → Environment Variables.');
  process.exit(1);
}

const target = path.join(__dirname, '..', 'src', 'environments', 'environment.prod.ts');
const content = fs.readFileSync(target, 'utf8');
const next = content.replace('__API_BASE_URL__', apiBase);

if (content === next) {
  // Already injected (e.g. on retry); not a failure.
  console.log(`inject-env: placeholder already replaced — leaving environment.prod.ts as-is.`);
} else {
  fs.writeFileSync(target, next);
  console.log(`inject-env: API_BASE_URL=${apiBase} written into environment.prod.ts`);
}
