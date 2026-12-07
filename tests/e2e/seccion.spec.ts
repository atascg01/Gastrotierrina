import { test, expect, type Page, type APIRequestContext } from '@playwright/test';

const tarjetas = (page: Page) => page.locator('[data-sitio]:visible');
const pines = (page: Page) => page.locator('.gt-pin');

test('Dónde comer lista las 5 fichas de comer con su chincheta', async ({ page }) => {
  await page.goto('/donde-comer/');
  await expect(page.locator('h1')).toContainText('Dónde comer');
  await expect(tarjetas(page)).toHaveCount(5);
  await expect(pines(page)).toHaveCount(5);
});

test('el chip Provincia filtra lista, mapa y URL', async ({ page }) => {
  await page.goto('/donde-comer/');
  await expect(pines(page)).toHaveCount(5);
  await page.getByRole('button', { name: 'Provincia', exact: true }).click();
  await expect(page).toHaveURL(/zona=provincia/);
  await expect(tarjetas(page)).toHaveCount(1);
  await expect(tarjetas(page).first()).toContainText('Valdevimbre');
  await expect(pines(page)).toHaveCount(1);
});

test('los filtros de la URL se aplican al cargar', async ({ page }) => {
  await page.goto('/donde-comer/?precio=2');
  await expect(tarjetas(page)).toHaveCount(1);
  await expect(tarjetas(page).first()).toContainText('Romita');
});

test('sin resultados muestra aviso y se pueden quitar los filtros', async ({ page }) => {
  await page.goto('/donde-comer/?tipo=no-existe');
  await expect(page.getByText('No hay sitios con estos filtros')).toBeVisible();
  await expect(tarjetas(page)).toHaveCount(0);
  await expect(pines(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Quitar filtros' }).click();
  await expect(tarjetas(page)).toHaveCount(5);
  await expect(page).not.toHaveURL(/\?/);
});

test('una chincheta abre un enlace a su ficha', async ({ page }) => {
  await page.goto('/donde-comer/?zona=provincia');
  await pines(page).first().click();
  await expect(page.locator('.leaflet-popup a[href="/donde-comer/meson-el-buen-yantar-de-valdevimbre/"]')).toBeVisible();
});

test('Planes solo muestra planes', async ({ page }) => {
  await page.goto('/planes/');
  await expect(tarjetas(page)).toHaveCount(1);
  await expect(tarjetas(page).first()).toContainText('Barrio Húmedo');
});

test('en ordenador mapa y lista van lado a lado', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/donde-comer/');
  const mapa = await page.locator('.mapa-papel').boundingBox();
  const lista = await page.locator('.lista-sitios').boundingBox();
  expect(lista!.x).toBeGreaterThanOrEqual(mapa!.x + mapa!.width);
});

test('sin scroll horizontal a 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/donde-comer/');
  await expect(pines(page)).toHaveCount(5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('con León capital, los pueblos quedan deshabilitados en el selector', async ({ page }) => {
  await page.goto('/donde-comer/?zona=capital');
  await expect(page.locator('select[data-f="lugar"] option[value="Valdevimbre"]')).toBeDisabled();
  await expect(page.locator('select[data-f="lugar"] option[value="Centro"]')).toBeEnabled();
});

test('la etiqueta del mapa cuenta los sitios filtrados', async ({ page }) => {
  await page.goto('/donde-comer/');
  await expect(page.locator('.mapa-etiqueta')).toHaveText('5 sitios');
  await page.getByRole('button', { name: 'Provincia', exact: true }).click();
  await expect(page.locator('.mapa-etiqueta')).toHaveText('1 sitio');
});
