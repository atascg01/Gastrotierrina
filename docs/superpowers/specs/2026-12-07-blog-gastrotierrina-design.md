# Blog de Gastrotierrina: diseño

Fecha: 2026-12-07 · Estado: pendiente de revisión

## 1. Objetivo

Crear **el blog de Gastrotierrina** (@gastrotierrina, "Foodies de León · Dónde comer en León") en gastrotierrina.com. El blog tiene que:

- Reunir en un solo sitio, ordenado, lo que hoy está repartido por Instagram: dónde comer y qué hacer en León y su provincia, y los viajes.
- Atraer visitas desde Google cuando alguien busque cosas como "dónde comer en León", "planes en León" o "qué ver en <destino>".
- Verse muy bien en el móvil, porque la mayoría de las visitas llegarán desde Instagram.
- Ser **muy bonito y sin "AI slop"**: con identidad propia, nada de plantilla genérica.

Los artículos se escriben y se publican **con Claude, desde este proyecto**. No hace falta panel de administración.

**Cómo sabremos que ha salido bien:** la web está publicada en gastrotierrina.com con el contenido importado de Instagram, se pueden añadir fichas nuevas en minutos, saca 90 o más en Lighthouse para móvil y Google la indexa.

## 2. Secciones y URLs

| Página | URL | Contenido |
|---|---|---|
| Inicio | `/` | Últimas publicaciones, accesos a las 3 secciones, enlace a Instagram |
| Dónde comer | `/donde-comer/` | Mapa en tarjeta + filtros + lista de fichas y guías |
| Ficha | `/donde-comer/<slug>/` | Reseña, Reel, datos, mapita y "Aparece en" |
| Planes | `/planes/` y `/planes/<slug>/` | Igual que Dónde comer |
| Guía | `/guias/<slug>/` | Artículo tipo lista que enlaza a las fichas; se muestra dentro de su sección |
| Viajes | `/viajes/` | Tarjetas de los destinos |
| Viaje | `/viajes/<slug>/` | Vídeo, mapa numerado, comer/ver/dormir, consejos |
| Sobre nosotros | `/sobre-nosotros/` | Quiénes son y contacto para colaboraciones |

**Filtros** (Dónde comer y Planes): zona (León capital / provincia, y dentro barrio o pueblo), tipo y precio (€–€€€€). Funcionan en el propio navegador, sin servidor. El mapa y la lista muestran siempre los mismos resultados filtrados.

**Fuera de esta versión:** comentarios, newsletter, buscador de texto, inglés y estadísticas propias.

## 3. Estilo visual (aprobado con bocetos)

El estilo es **"Tasca"** con el **mapa de "Guía de bolsillo"**:

- **Paleta:** mostaza `#D6A13A`, crema `#F3EADA`, granate `#6E1F28` y granate oscuro `#4A1219`. El papel del mapa es `#EFE4CF`.
- **Tipografías:** *Bricolage Grotesque* 800 en mayúsculas para los titulares, *Hanken Grotesk* para el texto y *DM Mono* para los datos, la ruta de navegación y los sellos. Las fuentes se alojan en la propia web.
- **Elementos propios:** tarjetas redondeadas en crema sobre mostaza; etiquetas de precio giradas; chips de filtro; el sello **"VOLVERÍAMOS"**; un mapa de papel punteado con chinchetas granate y mostaza y polaroids de fotos.
- **Mapa:** va en una **tarjeta encima de la lista**. En ordenador se coloca en dos columnas (mapa a la izquierda, lista a la derecha).
- **Ficha:** ruta de navegación, título grande, sello, Reel, recuadro mostaza con los datos, reseña, "Qué pedir", mapita y "Aparece en".
- **Viaje:** portada con foto, chips para saltar a cada apartado, vídeo, mapa con los sitios numerados (los mismos números que en las recomendaciones), bloques de comer, ver y dormir, y un recuadro granate de consejos.

Los bocetos de referencia están en `.superpowers/brainstorm/` (`estilo-b-mapa.html` y `ficha-y-viaje.html`).

## 4. Tecnología

- **Astro**: genera páginas estáticas y usa colecciones de contenido con esquema validado (Zod). TypeScript.
- **Mapa:** Leaflet + OpenStreetMap, sin cuenta ni API key. Las teselas se reestilizan con filtros CSS para que encajen con el "papel" de la guía, y las chinchetas y las polaroids son marcadores HTML propios. Si en la implementación las teselas no consiguen el aspecto aprobado, se evaluará un estilo vectorial (MapLibre con un estilo propio) antes de rendirse al aspecto estándar.
- **Imágenes:** con `astro:assets`, que las convierte a AVIF/WebP y genera varios tamaños.
- **Reels:** se muestra una "fachada" (la foto de portada con un botón de play) y el embed de Instagram solo se carga al pulsarla.
- **Hosting:** Vercel, con despliegue automático desde un repositorio privado de GitHub y vistas previas por rama. Nota: el plan Hobby es para uso no comercial; si llegan colaboraciones pagadas, habrá que pasar a Pro o mover la web a Cloudflare Pages.
- **SEO:** `@astrojs/sitemap`, JSON-LD (`Restaurant`/`TouristAttraction` en las fichas, `Article` en las guías y `TouristTrip` en los viajes), etiquetas Open Graph con la imagen de portada, URLs canónicas y robots.txt.

## 5. Modelo de contenido

Archivos Markdown con frontmatter en `src/content/`:

**`sitios/<slug>.md`**: `nombre`, `seccion` (comer | plan), `zona` (capital | provincia), `lugar` (barrio o pueblo), `tipo`, `precio` (1–4), `direccion`, `coords` [lat, lng], `horario?`, `pedir?` (lista), `reel?` (URL), `portada` (imagen), `volveriamos` (bool), `fecha`, `instagram?` (URL de la publicación original). El cuerpo es la reseña.

**`guias/<slug>.md`**: `titulo`, `seccion`, `sitios` (lista de slugs, validados contra la colección), `portada`, `fecha`. El cuerpo es el texto.

**`viajes/<slug>.md`**: `destino`, `fecha`, `duracion`, `video?`, `portada`, `recomendaciones` (lista con `nombre`, `categoria` comer|ver|dormir, `coords`, `nota`, `foto?`), `consejos` (lista). El cuerpo es la introducción.

Lo que el esquema exige (dirección, coordenadas y zona en las fichas; que los slugs de las guías existan) hace que el build falle si falta algo. Así no se publica nada incompleto.

## 6. Importación desde Instagram

La fuente es la exportación oficial de la cuenta en JSON, con calidad alta, descomprimida en `instagram-export/` (fuera del repositorio, en `.gitignore`).

1. Un script lee **solo** las publicaciones y los Reels (texto, fecha, ubicación y archivos) y genera `import/inventario.csv` con una fila por publicación y una propuesta: sitio, sección (comer/plan/viaje) y zona. No lee mensajes ni otros datos personales.
2. Los dueños revisan el inventario: qué entra, en qué sección y qué publicaciones se juntan en un mismo sitio o viaje.
3. Claude redacta las fichas en tandas de unas 10, usando el texto original como base, y los dueños las revisan antes de publicar.
4. Horarios y precios: se usan los del texto original. Si no aparecen, se buscan y se marcan como "por confirmar", o se dejan vacíos. **Nunca se inventan.**
5. Portadas: fotos de las publicaciones o fotogramas de los Reels (con ffmpeg), elegidos entre los que tienen menos texto encima.
6. Cuando termina la importación, se borra o se saca del proyecto todo lo que no sea contenido.

**Para el lanzamiento:** entre 5 y 10 fichas de León, una o dos guías y un viaje. El resto se publica en tandas después.

## 7. Flujo de publicación

1. Petición: por ejemplo, "ficha de X, este es el Reel".
2. Claude crea el archivo, saca las coordenadas de la dirección y elige la portada.
3. Vista previa local o de Vercel para revisar.
4. Con el OK, commit y push a `main`, y Vercel publica.

## 8. Dominio

- El dominio se está transfiriendo de Squarespace a Namecheap (a la espera del código EPP; hay que terminar antes del 2026-12-19).
- Mientras tanto la web está en `*.vercel.app`.
- Después: registro A `@` → Vercel y CNAME `www` → Vercel en Namecheap (o en Squarespace si la transferencia se retrasa). Los registros de Zoho (MX, SPF, DKIM y verificación) **se mantienen tal cual**. La copia está en `dns-backup-squarespace.txt`.
- Alta en Google Search Console y envío del sitemap.

## 9. Comprobaciones antes de cada publicación

- `astro check` + `astro build`, que también validan el esquema del contenido.
- Comprobador de enlaces sobre el build.
- Lighthouse en móvil sobre el inicio, una ficha y un viaje: 90 o más en rendimiento, accesibilidad y SEO.
- Capturas en tamaño móvil (390 px) y en ordenador (1280 px) de las páginas que hayan cambiado.

## 10. Lo que tienen que hacer los dueños

- Conseguir el código EPP y aprobar la transferencia del dominio; Claude prepara el paso en Namecheap y los dueños confirman el pago.
- Crear la cuenta de Vercel (entrando con GitHub).
- Descomprimir la exportación de Instagram en `instagram-export/`.
- Revisar el inventario y las tandas de fichas.
- Escribir el texto de "Sobre nosotros" (o darle a Claude los datos para que lo redacte).
