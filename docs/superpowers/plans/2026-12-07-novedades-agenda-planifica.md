# Novedades, Agenda y Planifica tu viaje: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Añadir a gastrotierrina.com una franja de Novedades, una Agenda de eventos con fecha que caducan solos y una página «Te ayudo a planificar tu viaje» con formulario que llega a gastrotierrina@gmail.com.

**Architecture:** Dos colecciones nuevas (`novedades`, `eventos`) con esquemas Zod como las existentes. La lógica de fechas es pura (`src/lib/agenda.ts`, cadenas ISO `YYYY-MM-DD`, hoy en Europe/Madrid). La usan el build y un script de cliente, que reordena y oculta en el navegador. El formulario hace POST a Web3Forms y se mejora con `fetch`. Un GitHub Action diario dispara un Deploy Hook de Vercel.

**Tech Stack:** Astro 7.4 estático, TypeScript, `astro/zod`, Vitest, Playwright (con `page.clock`), Lighthouse CI, Web3Forms, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-07-novedades-agenda-planifica-design.md` (bocetos: `.superpowers/brainstorm/1699-1796668656/content/novedades-agenda-planifica.html`). Base del proyecto: `docs/superpowers/specs/2026-12-07-blog-gastrotierrina-design.md`.

## Global Constraints

- Todo el texto visible va en español. El servicio de viajes no menciona precio.
- Paleta y tipografías existentes (`src/styles/tokens.css`): mostaza `#D6A13A`, crema `#F3EADA`, granate `#6E1F28`, granate2 `#4A1219`; Bricolage (titulares), Hanken (texto), DM Mono (datos). La etiqueta GRATIS es verde `#2f6b3c` con texto blanco.
- «Hoy» es siempre la fecha civil en `Europe/Madrid`. Las fechas viajan como cadenas `YYYY-MM-DD`.
- Destino del formulario: **gastrotierrina@gmail.com**, con la clave en `PUBLIC_WEB3FORMS_KEY` (en `.env`, nunca en git).
- Responsable de privacidad: **Belén Álvarez Iglesias** (autónoma), contacto gastrotierrina@gmail.com.
- En la página de planifica se usa el logo (`src/assets/logo.png`); no hay foto.
- El build de pruebas usa `GT_CONTENIDO=./tests/fixtures/contenido` y `PUBLIC_WEB3FORMS_KEY=clave-de-prueba`.
- Las pruebas nunca envían emails reales: siempre se intercepta `https://api.web3forms.com/submit`.
- No se inventan precios ni horarios: lo que no esté confirmado en la fuente oficial no se publica.
- Lighthouse para móvil ≥ 0.9 en rendimiento, accesibilidad y SEO en todas las URL que se auditan.
- Sin dependencias nuevas de runtime.

## Review Focus

1. **Medianoche y zona horaria.** Quien visita a las 00:30 en Madrid (23:30 UTC del día anterior) tiene que ver «Hoy» con la fecha de Madrid, no con la UTC. → Prueba en la Tarea 1.
2. **Evento en curso de varios días** (la pista de hielo, del 4 dic al 31 ene). A mitad de rango está en «Hoy», no desaparece ni pasa a «Más adelante», y su entrada muestra el rango. → Pruebas en las Tareas 1 y 3.
3. **Envío del formulario fallido** (sin red o con 500 de Web3Forms). No se pierde lo escrito y aparece el email alternativo. → Prueba en la Tarea 5.
4. **Contenido de texto con `<`** en el título de un evento o de una noticia. El JSON-LD no puede romper el `<script>`. → Prueba en la Tarea 2.
5. **Sin ningún evento ni noticia vigente.** La portada no deja franjas vacías y `/agenda/` muestra el mensaje de vacío. → Prueba en las Tareas 3 y 4 (reloj fijado en 2100, cuando todo ha pasado).

---

### Task 1: Lógica de fechas (`src/lib/agenda.ts`)

**Files:**
- Create: `src/lib/agenda.ts`
- Test: `tests/unit/agenda.test.ts`

**Interfaces:**
- Produces:
  - `type Fechas = { inicio: string; fin: string } | { sueltas: string[] }`. Fechas ISO; un evento de un solo día tiene `fin === inicio`.
  - `type Grupo = 'hoy' | 'semana' | 'mes' | 'despues'`
  - `hoyEnMadrid(ahora: Date): string`
  - `ultimoDia(f: Fechas): string`
  - `proximoDia(f: Fechas, hoy: string): string | null`: null si ya pasó; en un rango en curso devuelve `hoy`.
  - `vigente(f: Fechas, hoy: string): boolean`
  - `grupo(f: Fechas, hoy: string): Grupo`: se llama solo con eventos vigentes. «Semana» va hasta el domingo de la semana actual (semanas de lunes a domingo).
  - `ordenarPorProximo<T>(xs: T[], fechas: (x: T) => Fechas, titulo: (x: T) => string, hoy: string): T[]`: solo los vigentes, ordenados por próximo día y luego por título con `localeCompare('es')`.
  - `etiquetaFecha(f: Fechas, hoy: string): { grande: string; peque: string }`:
    - un solo día o día suelto: `{ grande: '23', peque: 'mié' }` (abreviaturas `lun mar mié jue vie sáb dom`);
    - rango del mismo mes: `{ grande: '4–31', peque: 'dic' }`;
    - rango entre meses: `{ grande: '25–1', peque: 'dic–ene' }` (meses `ene feb mar abr may jun jul ago sep oct nov dic`);
    - sueltas: usa el próximo día.
  - `novedadesOrdenadas<T>(xs: T[], fecha: (x: T) => string, fijadaHasta: (x: T) => string | undefined, hoy: string): T[]`: primero las fijadas vigentes (`fijadaHasta >= hoy`), ordenadas por fecha descendente; después el resto, por fecha descendente.

- [ ] **Step 1: Escribir las pruebas que fallan** en `tests/unit/agenda.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { hoyEnMadrid, proximoDia, vigente, grupo, etiquetaFecha, ordenarPorProximo, novedadesOrdenadas, type Fechas } from '../../src/lib/agenda';

const dia = (d: string): Fechas => ({ inicio: d, fin: d });
const rango = (inicio: string, fin: string): Fechas => ({ inicio, fin });

describe('hoyEnMadrid', () => {
  it('a las 23:30 UTC del 31-dic ya es 1-ene en Madrid', () => expect(hoyEnMadrid(new Date('2026-12-31T23:30:00Z'))).toBe('2027-01-01'));
  it('en verano (UTC+2) a las 22:30 UTC ya es el día siguiente', () => expect(hoyEnMadrid(new Date('2027-07-14T22:30:00Z'))).toBe('2027-07-15'));
  it('a mediodía es el mismo día', () => expect(hoyEnMadrid(new Date('2026-12-07T12:00:00Z'))).toBe('2026-12-07'));
});

describe('vigencia', () => {
  it('un evento sigue vigente su último día', () => expect(vigente(dia('2026-12-23'), '2026-12-23')).toBe(true));
  it('deja de estarlo al día siguiente', () => expect(vigente(dia('2026-12-23'), '2026-12-24')).toBe(false));
  it('rango en curso: próximo día es hoy', () => expect(proximoDia(rango('2026-12-04', '2027-01-31'), '2026-12-20')).toBe('2026-12-20'));
  it('sueltas: salta al siguiente día suelto', () => expect(proximoDia({ sueltas: ['2026-12-07', '2026-12-12', '2026-12-19'] }, '2026-12-08')).toBe('2026-12-12'));
  it('sueltas pasadas: null', () => expect(proximoDia({ sueltas: ['2026-12-07'] }, '2026-12-08')).toBeNull());
});

describe('grupo (hoy = lunes 2026-12-07)', () => {
  const hoy = '2026-12-07';
  it('hoy', () => expect(grupo(dia('2026-12-07'), hoy)).toBe('hoy'));
  it('rango en curso → hoy', () => expect(grupo(rango('2026-12-04', '2027-01-31'), hoy)).toBe('hoy'));
  it('domingo de esta semana → semana', () => expect(grupo(dia('2026-12-13'), hoy)).toBe('semana'));
  it('lunes siguiente → mes', () => expect(grupo(dia('2026-12-14'), hoy)).toBe('mes'));
  it('mes siguiente → despues', () => expect(grupo(dia('2027-01-02'), hoy)).toBe('despues'));
  it('si hoy es domingo, el lunes ya no es "semana"', () => expect(grupo(dia('2026-12-14'), '2026-12-13')).toBe('mes'));
  it('fin de mes: semana gana a mes aunque cruce de mes', () => expect(grupo(dia('2027-01-03'), '2026-12-30')).toBe('semana'));
});

describe('etiquetaFecha', () => {
  it('un día', () => expect(etiquetaFecha(dia('2026-12-23'), '2026-12-07')).toEqual({ grande: '23', peque: 'mié' }));
  it('rango mismo mes', () => expect(etiquetaFecha(rango('2026-12-04', '2026-12-31'), '2026-12-07')).toEqual({ grande: '4–31', peque: 'dic' }));
  it('rango entre meses', () => expect(etiquetaFecha(rango('2026-12-25', '2027-01-01'), '2026-12-07')).toEqual({ grande: '25–1', peque: 'dic–ene' }));
  it('sueltas usa el próximo', () => expect(etiquetaFecha({ sueltas: ['2026-12-07', '2026-12-12'] }, '2026-12-08')).toEqual({ grande: '12', peque: 'sáb' }));
});

describe('ordenarPorProximo', () => {
  it('quita pasados y ordena por próximo día y título', () => {
    const xs = [
      { t: 'B', f: dia('2026-12-10') },
      { t: 'Pasado', f: dia('2026-12-01') },
      { t: 'A', f: dia('2026-12-10') },
      { t: 'Pista', f: rango('2026-12-04', '2027-01-31') },
    ];
    expect(ordenarPorProximo(xs, (x) => x.f, (x) => x.t, '2026-12-07').map((x) => x.t)).toEqual(['Pista', 'A', 'B']);
  });
});

describe('novedadesOrdenadas', () => {
  const xs = [
    { id: 'vieja', fecha: '2026-11-01' },
    { id: 'adviento', fecha: '2026-12-01', fijadaHasta: '2026-12-24' },
    { id: 'nueva', fecha: '2026-12-05' },
  ];
  const ord = (hoy: string) => novedadesOrdenadas(xs, (x) => x.fecha, (x) => x.fijadaHasta, hoy).map((x) => x.id);
  it('la fijada va primero mientras dura (incluido el último día)', () => expect(ord('2026-12-24')).toEqual(['adviento', 'nueva', 'vieja']));
  it('al caducar vuelve a su sitio por fecha', () => expect(ord('2026-12-25')).toEqual(['nueva', 'adviento', 'vieja']));
});
```

- [ ] **Step 2: Ejecutar y comprobar que falla.** Run: `npx vitest run tests/unit/agenda.test.ts`. Expected: FAIL (no existe el módulo).
- [ ] **Step 3: Implementar `src/lib/agenda.ts`** con las firmas de Interfaces. `hoyEnMadrid` usa `Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' })`, que devuelve `YYYY-MM-DD`. Las fechas se comparan como cadenas. El día de la semana se calcula con `new Date(iso + 'T12:00:00Z').getUTCDay()`. Fin de semana = hoy + (7 − díaISO) días, con lunes = 1 … domingo = 7. El módulo no importa nada de Astro, porque lo usa también el navegador.
- [ ] **Step 4: Ejecutar y comprobar que pasa.** Run: `npx vitest run tests/unit/agenda.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: lógica de fechas de la agenda y orden de novedades`.

---

### Task 2: Colecciones, esquemas, fixtures, datos y JSON-LD

**Files:**
- Modify: `src/lib/esquemas.ts` (añadir `esquemaNovedad`, `esquemaEvento`)
- Modify: `src/content.config.ts` (colecciones `novedades`, `eventos`)
- Modify: `src/lib/datos.ts` (`novedades()`, `eventos()`, `fechasDe()`)
- Modify: `src/lib/jsonld.ts` (`jsonLdNoticia`, `jsonLdAgenda`, `jsonLdServicio`)
- Modify: `src/layouts/Base.astro` (escapar `<` en el JSON-LD; nueva prop `noindex?: boolean` → `<meta name="robots" content="noindex">`)
- Create: `src/content/novedades/.gitkeep`, `src/content/eventos/.gitkeep`
- Create fixtures en `tests/fixtures/contenido/novedades/`: `adviento-prueba.md` (fecha 2099-06-01, `fijadaHasta: 2099-06-10`, sin portada), `noticia-nueva.md` (fecha 2099-06-05, portada `../img/prueba-v2_3.jpg`, `reel` de prueba, `fuente`), `noticia-vieja.md` (fecha 2099-05-01, portada).
- Create fixtures en `tests/fixtures/contenido/eventos/`:
  - `cena-velas.md`: 2099-06-23, `tipos: [cena, musica]`, precio "85 €", `sitio: pangea`, título con `<` → `Cena <b>con velas</b> & concierto`
  - `videomapping.md`: `sueltas` 2099-06-07, 2099-06-12, 2099-06-19; gratis; `tipos: [navidad]`
  - `pista-hielo.md`: 2099-06-01 → 2099-07-31; `tipos: [ninos, navidad]`
  - `magia-gala.md`: 2099-06-25 → 2099-07-01; `tipos: [magia]`
  - `concierto-hoy.md`: 2099-06-08; `tipos: [musica]`
  - `ya-pasado-en-cliente.md`: 2099-06-02; `tipos: [teatro]`
  - `provincia.md`: 2099-06-20; `zona: provincia`, `municipio: Valencia de Don Juan`, coords dentro de la provincia; `tipos: [feria]`
  - `borrador.md`: `borrador: true`
- Test: `tests/unit/esquemas.test.ts` (ampliar), `tests/unit/jsonld.test.ts` (ampliar)

**Interfaces:**
- Consumes: `Fechas` (Tarea 1), cajas de `zonas.ts`.
- Produces:
  - `esquemaNovedad(ctx)`: campos de la spec §4. `resumen` con un máximo de 200 caracteres. `portada` opcional. `fijadaHasta` y `fecha` se convierten a Date. `reel` es `urlInstagram` opcional. `fuente` es `{ texto, url }` opcional. `borrador` vale `false` por defecto.
  - `esquemaEvento(ctx)`: campos de la spec §4. En el YAML los días sueltos se llaman `fechas`.
    - **Mensajes de error exactos:**
      - `'Pon inicio (y fin) o fechas, no las dos cosas'`
      - `'fin es anterior a inicio'`
      - `'fechas debe ir en orden y sin repetir'`
      - `'Si es gratis, deja precio vacío'`
      - los mismos mensajes de coordenadas que `esquemaSitio`.
    - `tipos`: `z.array(z.enum(['cena','magia','musica','teatro','ninos','navidad','exposicion','deporte','fiesta','feria'])).min(1)`.
    - `enlace` y `fuente` son `z.url()`, obligatorios.
    - `sitio` se valida con `sitioExistente()` en `content.config.ts`, igual que las guías.
  - `TIPOS_EVENTO: Record<TipoEvento, string>` con las etiquetas visibles: `{ cena: 'Cenas', magia: 'Magia', musica: 'Música', teatro: 'Teatro', ninos: 'Niños', navidad: 'Navidad', exposicion: 'Exposiciones', deporte: 'Deporte', fiesta: 'Fiesta', feria: 'Ferias' }`. Se exporta desde `esquemas.ts`.
  - En `datos.ts`:
    - `fechasDe(e: CollectionEntry<'eventos'>): Fechas`: convierte las Date a ISO con `.toISOString().slice(0,10)`. Si no hay `fin`, `fin` es igual a `inicio`.
    - `eventos(hoy = hoyEnMadrid(new Date()))`: devuelve los publicados, vigentes y ordenados con `ordenarPorProximo`.
    - `novedades(hoy = hoyEnMadrid(new Date()))`: devuelve las publicadas, ordenadas con `novedadesOrdenadas`.
  - En `jsonld.ts`:
    - `jsonLdNoticia(n: { titulo; resumen; fecha: Date }, url, imagen): object`: `@type: 'BlogPosting'` con headline, description, datePublished, image, url y author (Organization Gastrotierrina).
    - `jsonLdAgenda(items: { titulo; inicio: string; fin: string; lugar; municipio; gratis: boolean; enlace: string; url: string }[]): object`: un `ItemList` de `Event` con `eventStatus: 'https://schema.org/EventScheduled'`, `eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode'`, `location` (`Place` con `PostalAddress`, addressLocality = municipio, addressRegion León, addressCountry ES), `isAccessibleForFree` y `offers: { '@type': 'Offer', url: enlace }`. Para los días sueltos, `inicio` es el próximo día y `fin` el último.
    - `jsonLdServicio(url): object`: `@type: 'Service'`, name "Te ayudo a planificar tu viaje", provider Gastrotierrina, `areaServed: ['León', 'Cualquier destino']`.

- [ ] **Step 1: Pruebas que fallan.** En `esquemas.test.ts`, con `eventoBase` = `cena-velas` sin `sitio`:
  - `acepta un evento válido`.
  - `rechaza inicio y fechas a la vez`: el mensaje contiene `no las dos cosas`.
  - `rechaza fin < inicio`: el mensaje contiene `fin es anterior a inicio`.
  - `rechaza fechas desordenadas`.
  - `rechaza gratis con precio`.
  - `rechaza coords de capital fuera de León capital`: el mensaje contiene `fuera de León capital`.
  - `exige enlace y fuente`.
  - `rechaza tipos vacíos`.
  - Para `esquemaNovedad`:
    - `acepta una novedad sin portada`;
    - `rechaza un resumen de 201 caracteres`;
    - `rechaza reel que no es de instagram`.

  En `jsonld.test.ts`:
  - `jsonLdAgenda` da un `Event` con `startDate` `2099-06-23` y `isAccessibleForFree` false.
  - `jsonLdNoticia` da `@type` `BlogPosting`.
- [ ] **Step 2: Ejecutar.** Run: `npx vitest run tests/unit`. Expected: FAIL en las pruebas nuevas.
- [ ] **Step 3: Implementar** los esquemas, `TIPOS_EVENTO`, las colecciones (`novedades` y `eventos` con glob loader, `generateId` e `image()` como en las demás), las funciones de `datos.ts` y las de `jsonld.ts`. En `Base.astro`:
  - el JSON-LD se serializa con `JSON.stringify(jsonLd).replaceAll('<', '\\u003c')`;
  - la prop `noindex` añade `<meta name="robots" content="noindex">`.
- [ ] **Step 4: Ejecutar.** Run: `npx vitest run tests/unit` → PASS. Run: `GT_CONTENIDO=./tests/fixtures/contenido npx astro check` → 0 errores. Run: `GT_CONTENIDO=./tests/fixtures/contenido npx astro build` → OK.
- [ ] **Step 5: Comprobar que el build rompe con una referencia mala.** Cambiar temporalmente `sitio: pangea` por `sitio: no-existe` en el fixture. Run: build. Expected: falla con «No existe ninguna ficha». Deshacer el cambio.
- [ ] **Step 6: Commit** `feat: colecciones de novedades y eventos con esquema, datos y JSON-LD`.

---

### Task 3: Página `/agenda/`, entrada de evento y script de cliente

**Files:**
- Create: `src/components/EntradaEvento.astro`
- Create: `src/pages/agenda/index.astro`
- Create: `src/scripts/agenda.ts`
- Modify: `src/components/Header.astro` (enlace «Agenda» entre Planes y Viajes)
- Modify: `lighthouserc.json` (añadir `http://localhost/agenda/`)
- Modify: `playwright.config.ts` (`env` añade `PUBLIC_WEB3FORMS_KEY: 'clave-de-prueba'`)
- Modify: `scripts/verificar.mjs` (lo mismo en `fx`)
- Modify: `tests/e2e/base.spec.ts` (la cabecera incluye «Agenda»)
- Test: `tests/e2e/agenda.spec.ts`

**Interfaces:**
- Consumes: `eventos()`, `fechasDe()`, `TIPOS_EVENTO`, `jsonLdAgenda`, `rutaSitio`, `grupo`, `etiquetaFecha`, `vigente` y `hoyEnMadrid`.
- Produces:
  - `<EntradaEvento evento={CollectionEntry<'eventos'>} hoy={string} />`. Es un `<article data-evento data-fechas='{JSON de Fechas}' data-tipos="cena musica" data-zona="capital">` con:
    - talón granate `[data-dia-grande]` / `[data-dia-peque]`;
    - título (`h3`), lugar · hora y el cuerpo (si lo hay);
    - etiqueta de precio o `GRATIS`;
    - enlaces «Entradas / más info» (`enlace`, `rel="noopener"`) y «Ver ficha» (si hay `sitio`).

    Se usa también en la portada (Tarea 4).
  - `src/scripts/agenda.ts` exporta:
    - `actualizarEntradas(raiz: ParentNode, hoy: string): HTMLElement[]`: oculta (`hidden`) las entradas no vigentes, reescribe la etiqueta de fecha y devuelve las vigentes en orden;
    - `iniciarAgenda()`: en `/agenda/`, recoloca cada entrada vigente en su `[data-grupo="hoy|semana|mes|despues"]`, ordena dentro del grupo, oculta los grupos vacíos, muestra `[data-vacio]` si no queda ninguna y aplica los filtros.
  - Filtros en la URL: `?tipo=<clave>` (un tipo a la vez) y `?zona=provincia`. Los chips son `button[data-tipo]` y `button[data-zona]` con `aria-pressed`.

- [ ] **Step 1: Pruebas e2e que fallan** en `tests/e2e/agenda.spec.ts`. Cada test fija la fecha con `await page.clock.setFixedTime(new Date('2099-06-08T10:00:00+02:00'))` antes de `page.goto`.
  - `agrupa en Hoy, Esta semana, Este mes y Más adelante`:
    - el grupo hoy contiene «Concierto de hoy» y «Pista de hielo»;
    - semana contiene «Videomapping» (12 jun);
    - mes contiene «Cena» y «Provincia»;
    - despues no existe o está oculto, porque la gala empieza el 25 jun y cae en «mes».
  - `oculta lo que ya pasó según la fecha del visitante`: «ya-pasado-en-cliente» (2 jun) no se ve.
  - `el día suelto muestra el próximo`: la entrada del videomapping enseña `12` / `vie` (2099-06-08 es lunes; 2099-06-12, viernes).
  - `el rango muestra 1–31 / jun–jul` en la pista de hielo.
  - `filtrar por Magia deja solo la gala y pone ?tipo=magia en la URL`.
  - `filtrar Provincia deja solo el de Valencia de Don Juan`.
  - `no muestra borradores`.
  - `la cena enlaza a su ficha` (`/donde-comer/pangea/`).
  - `el título con < se muestra literal y el JSON-LD es válido`: `JSON.parse` del `script[type="application/ld+json"]` no falla y contiene `Event`.
  - `sin eventos vigentes muestra el mensaje de vacío`: con el reloj en `2100-01-01`, `[data-vacio]` es visible y contiene «síguenos en Instagram».
  - `la cabecera enlaza a Agenda con aria-current`.
- [ ] **Step 2: Ejecutar.** Run: `npx playwright test tests/e2e/agenda.spec.ts`. Expected: FAIL (404).
- [ ] **Step 3: Implementar.**
  - `agenda/index.astro`:
    - hace de servidor la misma agrupación que el cliente, con `hoy` del build, para que funcione sin JavaScript;
    - cabecera mostaza «Qué hacer *en León*» (el estilo de `h1` de las secciones);
    - chips de tipos (solo los que tengan algún evento) y «Provincia»;
    - 4 secciones con un `h2` en mono («Hoy · lun 8 jun», «Esta semana», «Este mes», «Más adelante»);
    - nota final «Confirma horarios en la web de cada evento».
  - Mensaje de vacío exacto: `Ahora mismo no tenemos planes apuntados; síguenos en Instagram`, con enlace a `https://www.instagram.com/gastrotierrina/`.
  - Description: `Agenda de planes y eventos en León y su provincia: cenas, conciertos, magia, Navidad y planes con niños, actualizada por Gastrotierrina.`
  - El script se carga con `<script>import { iniciarAgenda } from '../../scripts/agenda'; iniciarAgenda();</script>`.
  - Estilos según los bocetos: entrada con borde granate2, talón granate con borde derecho discontinuo crema y fondo `#fff8ec`.
- [ ] **Step 4: Ejecutar.** Run: `npx playwright test tests/e2e/agenda.spec.ts tests/e2e/base.spec.ts` → PASS.
- [ ] **Step 5: Commit** `feat: página de agenda con eventos que caducan solos y filtros`.

---

### Task 4: Novedades (listado, noticia) y nueva portada

**Files:**
- Create: `src/components/TarjetaNovedad.astro`
- Create: `src/components/BloquePlanifica.astro`
- Create: `src/pages/novedades/index.astro`
- Create: `src/pages/novedades/[slug].astro`
- Create: `src/scripts/portada.ts`
- Modify: `src/pages/index.astro`
- Modify: `src/components/Footer.astro` (enlaces a Novedades, Te ayudo a planificar tu viaje y Privacidad)
- Modify: `src/pages/viajes/[slug].astro` (tras los consejos, bloque «¿Te apetece ir? Te ayudo a planificarlo →» a `/planifica-tu-viaje/`)
- Modify: `lighthouserc.json` (añadir `http://localhost/novedades/noticia-nueva/`)
- Test: `tests/e2e/novedades.spec.ts`

**Interfaces:**
- Consumes: `novedades()`, `eventos()`, `novedadesOrdenadas`, `hoyEnMadrid`, `<EntradaEvento>`, `actualizarEntradas` (Tarea 3), `jsonLdNoticia`, `ReelFachada`.
- Produces:
  - `<TarjetaNovedad n={CollectionEntry<'novedades'>} />`: un `<a data-novedad data-fecha="YYYY-MM-DD" data-fijada-hasta="YYYY-MM-DD|">`. Sin portada, es una tarjeta tipográfica (título grande sobre crema). Si es una fijada vigente, lleva la etiqueta `📌 Hasta el 24 dic` (`[data-fijada]`).
  - `<BloquePlanifica />`: tarjeta granate con el sello «Graduada en Turismo», el `h2` «Te ayudo a *planificar* tu viaje», el texto «Vengas a León o te vayas de vacaciones, te preparo un plan a tu medida: dónde comer, qué ver y cómo organizarte.» y el botón «Cuéntame tu viaje →» a `/planifica-tu-viaje/`.
  - `src/scripts/portada.ts` → `iniciarPortada()`:
    - reordena los `[data-novedad]` con `novedadesOrdenadas` y oculta `[data-fijada]` si ha caducado. La primera tarjeta es la grande por CSS (`:first-child`), así que basta con mover nodos;
    - en la franja «Esta semana en León» llama a `actualizarEntradas` y deja visibles solo las 4 primeras vigentes;
    - oculta la franja entera si no queda ninguna.

- [ ] **Step 1: Pruebas e2e que fallan** (`tests/e2e/novedades.spec.ts`, con el reloj fijado en `2099-06-08T10:00:00+02:00` salvo que se diga otra cosa):
  - `la portada empieza por Novedades`:
    - el primer `h2` de `main` es «Novedades»;
    - la primera tarjeta es «adviento-prueba» con `📌 Hasta el 10 jun`;
    - hay un único `h1`.
  - `al caducar la fijada, la primera es la más nueva`: con el reloj en `2099-06-11`, la primera tarjeta es «noticia-nueva» y no se ve ningún 📌.
  - `Esta semana en León muestra como mucho 4 entradas vigentes y enlaza a /agenda/`.
  - `la portada muestra el bloque de planifica con enlace a /planifica-tu-viaje/`.
  - `sin novedades ni eventos vigentes no hay franjas vacías`: con el reloj en `2100-01-01`, la franja de eventos está oculta. Las novedades siguen, porque no caducan.
  - `/novedades/ lista las 3 noticias y no los borradores`.
  - `la noticia tiene título, fecha, fuente con enlace y JSON-LD BlogPosting`.
  - `la noticia sin portada usa la imagen por defecto en og:image`.
  - `la página de viaje enlaza a planifica`.
  - `el pie enlaza a Novedades, Planifica y Privacidad`.
  - `sin scroll horizontal a 360 px en la portada nueva`.
- [ ] **Step 2: Ejecutar.** Run: `npx playwright test tests/e2e/novedades.spec.ts`. Expected: FAIL.
- [ ] **Step 3: Implementar.**
  - Orden de la portada:
    1. franja mostaza Novedades (`section` con `h2` «Novedades» y 3 tarjetas máximo + «Todas las novedades →»);
    2. el `h1` y la entradilla actuales;
    3. «Esta semana en León» (hasta 12 `<EntradaEvento>` pre-renderizadas; el servidor muestra las 4 primeras y oculta el resto) + «Ver toda la agenda →»;
    4. `<BloquePlanifica />`;
    5. «Lo último», el último viaje e Instagram, como ahora.
  - Las secciones sin datos no se renderizan.
  - Noticia `[slug]`:
    - ruta de navegación;
    - sello de fecha (`7 DIC 2026`) y título `h1` (clase `.titular`);
    - portada (si la hay), `ReelFachada` (si hay reel) y cuerpo;
    - «Fuente: <a>texto</a>» si la hay.

    Description = resumen. OG = portada o `og-default.jpg`.
- [ ] **Step 4: Ejecutar.** Run: `npx playwright test` (todo el e2e). Expected: PASS, también las pruebas antiguas de la home.
- [ ] **Step 5: Commit** `feat: novedades y portada con agenda de la semana y bloque de planifica`.

---

### Task 5: «Te ayudo a planificar tu viaje», gracias y privacidad

**Files:**
- Create: `src/pages/planifica-tu-viaje/index.astro`
- Create: `src/pages/planifica-tu-viaje/gracias.astro`
- Create: `src/pages/privacidad.astro`
- Create: `src/scripts/planifica.ts`
- Modify: `astro.config.mjs` (el filtro del sitemap excluye también `/gracias/`)
- Modify: `lighthouserc.json` (añadir `http://localhost/planifica-tu-viaje/`)
- Test: `tests/e2e/planifica.spec.ts`

**Interfaces:**
- Consumes: `jsonLdServicio`, `logo.png` y `Base` (prop `noindex`).
- Produces:
  - Un formulario `<form data-planifica method="POST" action="https://api.web3forms.com/submit">` con estos campos:
    - **Visibles:** `tipo` (radio `leon` / `fuera`), `destino`, `nombre`, `email`, `fechas`, `personas` (number 1–20), `gustos` (checkbox, varios, valores = etiquetas), `presupuesto`, `mensaje` (maxlength 2000) y `privacidad` (checkbox required).
    - **Ocultos:** `access_key`, `subject`, `from_name` = `Web Gastrotierrina`, `replyto`, `redirect` = `https://gastrotierrina.com/planifica-tu-viaje/gracias/` y `botcheck` (checkbox oculto con `class="visually-hidden"`, `tabindex="-1"`, `autocomplete="off"`).
  - `src/scripts/planifica.ts` → `iniciarPlanifica()`:
    - muestra el campo destino (y lo hace `required`) solo con `tipo=fuera`;
    - sustituye los mensajes nativos por textos en español con `setCustomValidity`;
    - rellena `subject` = `Nueva solicitud de viaje: {nombre} · {León | destino}` y `replyto` = email;
    - envía con `fetch` (FormData, `Accept: application/json`);
    - mientras envía, el botón queda desactivado con el texto «Enviando…»;
    - si sale bien (`json.success === true`), sustituye el formulario por `[data-ok]`: «¡Recibido! Te escribo a {email} en unos días.»;
    - si falla (red, status ≠ 200 o success false), muestra `[data-error]`: «No se ha podido enviar. Escríbeme a gastrotierrina@gmail.com» y conserva lo escrito.
  - Mensajes de validación exactos:
    - nombre: `Dime cómo te llamas`
    - email: `Necesito un email válido para responderte`
    - destino: `¿A dónde te vas?`
    - privacidad: `Tienes que aceptar la política de privacidad`
  - Sin clave (`import.meta.env.PUBLIC_WEB3FORMS_KEY` vacía): en lugar del `<form>` se pinta `<p data-sin-formulario>` con un `mailto:gastrotierrina@gmail.com`.

- [ ] **Step 1: Pruebas e2e que fallan** (`tests/e2e/planifica.spec.ts`; todas interceptan con `page.route('https://api.web3forms.com/submit', …)`):
  - `presenta el servicio en primera persona`: contiene «graduada en Turismo» y el logo. No contiene «€» ni «precio».
  - `destino aparece solo con "Me voy de viaje" y pasa a ser obligatorio`.
  - `valida en español`: al enviar vacío, `validationMessage` del nombre es `Dime cómo te llamas`; con un email mal escrito, `Necesito un email válido para responderte`; sin marcar privacidad, `Tienes que aceptar la política de privacidad`. No se hace ninguna petición.
  - `envío correcto`: la ruta responde `{ success: true }`. La petición lleva `access_key=clave-de-prueba`, `replyto=ana@example.com`, `subject` «Nueva solicitud de viaje: Ana · Oporto», `gustos` con los dos marcados y `botcheck` vacío. Se ve «¡Recibido! Te escribo a ana@example.com».
  - `envío fallido conserva los datos`: la ruta responde 500. Se ve el error con gastrotierrina@gmail.com, el campo nombre sigue con «Ana» y el botón vuelve a estar activo.
  - `sin red`: `route.abort()` produce el mismo error.
  - `sin JS el form apunta a Web3Forms con redirect a gracias`: comprueba `action`, `method` y el valor de `redirect`.
  - `gracias tiene noindex y no está en el sitemap`.
  - `privacidad nombra a Belén Álvarez Iglesias, Web3Forms y el email de contacto`.
  - `el formulario funciona con teclado`: Tab llega a todos los campos y Espacio marca los gustos.
- [ ] **Step 2: Ejecutar.** Run: `npx playwright test tests/e2e/planifica.spec.ts`. Expected: FAIL.
- [ ] **Step 3: Implementar.**
  - Página planifica:
    - cabecera granate con `h1` «Te ayudo a planificar *tu viaje*» (la segunda parte en mostaza) y este texto exacto: «Soy graduada en Turismo y me encanta organizar viajes. Cuéntame qué te gusta y te preparo un plan a tu medida, tanto si vienes a León como si te vas de vacaciones.»;
    - logo redondo con «Gastrotierrina · Graduada en Turismo · Foodie leonesa»;
    - formulario según el boceto (el selector de dos opciones son radios con apariencia de botón, y los gustos son checkboxes con apariencia de chip, con foco visible);
    - JSON-LD `jsonLdServicio`.
    - Title: `Te ayudo a planificar tu viaje · Gastrotierrina`. Description: `Graduada en Turismo: te ayudo a planificar tu viaje a León o a cualquier destino según tus gustos. Cuéntame tu viaje.`
    - Gustos: Comer bien, Cultura, Naturaleza, Con niños, Fiesta, Relax, Escapada romántica.
  - `gracias.astro` (`noindex`): «¡Recibido! Te contesto en unos días a tu email.» + volver a la portada.
  - `privacidad.astro`, con los puntos de la spec §6:
    - responsable: Belén Álvarez Iglesias, autónoma, gastrotierrina@gmail.com;
    - finalidad, base legal (consentimiento) y encargado (Web3Forms);
    - conservación: máximo 12 meses;
    - derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad por email, y reclamación ante la AEPD (aepd.es);
    - nota sobre los Reels de Instagram.
- [ ] **Step 4: Ejecutar.** Run: `npx playwright test` → PASS. Run: `npx linkinator dist --config linkinator.config.json` (tras build con fixtures) → 0 enlaces rotos.
- [ ] **Step 5: Commit** `feat: página "Te ayudo a planificar tu viaje" con formulario Web3Forms y privacidad`.

---

### Task 6: Build diario

**Files:**
- Create: `.github/workflows/build-diario.yml`

**Interfaces:**
- Consumes: el secreto `VERCEL_DEPLOY_HOOK` (lo crea la dueña más adelante).
- Produces: un workflow `Build diario` con:
  - `on: schedule: - cron: '0 4 * * *'` (04:00 UTC = 05:00 en invierno, 06:00 en verano; vale para los dos) y `workflow_dispatch`;
  - un único job que, si `secrets.VERCEL_DEPLOY_HOOK` está vacío, escribe `::notice::Falta el secreto VERCEL_DEPLOY_HOOK; no se reconstruye` y sale con 0;
  - si existe, hace `curl -fsS -X POST "$HOOK"`, pasando el hook por `env`, nunca interpolado en el script.

- [ ] **Step 1: Escribir el workflow.**
- [ ] **Step 2: Validar la sintaxis.** Run: `npx --yes @action-validator/cli .github/workflows/build-diario.yml`. Si no se puede descargar, se valida el YAML con `node -e "require('yaml')"` o se revisa a mano. Expected: sin errores.
- [ ] **Step 3: Commit** `ci: reconstrucción diaria para retirar eventos pasados`.

---

### Task 7: Contenido inicial real

**Files:**
- Create: `src/content/novedades/calendario-adviento-2026.md`, `src/content/novedades/planes-navidad-leon-2026.md`
- Create: `src/content/eventos/*.md` (unos 15, desde `docs/investigacion/agenda-navidad-2026.md`)

**Interfaces:**
- Consumes: los esquemas de la Tarea 2.

- [ ] **Step 1: Verificar cada evento en su fuente oficial antes de escribirlo.** Fuentes: leon.es, auditorioleon.com, la reserva del Hotel Real Colegiata, ponferrada.org y leonvivelamagia. Se apunta en `fuente:` la URL oficial consultada. Lo que no se pueda confirmar (precio de la pista de hielo, hora de la Cabalgata) se deja fuera del campo correspondiente: hora `"Por confirmar"` solo si el evento en sí está confirmado; si no, el evento no se publica.
- [ ] **Step 2: Escribir los eventos.** Las coordenadas son las del lugar real: Real Colegiata ~[42.6006, -5.5713], Catedral ~[42.5994, -5.5669], Auditorio ~[42.6010, -5.5836]; se comprueban en OSM. El videomapping usa `fechas` con sus días sueltos.
- [ ] **Step 3: Escribir las dos novedades.**
  - **Adviento:** 24 sorteos en los días previos a Navidad con comercios y establecimientos de León; se participa en el Instagram @gastrotierrina; `fijadaHasta: 2026-12-24`; sin portada hasta que llegue la exportación.
  - **Planes de Navidad en León 2026:** resumen de lo más destacado con enlace a `/agenda/`.

  Las dos se escriben en la voz de la marca, sin muletillas de IA, y se pasan por la skill avoid-ai-writing.
- [ ] **Step 4: Build real.** Run: `npx astro build` (sin `GT_CONTENIDO`). Expected: OK; `/agenda/` y la portada muestran el contenido; ningún error de esquema.
- [ ] **Step 5: Commit** `content: primeras novedades y eventos de Navidad 2026`.

---

### Task 8: Verificación completa

- [ ] **Step 1:** Run: `npm run verificar`. Expected: `✔ Todo en verde`: astro check con 0 errores, Vitest PASS, linkinator 0 rotos, Lighthouse ≥ 0.9 en todas las URL (incluidas `/agenda/`, `/planifica-tu-viaje/` y la noticia), Playwright PASS y build real OK.
- [ ] **Step 2:** Capturas a 390 px de `/`, `/agenda/` y `/planifica-tu-viaje/` (`npm run capturas` o Playwright), comparadas con el boceto aprobado.
- [ ] **Step 3:** Revisión final de la rama por un revisor independiente (modelo más capaz) contra la spec. Se corrigen los hallazgos con una prueba que falle primero.
- [ ] **Step 4:** Commit de las correcciones y push a `origin/main`, con la confirmación previa de la dueña.
