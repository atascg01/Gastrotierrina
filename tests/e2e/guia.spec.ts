import { test, expect } from '@playwright/test';

test('la guía lista sus sitios numerados y en orden, con mapa', async ({ page }) => {
  await page.goto('/guias/desayunos-leon/');
  await expect(page.locator('h1')).toContainText('Los mejores desayunos de León');
  const items = page.locator('.items [data-sitio]');
  await expect(items).toHaveCount(3);
  await expect(items.nth(0)).toContainText('Ney');
  await expect(items.nth(1)).toContainText('Pangea');
  await expect(items.nth(2)).toContainText('La Tosta Rica');
  await expect(items.nth(0).locator('.numero')).toHaveText('1');
  await expect(items.nth(0)).toHaveAttribute('href', '/donde-comer/ney/');
  await expect(page.locator('.gt-pin')).toHaveCount(3);
  await expect(page.locator('.gt-pin').first()).toContainText(/\d/);
  await expect(page.locator('nav.migas a[href="/donde-comer/"]')).toBeVisible();
});

test('la guía aparece en su sección', async ({ page }) => {
  await page.goto('/donde-comer/');
  await expect(page.locator('a[href="/guias/desayunos-leon/"]')).toBeVisible();
});

test('una guía no enlaza fichas en borrador', async ({ page }) => {
  await page.goto('/guias/desayunos-leon/');
  await expect(page.locator('a[href="/donde-comer/sitio-borrador/"]')).toHaveCount(0);
  expect(await page.content()).not.toContain('Sitio en borrador');
});
