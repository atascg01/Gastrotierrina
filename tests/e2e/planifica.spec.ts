import { test, expect, type Page, type Request } from '@playwright/test';

const API = 'https://api.web3forms.com/submit';
const form = (page: Page) => page.locator('form[data-planifica]');

async function rellenar(page: Page) {
  await page.getByLabel('Me voy de viaje').check();
  await page.getByLabel('Destino').fill('Oporto');
  await page.getByLabel('Nombre').fill('Ana');
  await page.getByLabel('Email').fill('ana@example.com');
  await page.getByLabel('Comer bien').check();
  await page.getByLabel('Naturaleza').check();
  await page.getByLabel(/política de privacidad/).check();
}

test('presenta el servicio en primera persona y sin precio', async ({ page }) => {
  await page.goto('/planifica-tu-viaje/');
  await expect(page.locator('h1')).toContainText('Te ayudo a planificar');
  await expect(page.locator('main')).toContainText('Soy graduada en Turismo');
  await expect(page.locator('main img[alt*="Logo"]')).toHaveCount(1);
  const texto = await page.locator('main').innerText();
  expect(texto).not.toMatch(/€|precio/i);
});

test('destino aparece solo con "Me voy de viaje" y pasa a ser obligatorio', async ({ page }) => {
  await page.goto('/planifica-tu-viaje/');
  const destino = page.getByLabel('Destino');
  await expect(destino).toBeHidden();
  await page.getByLabel('Me voy de viaje').check();
  await expect(destino).toBeVisible();
  await expect(destino).toHaveAttribute('required', '');
  await page.getByLabel('Vengo a León').check();
  await expect(destino).toBeHidden();
  expect(await destino.evaluate((el: HTMLInputElement) => el.required)).toBe(false);
});

test('valida en español y no envía nada si falta algo', async ({ page }) => {
  let peticiones = 0;
  await page.route(API, (r) => { peticiones++; return r.fulfill({ json: { success: true } }); });
  await page.goto('/planifica-tu-viaje/');
  await page.getByRole('button', { name: 'Enviar mi viaje' }).click();
  const msg = (label: string | RegExp) => page.getByLabel(label).evaluate((el: HTMLInputElement) => el.validationMessage);
  expect(await msg('Nombre')).toBe('Dime cómo te llamas');
  await page.getByLabel('Nombre').fill('Ana');
  await page.getByLabel('Email').fill('ana@');
  await page.getByRole('button', { name: 'Enviar mi viaje' }).click();
  expect(await msg('Email')).toBe('Necesito un email válido para responderte');
  await page.getByLabel('Email').fill('ana@example.com');
  await page.getByLabel('Me voy de viaje').check();
  await page.getByRole('button', { name: 'Enviar mi viaje' }).click();
  expect(await msg('Destino')).toBe('¿A dónde te vas?');
  await page.getByLabel('Destino').fill('Oporto');
  await page.getByRole('button', { name: 'Enviar mi viaje' }).click();
  expect(await msg(/política de privacidad/)).toBe('Tienes que aceptar la política de privacidad');
  expect(peticiones).toBe(0);
});

test('envío correcto', async ({ page }) => {
  let req: Request | undefined;
  await page.route(API, (r) => { req = r.request(); return r.fulfill({ json: { success: true } }); });
  await page.goto('/planifica-tu-viaje/');
  await rellenar(page);
  await page.getByRole('button', { name: 'Enviar mi viaje' }).click();
  await expect(page.locator('[data-ok]')).toContainText('¡Recibido! Te escribo a ana@example.com');
  await expect(form(page)).toBeHidden();
  const body = req!.postData()!;
  const campos = new URLSearchParams();
  // multipart: extraemos los valores con una expresión sencilla
  for (const m of body.matchAll(/name="([^"]+)"\r\n\r\n([^\r]*)/g)) campos.append(m[1], m[2]);
  expect(campos.get('access_key')).toBe('clave-de-prueba');
  expect(campos.get('replyto')).toBe('ana@example.com');
  expect(campos.get('subject')).toBe('Nueva solicitud de viaje: Ana · Oporto');
  expect(campos.get('from_name')).toBe('Web Gastrotierrina');
  expect(campos.getAll('gustos')).toEqual(['Comer bien', 'Naturaleza']);
  expect(campos.get('botcheck')).toBeNull();
});

test('el asunto dice León si viene a León', async ({ page }) => {
  let req: Request | undefined;
  await page.route(API, (r) => { req = r.request(); return r.fulfill({ json: { success: true } }); });
  await page.goto('/planifica-tu-viaje/');
  await page.getByLabel('Nombre').fill('Luis');
  await page.getByLabel('Email').fill('luis@example.com');
  await page.getByLabel(/política de privacidad/).check();
  await page.getByRole('button', { name: 'Enviar mi viaje' }).click();
  await expect(page.locator('[data-ok]')).toBeVisible();
  expect(req!.postData()).toContain('Nueva solicitud de viaje: Luis · León');
});

test('envío fallido conserva los datos', async ({ page }) => {
  await page.route(API, (r) => r.fulfill({ status: 500, json: { success: false } }));
  await page.goto('/planifica-tu-viaje/');
  await rellenar(page);
  await page.getByRole('button', { name: 'Enviar mi viaje' }).click();
  await expect(page.locator('[data-error]')).toContainText('gastrotierrina@gmail.com');
  await expect(page.getByLabel('Nombre')).toHaveValue('Ana');
  await expect(page.getByRole('button', { name: 'Enviar mi viaje' })).toBeEnabled();
});

test('sin red muestra el mismo error', async ({ page }) => {
  await page.route(API, (r) => r.abort());
  await page.goto('/planifica-tu-viaje/');
  await rellenar(page);
  await page.getByRole('button', { name: 'Enviar mi viaje' }).click();
  await expect(page.locator('[data-error]')).toContainText('No se ha podido enviar');
});

test('si Web3Forms no responde, a los 15 s aparece el error y el botón vuelve', async ({ page }) => {
  await page.clock.install();
  await page.route(API, () => new Promise(() => {}));
  await page.goto('/planifica-tu-viaje/');
  await rellenar(page);
  await page.getByRole('button', { name: 'Enviar mi viaje' }).click();
  await expect(page.getByRole('button', { name: 'Enviando…' })).toBeDisabled();
  await page.clock.runFor(16_000);
  await expect(page.locator('[data-error]')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Enviar mi viaje' })).toBeEnabled();
});

test('sin JS el form apunta a Web3Forms con redirect a gracias', async ({ page }) => {
  await page.goto('/planifica-tu-viaje/');
  await expect(form(page)).toHaveAttribute('action', API);
  await expect(form(page)).toHaveAttribute('method', /post/i);
  await expect(form(page).locator('input[name="redirect"]')).toHaveValue('https://gastrotierrina.com/planifica-tu-viaje/gracias/');
  await expect(form(page).locator('input[name="access_key"]')).toHaveValue('clave-de-prueba');
});

test('gracias tiene noindex y no está en el sitemap', async ({ page, request }) => {
  await page.goto('/planifica-tu-viaje/gracias/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  const sitemap = await (await request.get('/sitemap-0.xml')).text();
  expect(sitemap).toContain('/planifica-tu-viaje/');
  expect(sitemap).not.toContain('/gracias/');
});

test('privacidad nombra a la responsable, a Web3Forms y el email', async ({ page }) => {
  await page.goto('/privacidad/');
  const main = page.locator('main');
  await expect(main).toContainText('Belén Álvarez Iglesias');
  await expect(main).toContainText('Web3Forms');
  await expect(main).toContainText('gastrotierrina@gmail.com');
  await expect(main).toContainText('AEPD');
  await expect(main).toContainText('Google');
  await expect(main).toContainText('fuera del Espacio Económico Europeo');
  await expect(main).not.toContainText('ni los cedo a nadie');
});

test('los gustos se marcan con el teclado', async ({ page }) => {
  await page.goto('/planifica-tu-viaje/');
  await page.getByLabel('Cultura').focus();
  await page.keyboard.press('Space');
  await expect(page.getByLabel('Cultura')).toBeChecked();
});

test('sin scroll horizontal a 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/planifica-tu-viaje/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
