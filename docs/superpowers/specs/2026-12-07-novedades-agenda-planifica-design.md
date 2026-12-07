# Novedades, Agenda y "Te ayudo a planificar tu viaje": diseño

Fecha: 2026-12-07 · Estado: aprobado · Amplía [el diseño del blog](2026-12-07-blog-gastrotierrina-design.md)

## 1. Objetivo

Añadir tres cosas a la web:

1. **Novedades**: noticias de Gastrotierrina (el calendario de Adviento, cosas que pasan en León…). Es lo primero que se ve al entrar.
2. **Agenda**: los planes y eventos con fecha de León y su provincia, como las cenas en San Isidoro, León Vive la Magia o el videomapping de la Catedral. Los eventos pasados desaparecen solos.
3. **"Te ayudo a planificar tu viaje"**: una página con un formulario. La dueña, graduada en Turismo, ofrece preparar viajes a medida, tanto a quien viene a León como a quien se va de vacaciones. Las solicitudes llegan por email a **gastrotierrina@gmail.com**.

**Cómo sabremos que ha salido bien:**
- Al entrar en la portada se ven las novedades y los eventos de esta semana.
- Un evento que ya ha pasado no aparece aunque nadie haya vuelto a publicar la web.
- Una solicitud enviada desde el móvil llega al Gmail con un "Responder" que va directo a quien la envió.
- Lighthouse para móvil sigue dando 90 o más.

Bocetos aprobados: `.superpowers/brainstorm/1699-1796668656/content/novedades-agenda-planifica.html`.

## 2. Páginas y URLs

| Página | URL | Contenido |
|---|---|---|
| Inicio | `/` | **Nuevo orden:** Novedades → "Esta semana en León" → bloque "Te ayudo a planificar tu viaje" → lo que ya había ("Lo último", último viaje, Instagram) |
| Novedades | `/novedades/` | Todas las noticias, de la más nueva a la más antigua |
| Noticia | `/novedades/<slug>/` | Foto, fecha, texto y, si los hay, Reel y enlace a la fuente |
| Agenda | `/agenda/` | Eventos agrupados (Hoy · Esta semana · Este mes · Más adelante), con filtros por tipo y zona |
| Planifica | `/planifica-tu-viaje/` | Presentación en primera persona y formulario |
| Gracias | `/planifica-tu-viaje/gracias/` | Confirmación cuando el formulario se envía sin JavaScript (`noindex`) |
| Privacidad | `/privacidad/` | Política de privacidad del formulario |

**Menú de la cabecera:** Dónde comer · Planes · **Agenda** · Viajes. Novedades se encuentra en la portada y en el pie.

**Pie:** se añaden enlaces a Novedades, "Te ayudo a planificar tu viaje" y Privacidad.

**Viajes:** al final de cada `/viajes/<slug>/` aparece un bloque pequeño: "¿Te apetece ir? Te ayudo a planificarlo →".

Los eventos **no tienen página propia**. Enlazan a la web oficial o a la de entradas y, si se celebran en un sitio con ficha, también a esa ficha. Si más adelante hace falta, se añade.

## 3. Estilo (según los bocetos)

- **Novedades en la portada:** franja mostaza. La noticia principal ocupa una tarjeta crema grande con sello de fecha, y debajo van dos tarjetas pequeñas. Una noticia fijada lleva la etiqueta granate "📌 Hasta el <fecha>". Si una noticia no tiene foto, su tarjeta es tipográfica: el título grande sobre crema, sin hueco vacío.
- **Eventos como "entradas":** borde granate oscuro. A la izquierda, la fecha (día grande y día de la semana) sobre granate, con un corte de línea discontinua; a la derecha, título, lugar, hora y etiqueta de precio (mostaza) o **GRATIS** (verde). En los eventos de varios días se muestra el rango, por ejemplo "25–1 / dic–ene".
- **Bloque "planifica":** tarjeta granate con el título "Te ayudo a *planificar* tu viaje" (la palabra en mostaza), un sello circular discontinuo "Graduada en Turismo" y el botón mostaza "Cuéntame tu viaje →".
- **Página planifica:** cabecera granate con la presentación y una foto redonda. Si no hay foto, se usa el logo. El formulario va sobre crema: campos con borde granate, un selector de dos opciones ("Vengo a León" / "Me voy de viaje") y los gustos como etiquetas que se pueden marcar.
- **Encabezados de la portada:** la portada mantiene un único `h1` ("Dónde comer en León"). La franja de Novedades va antes en el documento, en el mismo orden en que se ve (sin reordenar con CSS), con su propio `h2`. Se comprueba con Lighthouse (`heading-order`, `page-has-heading-one`).

## 4. Modelo de contenido

Dos colecciones nuevas en `src/content/` (y en `tests/fixtures/contenido/` para las pruebas), con el mismo sistema que sitios, guías y viajes: glob loader, `generateId` e imágenes con `image()`.

### Novedad: `src/content/novedades/<slug>.md`

```yaml
titulo: "Nuestro calendario de Adviento: 24 días, 24 sorpresas leonesas"
fecha: 2026-12-01            # fecha de publicación, ordena la lista
resumen: "Cada día abrimos una ventana…"   # 1–2 frases, ≤ 200 caracteres (tarjetas y meta description)
portada: ./img/adviento.jpg  # opcional
fijadaHasta: 2026-12-24      # opcional: se queda la primera hasta ese día (incluido)
reel: https://www.instagram.com/reel/…   # opcional, misma fachada que las fichas
fuente: { texto: "Digital de León", url: "https://…" }   # opcional
borrador: false
```

El cuerpo, en Markdown, es el texto de la noticia.

**Orden:** primero las fijadas vigentes y después el resto por `fecha`, de la más nueva a la más antigua. La fijación también caduca sola, con la misma lógica de fechas que los eventos (§5).

### Evento: `src/content/eventos/<slug>.md`

```yaml
titulo: "Cena con concierto a la luz de las velas"
inicio: 2026-12-23
fin: 2026-12-23                # opcional; si falta, es de un solo día
fechas: [2026-12-07, 2026-12-12, …]   # alternativa a inicio/fin para días sueltos (p. ej. videomapping)
hora: "20:30"                  # texto libre corto: "20:30", "18:30 y 20:30", "Varios pases"
lugar: "Hotel Real Colegiata de San Isidoro"
municipio: "León"
zona: capital                  # capital | provincia
coords: [42.6007, -5.5714]     # opcional; si está, se valida con las mismas cajas que las fichas
tipos: [cena, musica]          # cena | magia | musica | teatro | ninos | navidad | exposicion | deporte | fiesta | feria
precio: "85 €"                 # texto libre: "85 €", "7–32 €", "desde 18,50 €"; vacío si gratis
gratis: false
enlace: https://…              # entradas, reservas o programa oficial (obligatorio)
fuente: https://…              # de dónde sale el dato, para revisarlo (obligatorio, no se muestra)
sitio: real-colegiata          # opcional: referencia a una ficha existente (rompe el build si no existe)
borrador: false
```

El cuerpo (opcional) es una o dos frases que se muestran en la entrada.

**Validaciones** (fallan el build):
- Hay que poner `inicio` (con `fin` opcional) **o** `fechas`, nunca las dos cosas.
- `fin` no puede ser anterior a `inicio`.
- `fechas` debe estar ordenada y sin repetidos.
- No se puede poner `gratis: true` y además `precio`.
- Las `coords` tienen que caer dentro de la caja de su `zona`.
- La ficha a la que apunta `sitio` tiene que existir.
- `tipos` debe tener al menos un tipo.

## 5. Lógica de fechas (`src/lib/agenda.ts`)

Son funciones puras que reciben `hoy` como parámetro, para poder probarlas. "Hoy" es siempre la fecha civil en **Europe/Madrid**.

- `diasDelEvento(e)`: si hay `fechas`, esos días; si no, el rango de `inicio` a `fin`.
- `vigente(e, hoy)`: el último día del evento es igual o posterior a `hoy`.
- `proximoDia(e, hoy)`: el primer día del evento que es igual o posterior a `hoy`. Un evento de varios días que ya ha empezado está **en curso**, así que su próximo día es hoy.
- `grupo(e, hoy)`:
  - **Hoy**: el próximo día es hoy (incluye los eventos en curso).
  - **Esta semana**: el próximo día cae antes del domingo de esta semana, incluido.
  - **Este mes**: cae dentro del mes actual.
  - **Más adelante**: el resto.
- `ordenar(eventos, hoy)`: por próximo día y, si coincide, por título.
- `hoyEnMadrid(ahora: Date)`: convierte un instante en la fecha civil de Madrid con `Intl.DateTimeFormat`, sin dependencias.

**Cómo desaparecen los eventos pasados** (las dos cosas a la vez):

1. **En el navegador:** la página se genera con todos los eventos vigentes el día del build, cada uno con sus días en `data-dias`. Un script pequeño (`src/scripts/agenda.ts`) usa las mismas funciones de `agenda.ts` con la fecha de quien visita la página. Oculta los eventos pasados, los recoloca en su grupo y actualiza el día que se muestra. En la portada pinta los 4 primeros eventos vigentes, a partir de hasta 12 pre-renderizados. Si no hay JavaScript, se ve la lista del día del build.
2. **Build diario:** un GitHub Action (`.github/workflows/build-diario.yml`) llama cada día a las 05:00 (hora de Madrid) a un **Deploy Hook de Vercel**, guardado como secreto `VERCEL_DEPLOY_HOOK`. Así el HTML, el sitemap y el JSON-LD también se limpian. El secreto lo crea la dueña al configurar Vercel; mientras no exista, el workflow termina sin error y avisa en el log.

**Si no hay eventos vigentes**, la franja de la portada no se muestra y `/agenda/` dice "Ahora mismo no tenemos planes apuntados; síguenos en Instagram". Las novedades funcionan igual: sin noticias, no hay franja.

**Filtros de `/agenda/`:** chips "Todo" + tipos que tengan algún evento vigente + "Provincia". Cada chip filtra al momento y se guarda en la URL (`?tipo=magia`, `?zona=provincia`). Los grupos que se quedan vacíos se ocultan.

## 6. Formulario "Te ayudo a planificar tu viaje"

**Servicio:** [Web3Forms](https://web3forms.com), gratuito (250 envíos al mes) y sin servidor propio. El formulario hace `POST` a `https://api.web3forms.com/submit` con una *access key* asociada a gastrotierrina@gmail.com. Esa clave es pública por diseño (Web3Forms solo envía a su correo verificado) y se configura como `PUBLIC_WEB3FORMS_KEY` en Vercel y en `.env`. La dueña la crea en web3forms.com con ese Gmail.

**Campos:**

| Campo | Tipo | Obligatorio |
|---|---|---|
| ¿A dónde vas? | Vengo a León / Me voy de viaje | Sí |
| Destino | texto; aparece solo con "Me voy de viaje" | Sí si se va de viaje |
| Nombre | texto | Sí |
| Email | email | Sí |
| Fechas aproximadas | texto libre ("finales de marzo", "puente de mayo") | No |
| Personas | número 1–20 | No |
| ¿Qué os gusta? | etiquetas: Comer bien, Cultura, Naturaleza, Con niños, Fiesta, Relax, Escapada romántica | No |
| Presupuesto orientativo | texto libre | No |
| Cuéntame más | área de texto, máx. 2000 caracteres | No |
| Privacidad | casilla con enlace a `/privacidad/` | Sí |

**Campos ocultos:**
- `access_key`
- `subject`: "Nueva solicitud de viaje: {nombre} · {León | destino}"
- `from_name`: "Web Gastrotierrina"
- `replyto`: el email de quien escribe
- `redirect`: `https://gastrotierrina.com/planifica-tu-viaje/gracias/`
- `botcheck`: honeypot antispam

**Comportamiento:**
- **Sin JavaScript:** el envío es un `POST` normal y Web3Forms redirige a la página de gracias.
- **Con JavaScript:**
  - valida en el navegador con los mensajes nativos y textos propios en español;
  - envía con `fetch` y desactiva el botón ("Enviando…") mientras tanto;
  - si sale bien, sustituye el formulario por "¡Recibido! Te escribo a {email} en unos días";
  - si falla, muestra "No se ha podido enviar. Escríbeme a gastrotierrina@gmail.com" y conserva lo escrito.
- **Sin clave configurada** (`PUBLIC_WEB3FORMS_KEY` vacía): el build no falla. La página muestra el texto y, en lugar del formulario, un enlace `mailto:` a gastrotierrina@gmail.com.

**Precio:** de momento no se menciona. El texto dice "Cuéntame tu viaje y te respondo"; cuando se decida, se cambia solo el texto.

**Texto de presentación (primera persona):** soy graduada en Turismo y me encanta organizar viajes; cuéntame qué te gusta y te preparo un plan a tu medida, tanto si vienes a León como si te vas de vacaciones. La dueña lo revisará. La foto es opcional (`src/assets/planifica.jpg`); si no está, se usa el logo.

**Privacidad (`/privacidad/`):**
- responsable (nombre y contacto, **pendiente de que lo rellene la dueña**, marcado `<!-- PENDIENTE -->` como en Sobre nosotros)
- finalidad: responder a la solicitud
- base legal: consentimiento
- encargado del tratamiento: Web3Forms, que hace llegar el email
- conservación: mientras dure la conversación, como máximo 12 meses
- derechos y cómo ejercerlos (email)
- aviso de que los Reels de Instagram cargan contenido de Meta solo al pulsarlos

**Nota sobre Vercel:** el plan Hobby es para uso no comercial. Mientras el servicio sea gratuito no hay problema. Si pasa a ser de pago, la web será comercial y habrá que pasar a Vercel Pro o mover la web a Cloudflare Pages (gratis y permite uso comercial).

## 7. SEO

- **Noticia:** JSON-LD `BlogPosting` (headline, datePublished, image, author Gastrotierrina), Open Graph con su portada (o la imagen por defecto) y canónica.
- **`/agenda/`:** JSON-LD `ItemList` de `Event`, uno por evento vigente, con name, startDate, endDate, location (`Place` con dirección y municipio), `isAccessibleForFree`, `offers.url`, `eventStatus: EventScheduled` y `eventAttendanceMode: OfflineEventAttendanceMode`. Los eventos con días sueltos usan la próxima fecha como `startDate` y la última como `endDate`.
- **`/planifica-tu-viaje/`:** title "Te ayudo a planificar tu viaje · Gastrotierrina" y JSON-LD `Service` (provider Gastrotierrina, areaServed León y "Cualquier destino").
- **La página de gracias** lleva `noindex` y queda fuera del sitemap.

## 8. Contenido inicial

- **Novedades:** (1) **Calendario de Adviento**, fijada hasta el 24 de diciembre (la dueña tiene que contar en qué consiste y cómo se participa); (2) **"Planes de Navidad en León 2026"**, que resume lo más destacado y enlaza a la agenda. Fotos cuando llegue la exportación de Instagram; mientras tanto, tarjetas tipográficas.
- **Eventos:** unos 15 destacados de `docs/investigacion/agenda-navidad-2026.md`:
  - cenas y almuerzo en la Real Colegiata
  - Candlelight
  - videomapping de la Catedral
  - Ángeles de Navidad
  - mercado de la Plaza Mayor
  - pista de hielo
  - las galas de Vive la Magia
  - Papanoelada motera
  - San Silvestre
  - Cabalgata
  - El Cascanueces
  - Sinfónica Odón Alonso
  - Valencia de Don Juan
  - Ponferrada

  **Cada dato se comprueba en la fuente oficial antes de publicarlo**, y lo que no esté confirmado (por ejemplo, la hora de la Cabalgata) no se pone. No se inventan precios ni horarios.

## 9. Pruebas

- **Unitarias (Vitest):**
  - `agenda.ts`: vigencia en el último día, grupos alrededor de medianoche en Madrid (por ejemplo, 23:30 UTC del 31 de diciembre), cambio de semana el domingo, cambio de mes, eventos en curso y días sueltos.
  - Esquemas de novedad y evento: fechas al revés, gratis con precio y coordenadas fuera de la caja.
  - Orden de novedades con fijación caducada.
  - JSON-LD de `Event` y `BlogPosting`.
- **E2E (Playwright, con fixtures y `page.clock` para fijar la fecha):**
  - La portada muestra Novedades, "Esta semana" y el bloque de planifica.
  - Un evento ya pasado según el reloj fijado no se ve.
  - Los filtros de la agenda funcionan y actualizan la URL.
  - La noticia fijada caduca.
  - Formulario: validación en español, el destino aparece y desaparece, envío correcto y envío fallido (interceptando `api.web3forms.com`, sin enviar emails de verdad) y el honeypot.
  - Sin clave configurada se muestra el `mailto:`.
  - El enlace "Te ayudo a planificarlo" aparece en las páginas de viaje.
- **Lighthouse:** se añaden `/agenda/` y `/planifica-tu-viaje/`, con un mínimo de 90 en rendimiento, accesibilidad y SEO.
- **linkinator:** las páginas nuevas quedan incluidas al recorrer la web.

## 10. Fuera de esta versión

Página propia de cada evento, calendario descargable (.ics), suscripción por email, envío automático de eventos por parte de los locales, precio del servicio, pago online y respuesta automática a quien envía el formulario.

## 11. Decisiones de la dueña (2026-12-07)

- Clave de Web3Forms creada y guardada en `.env` (pendiente de añadir a Vercel).
- **Calendario de Adviento:** serie de 24 sorteos en los días previos a Navidad, con la participación de muchos comercios y establecimientos de León.
- **Foto:** no; se usa el logo en la página de planifica.
- **Privacidad:** responsable Belén Álvarez Iglesias (autónoma), contacto gastrotierrina@gmail.com. Sin `<!-- PENDIENTE -->`.
- Pendiente: Deploy Hook de Vercel como secreto `VERCEL_DEPLOY_HOOK` cuando Vercel esté montado.
