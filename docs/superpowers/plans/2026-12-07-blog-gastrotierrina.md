# Blog de Gastrotierrina: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Blog estático de Gastrotierrina (Dónde comer, Planes, Guías, Viajes) con mapa, filtros y Reels, publicado en Vercel y con contenido importado de Instagram.

**Architecture:** Astro genera todas las páginas en el build, a partir de colecciones de contenido en Markdown validadas con Zod. Solo dos "islas" de JS en el cliente: el mapa (Leaflet), con los filtros sincronizados con la lista, y la fachada de los Reels. La lógica pura (filtros, JSON-LD, inventario de Instagram) vive en módulos TS y se prueba con Vitest. Las páginas se prueban con Playwright sobre el build.

**Tech Stack:** Astro (última estable), TypeScript estricto, Zod (`astro:content`), Leaflet + OpenStreetMap, `astro:assets`, `@astrojs/sitemap`, Vitest, Playwright, Lighthouse CI (`@lhci/cli`), linkinator, Node ≥ 20, npm.

**Spec:** `docs/superpowers/specs/2026-12-07-blog-gastrotierrina-design.md`

## Global Constraints

- Idioma de la web y de los mensajes de commit: español. Atributo `lang="es"`.
- Paleta (tokens CSS en `src/styles/tokens.css`): `--mostaza:#D6A13A`, `--crema:#F3EADA`, `--granate:#6E1F28`, `--granate2:#4A1219`, `--papel:#EFE4CF`.
- Tipografías alojadas en la propia web (`@fontsource-variable/bricolage-grotesque`, `@fontsource-variable/hanken-grotesk`, `@fontsource/dm-mono`): titulares en Bricolage 800 y mayúsculas; texto en Hanken; datos, migas y sellos en DM Mono.
- Referencia visual obligatoria: `.superpowers/brainstorm/*/content/estilo-b-mapa.html` (layout "mapa en tarjeta") y `ficha-y-viaje.html`. El mapa usa el estilo "papel" (punteado, chinchetas granate y mostaza, polaroids).
- URLs: `/donde-comer/<slug>/`, `/planes/<slug>/`, `/guias/<slug>/`, `/viajes/<slug>/`, `/sobre-nosotros/`. Barra final siempre (`trailingSlash: 'always'`).
- Sin servidor: `output: 'static'`. Sin claves de API.
- El build falla si una ficha no tiene `direccion`, `coords` o `zona`, o si una guía referencia un slug que no existe.
- Datos que no aparecen en la fuente (horario, precio) nunca se inventan: el campo se omite o lleva `porConfirmar: true`.
- Lighthouse en móvil: 90 o más en rendimiento, accesibilidad y SEO, para `/`, una ficha y un viaje.
- `instagram-export/` nunca se versiona (ya está en `.gitignore`).

## Review Focus

1. **Filtros sin resultados**: un filtro que no coincide con nada → mensaje "No hay sitios con estos filtros" y botón para quitarlos; el mapa sigue visible y sin chinchetas (Task 4).
2. **Coordenadas mal puestas** (lat y lng invertidas, o el valor de otro sitio): el esquema rechaza lat fuera de [-90, 90] o lng fuera de [-180, 180]; además, `zona: capital` exige que el punto caiga en la caja de León capital (Task 2).
3. **Texto de Instagram con caracteres rotos**: la exportación JSON de Meta codifica el UTF-8 como latin-1 escapado ("cafeterÃ­a") → el inventario tiene que mostrar "cafetería" y los emojis bien (Task 9).
4. **Ficha sin Reel o sin horario**: la página se construye sin hueco vacío ni "undefined"; el bloque de datos solo muestra los campos que existen (Task 5).
5. **Nombres largos y slugs con tildes o ñ** ("Mesón El Buen Yantar de Valdevimbre", "Peñalba"): el título no desborda a 360 px y el slug se genera sin tildes (`penalba`) (Tasks 2 y 5).

---

### Task 1: Esqueleto Astro, estilo base y layout

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`
- Create: `src/styles/tokens.css`, `src/styles/global.css`
- Create: `src/layouts/Base.astro`, `src/components/Header.astro`, `src/components/Footer.astro`, `src/pages/index.astro` (provisional)
- Test: `tests/e2e/base.spec.ts`

**Interfaces:**
- Produces: `Base.astro` con props `{ title: string; description: string; image?: ImageMetadata | string; jsonLd?: object; canonical?: string }`. Clases CSS globales reutilizables: `.chip`, `.chip--outline`, `.stamp`, `.tag-precio`, `.card`, `.titular` (Bricolage 800, mayúsculas, `letter-spacing:-.045em`, `line-height:.88`).

- [ ] **Step 1:** `npm create astro@latest . -- --template minimal --typescript strict --no-git --install`. Instalar `vitest @playwright/test linkinator @lhci/cli` (dev) y las tres fuentes de fontsource. `astro.config.mjs`: `site: 'https://gastrotierrina.com'`, `trailingSlash: 'always'`, `output: 'static'`.
- [ ] **Step 2: Test que falla** `tests/e2e/base.spec.ts`: la home responde 200; `html[lang="es"]`; la cabecera contiene el texto `gastrotierrina` y los enlaces "Dónde comer", "Planes" y "Viajes"; el `background-color` calculado del header es `rgb(214, 161, 58)`; a 360 px de ancho, `document.documentElement.scrollWidth <= 360`.
- [ ] **Step 3:** `npx playwright test tests/e2e/base.spec.ts` → FAIL. `playwright.config.ts` usa `webServer: { command: 'npm run build && npm run preview', port: 4321 }`.
- [ ] **Step 4:** Implementar tokens, global.css (fuentes, clases de arriba, fondo crema), Header (barra mostaza, logo en texto, menú hamburguesa en móvil y enlaces en línea a partir de 900 px) y Footer (enlace a Instagram @gastrotierrina y "Sobre nosotros").
- [ ] **Step 5:** El test pasa. Scripts en `package.json`: `test` (vitest run), `e2e` (playwright test), `check` (astro check).
- [ ] **Step 6:** Commit `feat: esqueleto Astro con estilo base`.

### Task 2: Colecciones de contenido y esquemas

**Files:**
- Create: `src/content.config.ts`, `src/lib/zonas.ts`, `src/lib/slug.ts`
- Create (contenido de prueba, se borra en la Task 10): `src/content/sitios/{ney,pangea,la-tosta-rica,romita}.md`, `src/content/guias/desayunos-leon.md`, `src/content/viajes/torre-paladium.md`, imágenes en `src/assets/contenido/` (usar los `v*_*.jpg` de `.superpowers/brainstorm/*/content/`)
- Test: `tests/unit/esquemas.test.ts`, `tests/unit/slug.test.ts`

**Interfaces:**
- Produces:
  - Colección `sitios`: `{ nombre: string; seccion: 'comer'|'plan'; zona: 'capital'|'provincia'; lugar: string; tipo: string; precio: 1|2|3|4; direccion: string; coords: [number, number]; horario?: string; pedir?: string[]; reel?: string (URL instagram.com); portada: ImageMetadata; volveriamos: boolean; fecha: Date; instagram?: string; porConfirmar?: ('horario'|'precio')[] }`
  - Colección `guias`: `{ titulo: string; seccion: 'comer'|'plan'; sitios: reference('sitios')[] (mín. 2); portada: ImageMetadata; fecha: Date; descripcion: string }`
  - Colección `viajes`: `{ destino: string; fecha: Date; duracion: string; video?: string; portada: ImageMetadata; descripcion: string; recomendaciones: { nombre: string; categoria: 'comer'|'ver'|'dormir'; coords: [number, number]; nota: string; foto?: ImageMetadata }[] (mín. 1); consejos: string[] }`
  - `src/lib/zonas.ts`: `export const CAJA_LEON_CAPITAL = { latMin: 42.55, latMax: 42.64, lngMin: -5.62, lngMax: -5.52 }` y `dentroDeCaja(coords: [number, number], caja): boolean`.
  - `src/lib/slug.ts`: `slugify(texto: string): string` (sin tildes, ñ→n, minúsculas, guiones).
  - Los esquemas se exportan también como `esquemaSitio`, `esquemaGuia` y `esquemaViaje` (funciones que reciben `{ image }`) para poder probarlos.

- [ ] **Step 1: Tests que fallan** (`esquemas.test.ts`, con un helper `image` falso): un sitio válido pasa; sin `direccion` → error en `direccion`; `coords: [-5.57, 42.6]` (invertidas) → error; `zona:'capital'` con `coords:[42.45,-6.06]` (Astorga) → error "fuera de León capital"; `precio: 5` → error; `reel: 'https://youtube.com/x'` → error; viaje sin recomendaciones → error. `slug.test.ts`: `slugify('Peñalba de Santiago') === 'penalba-de-santiago'`, `slugify('Mesón  El Ñandú!') === 'meson-el-nandu'`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar con `glob()` loader de `astro/loaders`, la validación de caja con `.superRefine` y `reference('sitios')` en las guías.
- [ ] **Step 4:** `npm test` → PASS. Escribir el contenido de prueba (textos de relleno que ponen "Texto de prueba") y comprobar que `npm run build` pasa. Cambiar a mano un slug de la guía por `no-existe` → el build falla; deshacer el cambio.
- [ ] **Step 5:** Commit `feat: colecciones de contenido con validación`.

### Task 3: Lógica de filtros

**Files:**
- Create: `src/lib/filtros.ts`
- Test: `tests/unit/filtros.test.ts`

**Interfaces:**
- Produces: `type SitioLigero = { slug: string; nombre: string; seccion: 'comer'|'plan'; zona: 'capital'|'provincia'; lugar: string; tipo: string; precio: 1|2|3|4; coords: [number, number]; portada: string; volveriamos: boolean }`; `type Filtros = { zona?: 'capital'|'provincia'; lugar?: string; tipo?: string; precio?: number[] }`; `filtrar(sitios: SitioLigero[], f: Filtros): SitioLigero[]`; `opciones(sitios: SitioLigero[], f: Filtros): { lugares: string[]; tipos: string[]; precios: number[] }` (solo las opciones que tienen resultados, ordenadas alfabéticamente o de menor a mayor); `filtrosDesdeURL(params: URLSearchParams): Filtros` y `filtrosAURL(f: Filtros): string`, con las claves `zona`, `lugar`, `tipo` y `precio` (esta última, valores separados por comas).

- [ ] **Step 1: Tests que fallan:** con 4 sitios de prueba, `filtrar` por zona, por tipo y por `precio:[1,2]`; filtros combinados; `{}` devuelve todos; filtros sin coincidencias devuelven `[]`; `lugar` solo se aplica si coincide con la zona; `opciones` con `zona:'capital'` no incluye pueblos; ida y vuelta `filtrosDesdeURL(new URLSearchParams(filtrosAURL(f)))` igual a `f`; un `precio=abc` en la URL se ignora.
- [ ] **Step 2:** FAIL → implementar → PASS.
- [ ] **Step 3:** Commit `feat: lógica de filtros`.

### Task 4: Páginas de sección con mapa, filtros y lista

**Files:**
- Create: `src/components/MapaPapel.astro` (contenedor + `<script>`), `src/scripts/mapa.ts`, `src/styles/mapa.css`
- Create: `src/components/TarjetaSitio.astro`, `src/components/Filtros.astro`, `src/components/SeccionListado.astro`
- Create: `src/pages/donde-comer/index.astro`, `src/pages/planes/index.astro`
- Create: `src/lib/datos.ts`
- Test: `tests/e2e/seccion.spec.ts`

**Interfaces:**
- Consumes: `filtrar`, `opciones`, `filtrosDesdeURL`, `filtrosAURL` y `SitioLigero` (Task 3); colecciones (Task 2).
- Produces:
  - `src/lib/datos.ts`: `sitiosLigeros(seccion: 'comer'|'plan'): Promise<SitioLigero[]>` (portada a 400 px con `getImage`), `rutaSitio(s): string`.
  - `MapaPapel.astro`, props `{ puntos: { id: string; coords: [number, number]; titulo: string; href: string; foto?: string; color: 'granate'|'mostaza'; numero?: number }[]; alto: number; polaroids?: number }`. Emite y escucha el evento `window` `'gt:filtrar'` con `detail: { ids: string[] }` para mostrar solo esos puntos y reencuadrar.
  - `SeccionListado.astro`, props `{ seccion: 'comer'|'plan'; titulo: string; guias: CollectionEntry<'guias'>[] }`.
- Notas de implementación:
  - Leaflet con teselas OSM (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`, atribución obligatoria). Estilo papel: filtro CSS `sepia(.35) saturate(.6) brightness(1.04) contrast(.92)` sobre `.leaflet-tile-pane`, más una capa punteada `radial-gradient` por encima con `pointer-events:none`. Chinchetas como `L.divIcon` con la forma de los bocetos. Polaroids: las 2 primeras fichas con `volveriamos` se muestran como `divIcon` girados ±5°. Si el filtro de teselas no consigue el aspecto de los bocetos, avisar al usuario antes de cambiar de técnica (spec §4).
  - Leaflet se carga con `import()` cuando el mapa entra en pantalla (IntersectionObserver), para no penalizar el LCP.
  - Diseño: en móvil, mapa en tarjeta (alto 300 px, borde 2,5 px granate oscuro, radio 16 px) encima de la lista de tarjetas a 2 columnas. A partir de 900 px, dos columnas: mapa a la izquierda, `position: sticky`, y lista a la derecha.
  - Los filtros son chips que actualizan la URL (`history.replaceState`), la lista (atributo `hidden` en cada tarjeta) y el mapa (`gt:filtrar`). Las guías de la sección van en una tira encima de la lista.
- [ ] **Step 1: Tests que fallan** `seccion.spec.ts` (con el contenido de prueba): `/donde-comer/` muestra 4 tarjetas y 4 chinchetas (`.gt-pin`); al pulsar el chip "Provincia" la URL contiene `zona=provincia` y solo se ven las tarjetas y chinchetas de provincia; al abrir `/donde-comer/?tipo=no-existe` aparece "No hay sitios con estos filtros" y el botón "Quitar filtros" devuelve las 4; al pulsar una chincheta se abre un popup con un enlace a la ficha; a 1280 px el mapa y la lista están lado a lado (el `x` de la lista es mayor que el `x + width` del mapa); a 360 px no hay scroll horizontal.
- [ ] **Step 2:** FAIL → implementar → PASS.
- [ ] **Step 3:** Captura a 390 px y a 1280 px de `/donde-comer/` y comparación con `estilo-b-mapa.html` (opción 1). Ajustar hasta que cuadren paleta, tipografía, tarjeta del mapa, chips, etiquetas de precio y sellos.
- [ ] **Step 4:** Commit `feat: secciones con mapa y filtros`.

### Task 5: Ficha de sitio, fachada de Reel y JSON-LD

**Files:**
- Create: `src/components/ReelFachada.astro`, `src/components/DatosSitio.astro`, `src/components/ApareceEn.astro`, `src/components/PaginaSitio.astro`
- Create: `src/pages/donde-comer/[slug].astro`, `src/pages/planes/[slug].astro` (ambas usan `src/components/PaginaSitio.astro`)
- Create: `src/lib/jsonld.ts`
- Test: `tests/unit/jsonld.test.ts`, `tests/e2e/ficha.spec.ts`

**Interfaces:**
- Consumes: `MapaPapel` (Task 4), colecciones (Task 2), `Base.astro` (Task 1).
- Produces: `jsonLdSitio(s: CollectionEntry<'sitios'>['data'], url: string, imagen: string): object` (`@type` `Restaurant` si la sección es `comer` y `TouristAttraction` si es `plan`; `priceRange` como "€" repetido según `precio`; `address`; `geo`); `jsonLdGuia(...)` (`Article` + `ItemList`); `jsonLdViaje(...)` (`TouristTrip` con `itinerary`). `ReelFachada` con props `{ url: string; poster: ImageMetadata; etiqueta: string }`.
- Notas: la fachada muestra el póster con un botón ▶ (`<button aria-label="Ver el Reel">`); al pulsarla inyecta `<blockquote class="instagram-media" data-instgrm-permalink=url>` y carga `https://www.instagram.com/embed.js` una sola vez. Las páginas de `comer` solo generan los sitios de esa sección, y lo mismo con `plan`.
- [ ] **Step 1: Tests que fallan:** `jsonld.test.ts`: un sitio de comer con precio 2 da `@type:'Restaurant'`, `priceRange:'€€'` y `geo.latitude` = `coords[0]`; un sitio sin `horario` no tiene `openingHours`. `ficha.spec.ts`: `/donde-comer/pangea/` tiene un `<h1>` con "Pangea", el sello "VOLVERÍAMOS", el bloque de datos con "Dirección" y la sección "Aparece en" con un enlace a `/guias/desayunos-leon/`; no hay ningún iframe de Instagram hasta pulsar ▶, y al pulsar aparece el `blockquote.instagram-media`; la ficha de prueba sin `reel` ni `horario` no muestra fachada ni "Horario" y en el HTML no aparece "undefined"; el `<script type="application/ld+json">` se puede parsear; un sitio de prueba llamado "Mesón El Buen Yantar de Valdevimbre" no desborda a 360 px.
- [ ] **Step 2:** FAIL → implementar → PASS.
- [ ] **Step 3:** Captura a 390 px, comparación con `ficha-y-viaje.html` (izquierda) y ajustes.
- [ ] **Step 4:** Commit `feat: ficha de sitio`.

### Task 6: Guías

**Files:**
- Create: `src/pages/guias/[slug].astro`
- Modify: `src/components/SeccionListado.astro` (la tira de guías ya prevista en la Task 4)
- Test: `tests/e2e/guia.spec.ts`

**Interfaces:**
- Consumes: `jsonLdGuia` (Task 5), `TarjetaSitio` (Task 4), `MapaPapel` (con `numero` en los puntos).
- [ ] **Step 1: Test que falla:** `/guias/desayunos-leon/` tiene un h1, los sitios de la guía en orden y numerados (1, 2…) con enlace a su ficha, y un mapa con el mismo número de chinchetas; la miga de pan enlaza a `/donde-comer/`; `/donde-comer/` muestra la tarjeta de la guía.
- [ ] **Step 2:** FAIL → implementar → PASS → commit `feat: guías`.

### Task 7: Viajes

**Files:**
- Create: `src/pages/viajes/index.astro`, `src/pages/viajes/[slug].astro`, `src/components/TarjetaViaje.astro`
- Test: `tests/e2e/viajes.spec.ts`

**Interfaces:**
- Consumes: `MapaPapel` (con `numero`), `ReelFachada`, `jsonLdViaje` (Task 5).
- Notas: portada a sangre con degradado granate y el título en crema; chips ancla (`#video`, `#comer`, `#ver`, `#dormir`, `#consejos`), donde solo aparecen los de los bloques que existen; numeración continua (1…n) en el orden comer → ver → dormir, igual en el mapa y en la lista; consejos en un recuadro granate. Referencia: `ficha-y-viaje.html` (derecha).
- [ ] **Step 1: Test que falla:** `/viajes/` muestra la tarjeta de Torre Paladium; en `/viajes/torre-paladium/`, los números del mapa (`.gt-pin`) coinciden uno a uno con los de las recomendaciones; un viaje de prueba sin recomendaciones de "dormir" no muestra ni el chip ni la sección "Dormir"; pulsar el chip "Consejos" desplaza la página hasta `#consejos`.
- [ ] **Step 2:** FAIL → implementar → PASS → captura y ajustes → commit `feat: viajes`.

### Task 8: Inicio, Sobre nosotros y SEO global

**Files:**
- Modify: `src/pages/index.astro`
- Create: `src/pages/sobre-nosotros.astro`, `src/pages/404.astro`, `public/robots.txt`, `public/favicon.svg`
- Modify: `astro.config.mjs` (`@astrojs/sitemap`), `src/layouts/Base.astro` (OG, Twitter card, canonical)
- Test: `tests/e2e/seo.spec.ts`

**Interfaces:**
- Consumes: todo lo anterior.
- Notas: la home tiene un titular grande en el estilo de la opción B ("Dónde comer en León"), los chips de las 3 secciones, las 6 últimas publicaciones mezcladas (fichas, guías y viajes, por `fecha`) y una tira granate con el último viaje. `og:image` = portada a 1200×630 con `getImage`. "Sobre nosotros" lleva un texto provisional marcado con `<!-- PENDIENTE: texto de los dueños -->`.
- [ ] **Step 1: Test que falla:** todas las páginas generadas tienen exactamente un `<title>`, una `meta[name=description]` que no está vacía, un `link[rel=canonical]` absoluto con `https://gastrotierrina.com/` y un `og:image` absoluto; `/sitemap-index.xml` existe e incluye `/donde-comer/pangea/`; `/robots.txt` apunta al sitemap; una ruta inexistente devuelve la página 404 con un enlace al inicio.
- [ ] **Step 2:** FAIL → implementar → PASS → commit `feat: inicio, sobre nosotros y SEO`.

### Task 9: Inventario de la exportación de Instagram

**Files:**
- Create: `scripts/inventario.ts`, `scripts/lib/meta-texto.ts`
- Create: `tests/fixtures/instagram/` (JSON mínimo con la estructura de la exportación: `your_instagram_activity/content/posts_1.json` y `reels.json`, con textos mal codificados de verdad)
- Test: `tests/unit/inventario.test.ts`

**Interfaces:**
- Produces: `arreglarTextoMeta(s: string): string` (reinterpreta cada carácter como un byte latin-1 y decodifica el resultado como UTF-8); `leerPublicaciones(dir: string): Publicacion[]`, con `type Publicacion = { fecha: Date; tipo: 'post'|'reel'; texto: string; ubicacion?: string; archivos: string[]; url?: string }`; `proponer(p: Publicacion): { sitio: string; seccion: 'comer'|'plan'|'viaje'|'?' ; zona: 'capital'|'provincia'|'?' }` (heurística: ubicación o @mención → `sitio`; palabras como "viaje", "escapada" o un nombre de ciudad fuera de la provincia → `viaje`; si no lo sabe, `'?'`). CLI: `npx tsx scripts/inventario.ts <dirExport> > import/inventario.csv` (CSV con `;`, UTF-8 con BOM para que Excel lo abra bien).
- Notas: el script **solo** lee rutas que empiezan por `your_instagram_activity/content/` y `media/`. Cualquier otra carpeta (mensajes, etc.) se ignora sin abrirla. Si la ruta real de la exportación cambia, ajustar los globs al revisar la exportación, sin ampliar el alcance.
- [ ] **Step 1: Tests que fallan:** `arreglarTextoMeta('cafeterÃ­a') === 'cafetería'`; un emoji mal codificado vuelve a ser `🍳`; un texto que ya es UTF-8 correcto no cambia; `leerPublicaciones(fixture)` devuelve los posts y Reels ordenados por fecha, con el texto ya arreglado; existe un archivo de prueba `messages/inbox/x.json` y ninguna `Publicacion` sale de él (espiar `fs.readFileSync` y comprobar que nunca se llama con una ruta que contenga `messages`); la columna CSV escapa los `;` y los saltos de línea.
- [ ] **Step 2:** FAIL → implementar → PASS → commit `feat: inventario de la exportación de Instagram`.

### Task 10: Comprobaciones de calidad y despliegue

**Files:**
- Create: `lighthouserc.json`, `scripts/capturas.ts`
- Modify: `package.json` (script `verificar`)
- Delete: el contenido de prueba de la Task 2 (en cuanto exista contenido real; hasta entonces se queda y lleva `borrador: true` para no publicarse)

**Interfaces:**
- Produces: `npm run verificar` = `astro check && vitest run && astro build && linkinator dist --recurse --skip "^(?!http://localhost)" && playwright test && lhci autorun`. `lighthouserc.json`: preset móvil sobre `/`, `/donde-comer/pangea/` y `/viajes/torre-paladium/`, con aserciones `categories:performance|accessibility|seo >= 0.9`. `scripts/capturas.ts`: guarda capturas a 390 px y 1280 px de las rutas que recibe en `capturas/` (ignorada en git).
- Esquema: añadir `borrador: z.boolean().default(false)` a las tres colecciones. Los borradores no se publican en producción (`import.meta.env.PROD`), pero sí se ven en `astro dev`.
- [ ] **Step 1:** Configurar todo y ejecutar `npm run verificar`. Corregir lo que falle hasta que pase entero (las causas típicas de Lighthouse son el tamaño del LCP de la portada, el contraste del crema sobre mostaza y los `alt` que faltan).
- [ ] **Step 2:** Commit `chore: comprobaciones de calidad`.
- [ ] **Step 3 (con el usuario):** crear el repositorio **privado** `gastrotierrina` en GitHub con `gh repo create --private --source . --push` (confirmar el nombre antes). El usuario crea la cuenta de Vercel e importa el repositorio (framework Astro, comando `npm run build`, salida `dist`). Comprobar que la URL `*.vercel.app` sirve la home.
- [ ] **Step 4 (con el usuario, cuando el dominio esté en Namecheap o, si se retrasa, en Squarespace):** añadir `gastrotierrina.com` y `www` en Vercel; en el DNS, registro A `@ → 76.76.21.21` y CNAME `www → cname.vercel-dns.com` (usar los valores que muestre Vercel si son otros); quitar los A de Squarespace; **no tocar** los MX, SPF, DKIM ni la verificación de Zoho (comprobar después con `nslookup -type=MX gastrotierrina.com 8.8.8.8`). Comprobar HTTPS y la redirección de `www` al dominio sin www.
- [ ] **Step 5 (con el usuario):** alta en Google Search Console (propiedad de dominio, verificación por TXT) y envío de `sitemap-index.xml`.

### Después del plan: importación de contenido (proceso continuo, no es código)

Cuando esté la exportación: `scripts/inventario.ts` → los dueños revisan `import/inventario.csv` → tandas de unas 10 fichas, revisadas antes de publicar, siguiendo el spec §6. Lanzamiento con 5–10 fichas, 1–2 guías y 1 viaje.
