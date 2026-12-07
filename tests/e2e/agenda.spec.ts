import { test, expect, type Page } from '@playwright/test';

const abrir = async (page: Page, cuando = '2099-06-08T10:00:00+02:00', ruta = '/agenda/') => {
  await page.clock.setFixedTime(new Date(cuando));
  await page.goto(ruta);
};
const grupo = (page: Page, g: string) => page.locator(`[data-grupo="${g}"]`);
const entrada = (page: Page, texto: string) => page.locator('[data-evento]', { hasText: texto });

test('agrupa en Hoy, Esta semana, Este mes y Más adelante', async ({ page }) => {
  await abrir(page);
  await expect(grupo(page, 'hoy')).toContainText('Concierto de hoy');
  await expect(grupo(page, 'hoy')).toContainText('Pista de hielo');
  await expect(grupo(page, 'semana')).toContainText('Videomapping');
  await expect(grupo(page, 'mes')).toContainText('Cena');
  await expect(grupo(page, 'mes')).toContainText('Feria de provincia');
  await expect(grupo(page, 'mes')).toContainText('Gala de magia');
  await expect(grupo(page, 'despues')).toBeHidden();
});

test('el encabezado de Hoy lleva la fecha del visitante', async ({ page }) => {
  await abrir(page);
  await expect(grupo(page, 'hoy').locator('h2')).toHaveText(/Hoy · lun 8 jun/i);
});

test('oculta lo que ya pasó según la fecha del visitante', async ({ page }) => {
  await abrir(page);
  await expect(entrada(page, 'Teatro ya pasado')).toBeHidden();
});

test('el día suelto muestra el próximo', async ({ page }) => {
  await abrir(page);
  const v = entrada(page, 'Videomapping');
  await expect(v.locator('[data-dia-grande]')).toHaveText('12');
  await expect(v.locator('[data-dia-peque]')).toHaveText('vie');
});

test('un rango ya empezado muestra "hasta" y su último día', async ({ page }) => {
  await abrir(page);
  const p = entrada(page, 'Pista de hielo');
  await expect(p.locator('[data-dia-grande]')).toHaveText('31');
  await expect(p.locator('[data-dia-peque]')).toHaveText('hasta jul');
});

test('un rango futuro muestra el rango entre meses', async ({ page }) => {
  await abrir(page);
  const g = entrada(page, 'Gala de magia');
  await expect(g.locator('[data-dia-grande]')).toHaveText('25–1');
  await expect(g.locator('[data-dia-peque]')).toHaveText('jun–jul');
});

test('filtrar por Magia deja solo la gala y pone ?tipo=magia en la URL', async ({ page }) => {
  await abrir(page);
  await page.getByRole('button', { name: 'Magia' }).click();
  await expect(page).toHaveURL(/\?tipo=magia$/);
  await expect(page.locator('[data-evento]:visible')).toHaveCount(1);
  await expect(entrada(page, 'Gala de magia')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Magia' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Todo' }).click();
  await expect(page).toHaveURL(/\/agenda\/$/);
  await expect(page.locator('[data-evento]:visible')).toHaveCount(6);
});

test('filtrar Provincia deja solo el de Valencia de Don Juan', async ({ page }) => {
  await abrir(page);
  await page.getByRole('button', { name: 'Provincia' }).click();
  await expect(page).toHaveURL(/\?zona=provincia$/);
  await expect(page.locator('[data-evento]:visible')).toHaveCount(1);
  await expect(entrada(page, 'Feria de provincia')).toContainText('Valencia de Don Juan');
});

test('el filtro de la URL se aplica al cargar', async ({ page }) => {
  await abrir(page, undefined, '/agenda/?tipo=cena');
  await expect(page.locator('[data-evento]:visible')).toHaveCount(1);
});

test('no muestra borradores', async ({ page }) => {
  await abrir(page);
  await expect(page.locator('[data-evento]', { hasText: 'borrador' })).toHaveCount(0);
});

test('la cena enlaza a su ficha y a reservas', async ({ page }) => {
  await abrir(page);
  const c = entrada(page, 'Cena');
  await expect(c.getByRole('link', { name: /Ver ficha/ })).toHaveAttribute('href', '/donde-comer/pangea/');
  await expect(c.getByRole('link', { name: /Entradas|más info/i })).toHaveAttribute('href', 'https://example.com/reservas');
  await expect(c).toContainText('85 €');
});

test('lo gratis lleva la etiqueta GRATIS', async ({ page }) => {
  await abrir(page);
  await expect(entrada(page, 'Videomapping')).toContainText('GRATIS');
});

test('el título con < se muestra literal y el JSON-LD es válido', async ({ page }) => {
  await abrir(page);
  await expect(entrada(page, 'Cena')).toContainText('Cena <b>con velas</b> & concierto');
  const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
  expect(raw).not.toContain('</b>');
  const j = JSON.parse(raw!);
  expect(JSON.stringify(j)).toContain('"Event"');
});

test('sin eventos vigentes muestra el mensaje de vacío', async ({ page }) => {
  await abrir(page, '2100-01-01T10:00:00+01:00');
  await expect(page.locator('[data-vacio]')).toBeVisible();
  await expect(page.locator('[data-vacio]')).toContainText('síguenos en Instagram');
  await expect(page.locator('[data-evento]:visible')).toHaveCount(0);
});

test('la cabecera enlaza a Agenda con aria-current', async ({ page }) => {
  await abrir(page);
  await expect(page.locator('header').getByRole('link', { name: 'Agenda' })).toHaveAttribute('aria-current', 'page');
});

test('sin scroll horizontal a 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await abrir(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('el JSON-LD de un rango ya empezado usa su inicio real', async ({ page }) => {
  await abrir(page);
  const j = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
  const pista = j.itemListElement.map((i: any) => i.item).find((e: any) => e.name.includes('Pista'));
  expect(pista.startDate).toBe('2099-06-01');
  expect(pista.endDate).toBe('2099-07-31');
});
