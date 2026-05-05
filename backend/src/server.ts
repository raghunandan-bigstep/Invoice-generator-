import { buildApp } from './app.js';

const port = Number(process.env.PORT ?? 3000);
const app = buildApp();

app.listen(port, () => {
  console.log(`invoice-api listening on :${port}`);
});
