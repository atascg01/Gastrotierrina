import { test, expect } from '@playwright/test';

test('la home responde y está en español', async ({ page }) => {
  const res = await page.goto('/');
  expect(res?.status()).toBe(200);
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
});

test('la cabecera tiene logo, secciones y fondo mostaza', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const header = page.locator('header');
  await expect(header).toContainText('gastrotierrina');
  for (const t of ['Dónde comer', 'Planes', 'Agenda', 'Viajes']) {
    await expect(header.getByRole('link', { name: t })).toBeVisible();
  }
  const bg = await header.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(bg).toBe('rgb(214, 161, 58)');
});

test('sin scroll horizontal a 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(sw).toBeLessThanOrEqual(360);
});

test('el enlace "Saltar al contenido" se ve al recibir el foco', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const box = await page.locator(':focus').boundingBox();
  await expect(page.locator(':focus')).toHaveText('Saltar al contenido');
  expect(box!.width).toBeGreaterThan(40);
});
