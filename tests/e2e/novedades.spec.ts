import { test, expect, type Page } from '@playwright/test';

const abrir = async (page: Page, ruta = '/', cuando = '2099-06-08T10:00:00+02:00') => {
  await page.clock.setFixedTime(new Date(cuando));
  await page.goto(ruta);
};
const tarjetas = (page: Page) => page.locator('[data-novedad]:visible');

test('la portada empieza por Novedades con la fijada primero', async ({ page }) => {
  await abrir(page);
  await expect(page.locator('main h2').first()).toHaveText('Novedades');
  await expect(tarjetas(page).first()).toContainText('Calendario de Adviento de prueba');
  await expect(tarjetas(page).first().locator('[data-fijada]')).toHaveText('📌 Hasta el 10 jun');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(tarjetas(page)).toHaveCount(3);
  await expect(page.locator('[data-novedad]', { hasText: 'borrador' })).toHaveCount(0);
});

test('al caducar la fijada, la primera es la más nueva', async ({ page }) => {
  await abrir(page, '/', '2099-06-11T10:00:00+02:00');
  await expect(tarjetas(page).first()).toContainText('Noticia nueva de prueba');
  await expect(page.locator('[data-fijada]:visible')).toHaveCount(0);
});

test('Esta semana en León muestra como mucho 4 entradas vigentes y enlaza a la agenda', async ({ page }) => {
  await abrir(page);
  const franja = page.locator('[data-esta-semana]');
  await expect(franja.locator('h2')).toHaveText('Esta semana en León');
  await expect(franja.locator('[data-evento]:visible')).toHaveCount(4);
  await expect(franja.locator('[data-evento]', { hasText: 'Teatro ya pasado' })).toBeHidden();
  await expect(franja.locator('[data-evento]:visible').first()).toContainText('Concierto de hoy');
  await expect(franja.getByRole('link', { name: /Ver toda la agenda/ })).toHaveAttribute('href', '/agenda/');
});

test('la portada muestra el bloque de planifica', async ({ page }) => {
  await abrir(page);
  const b = page.locator('[data-bloque-planifica]');
  await expect(b).toContainText('Graduada en Turismo');
  await expect(b.getByRole('link', { name: /Cuéntame tu viaje/ })).toHaveAttribute('href', '/planifica-tu-viaje/');
});

test('sin eventos vigentes la franja de la semana desaparece', async ({ page }) => {
  await abrir(page, '/', '2100-01-01T10:00:00+01:00');
  await expect(page.locator('[data-esta-semana]')).toBeHidden();
  await expect(tarjetas(page)).toHaveCount(3);
});

test('/novedades/ lista las 3 noticias en orden y sin borradores', async ({ page }) => {
  await abrir(page, '/novedades/');
  await expect(page.locator('h1')).toContainText('Novedades');
  await expect(tarjetas(page)).toHaveCount(3);
  await expect(tarjetas(page).nth(1)).toContainText('Noticia nueva');
  await expect(tarjetas(page).nth(2)).toContainText('Noticia vieja');
});

test('la noticia tiene título, fecha, fuente y JSON-LD BlogPosting', async ({ page }) => {
  await abrir(page, '/novedades/noticia-nueva/');
  await expect(page.locator('h1')).toHaveText('Noticia nueva de prueba');
  await expect(page.locator('.sello-fecha')).toHaveText('5 jun 2099');
  await expect(page.getByRole('link', { name: 'Diario de prueba' })).toHaveAttribute('href', 'https://example.com/noticia');
  await expect(page.locator('[data-reel]')).toHaveCount(1);
  const j = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(j['@type']).toBe('BlogPosting');
});

test('la noticia sin portada usa la imagen por defecto en og:image', async ({ page }) => {
  await abrir(page, '/novedades/adviento-prueba/');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', 'https://gastrotierrina.com/og-default.jpg');
});

test('la página de viaje enlaza a planifica', async ({ page }) => {
  await abrir(page, '/viajes/torre-paladium/');
  await expect(page.getByRole('link', { name: /Te ayudo a planificarlo/ })).toHaveAttribute('href', '/planifica-tu-viaje/');
});

test('el pie enlaza a Novedades, Planifica y Privacidad', async ({ page }) => {
  await abrir(page);
  const pie = page.locator('footer');
  await expect(pie.getByRole('link', { name: 'Novedades' })).toHaveAttribute('href', '/novedades/');
  await expect(pie.getByRole('link', { name: /planificar tu viaje/ })).toHaveAttribute('href', '/planifica-tu-viaje/');
  await expect(pie.getByRole('link', { name: 'Privacidad' })).toHaveAttribute('href', '/privacidad/');
});

test('sin scroll horizontal a 360 px en la portada nueva', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await abrir(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('la franja de la semana no se llena con lo que lleva días en marcha', async ({ page }) => {
  await abrir(page, '/', '2099-06-09T10:00:00+02:00');
  const visibles = page.locator('[data-esta-semana] [data-evento]:visible');
  await expect(visibles).toHaveCount(4);
  await expect(visibles.first()).toContainText('Videomapping');
  await expect(page.locator('[data-esta-semana] [data-evento]', { hasText: 'Pista de hielo' })).toBeHidden();
});
