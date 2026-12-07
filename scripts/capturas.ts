// Uso: npx tsx scripts/capturas.ts http://localhost:4321 /ruta1/ /ruta2/
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const [base, ...rutas] = process.argv.slice(2);
mkdirSync('capturas', { recursive: true });
const b = await chromium.launch();
for (const r of rutas) {
  for (const w of [390, 1280]) {
    const p = await b.newPage({ viewport: { width: w, height: w === 390 ? 844 : 900 } });
    await p.goto(base + r, { waitUntil: 'networkidle' });
    const n = `capturas/${r.replace(/\W+/g, '_')}-${w}.png`;
    await p.screenshot({ path: n, fullPage: w === 390 });
    console.log(n);
  }
}
await b.close();
