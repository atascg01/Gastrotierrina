import { test, expect } from '@playwright/test';

test('el índice de viajes muestra Torre Paladium', async ({ page }) => {
  await page.goto('/viajes/');
  await expect(page.locator('h1')).toContainText('Viajes');
  await expect(page.locator('a[href="/viajes/torre-paladium/"]')).toBeVisible();
});

test('la numeración del mapa coincide con la de las recomendaciones', async ({ page }) => {
  await page.goto('/viajes/torre-paladium/');
  await expect(page.locator('h1')).toContainText('Torre Paladium');
  await page.locator('.mapa-papel').scrollIntoViewIfNeeded();
  await expect(page.locator('.gt-pin')).toHaveCount(3);
  const enMapa = (await page.locator('.gt-pin').allTextContents()).map((t) => t.trim()).sort();
  const enLista = (await page.locator('.rec .num').allTextContents()).map((t) => t.trim()).sort();
  expect(enMapa).toEqual(['1', '2', '3']);
  expect(enLista).toEqual(enMapa);
  await expect(page.locator('#comer .rec').first()).toContainText('Restaurante del hotel');
  await expect(page.locator('#ver .rec .num')).toHaveText('3');
});

test('sin recomendaciones de dormir no hay chip ni sección', async ({ page }) => {
  await page.goto('/viajes/torre-paladium/');
  await expect(page.locator('#dormir')).toHaveCount(0);
  await expect(page.locator('.anclas a[href="#dormir"]')).toHaveCount(0);
  await expect(page.locator('.anclas a[href="#comer"]')).toBeVisible();
});

test('el chip Consejos lleva a su sección', async ({ page }) => {
  await page.goto('/viajes/torre-paladium/');
  await page.locator('.anclas a[href="#consejos"]').click();
  await expect(page).toHaveURL(/#consejos$/);
  await expect(page.locator('#consejos')).toBeInViewport();
});

test('el vídeo del viaje usa la fachada', async ({ page }) => {
  await page.goto('/viajes/torre-paladium/');
  await expect(page.getByRole('button', { name: 'Ver el Reel' })).toBeVisible();
});
