import { test, expect } from '@playwright/test';

test('la ficha de Pangea muestra título, sello, datos y guías', async ({ page }) => {
  await page.goto('/donde-comer/pangea/');
  await expect(page.locator('h1')).toHaveText('Pangea');
  await expect(page.getByText('Volveríamos', { exact: true })).toBeVisible();
  await expect(page.locator('.datos')).toContainText('Dirección');
  await expect(page.locator('.datos')).toContainText('Plaza de San Marcelo');
  await expect(page.locator('.aparece-en a[href="/guias/desayunos-leon/"]')).toBeVisible();
  await expect(page.locator('nav.migas a[href="/donde-comer/"]')).toBeVisible();
});

test('el Reel solo se carga al pulsar play', async ({ page }) => {
  await page.goto('/donde-comer/pangea/');
  await expect(page.locator('iframe, blockquote.instagram-media')).toHaveCount(0);
  await page.getByRole('button', { name: 'Ver el Reel' }).click();
  await expect(page.locator('blockquote.instagram-media')).toHaveCount(1);
});

test('una ficha sin Reel ni horario no deja huecos', async ({ page }) => {
  await page.goto('/donde-comer/meson-el-buen-yantar-de-valdevimbre/');
  await expect(page.getByRole('button', { name: 'Ver el Reel' })).toHaveCount(0);
  await expect(page.locator('.datos')).not.toContainText('Horario');
  expect(await page.content()).not.toContain('undefined');
});

test('el JSON-LD se puede leer', async ({ page }) => {
  await page.goto('/donde-comer/pangea/');
  const raw = await page.locator('script[type="application/ld+json"]').textContent();
  expect(JSON.parse(raw!)['@type']).toBe('Restaurant');
});

test('un nombre largo no desborda a 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/donde-comer/meson-el-buen-yantar-de-valdevimbre/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('los planes viven en /planes/ y no en /donde-comer/', async ({ page }) => {
  expect((await page.goto('/planes/paseo-barrio-humedo/'))?.status()).toBe(200);
  expect((await page.goto('/donde-comer/paseo-barrio-humedo/'))?.status()).toBe(404);
});
