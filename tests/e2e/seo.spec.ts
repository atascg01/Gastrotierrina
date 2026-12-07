import { test, expect, type Page, type APIRequestContext } from '@playwright/test';

async function rutasDelSitemap(request: APIRequestContext): Promise<string[]> {
  const idx = await (await request.get('/sitemap-index.xml')).text();
  const mapas = [...idx.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  const rutas: string[] = [];
  for (const m of mapas) {
    const xml = await (await request.get(m)).text();
    rutas.push(...[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((x) => new URL(x[1]).pathname));
  }
  return rutas;
}

test('el sitemap incluye fichas, guías y viajes', async ({ request }) => {
  const rutas = await rutasDelSitemap(request);
  for (const r of ['/', '/donde-comer/', '/donde-comer/pangea/', '/guias/desayunos-leon/', '/viajes/torre-paladium/', '/sobre-nosotros/']) {
    expect(rutas).toContain(r);
  }
  expect(rutas).not.toContain('/404/');
});

test('robots.txt apunta al sitemap', async ({ request }) => {
  const txt = await (await request.get('/robots.txt')).text();
  expect(txt).toContain('Sitemap: https://gastrotierrina.com/sitemap-index.xml');
});

test('todas las páginas tienen title, description, canonical y og:image', async ({ page, request }) => {
  for (const r of await rutasDelSitemap(request)) {
    await page.goto(r);
    await expect(page.locator('title'), r).toHaveCount(1);
    const desc = await page.locator('meta[name="description"]').getAttribute('content');
    expect(desc?.trim().length, r).toBeGreaterThan(30);
    expect(await page.locator('link[rel="canonical"]').getAttribute('href'), r).toBe(`https://gastrotierrina.com${r}`);
    const og = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(og, r).toMatch(/^https:\/\/gastrotierrina\.com\/.+\.(jpe?g|png|webp)$/);
    const og2 = new URL(og!).pathname;
    expect((await request.get(og2)).status(), `${r} og:image`).toBe(200);
  }
});

test('la portada enseña lo último y las tres secciones', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  for (const href of ['/donde-comer/', '/planes/', '/viajes/']) {
    await expect(page.locator(`main a[href="${href}"]`).first()).toBeVisible();
  }
  await expect(page.locator('.ultimas > a')).toHaveCount(6);
  await expect(page.locator('main a[href="/viajes/torre-paladium/"]').first()).toBeVisible();
});

test('una ruta inexistente da la 404 con enlace al inicio', async ({ page }) => {
  const res = await page.goto('/no-existe/');
  expect(res?.status()).toBe(404);
  await expect(page.locator('main a[href="/"]')).toBeVisible();
});
