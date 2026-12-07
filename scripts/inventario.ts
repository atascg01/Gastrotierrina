import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { arreglarTextoMeta } from './lib/meta-texto';

export type Publicacion = { fecha: Date; tipo: 'post' | 'reel'; texto: string; ubicacion?: string; archivos: string[]; url?: string };
type Leer = (ruta: string) => string;

/** Únicas carpetas que se leen. Todo lo demás (mensajes, comentarios, etc.) se ignora sin abrirlo. */
const CARPETAS = [join('your_instagram_activity', 'content'), join('your_instagram_activity', 'media')];

type MediaMeta = { uri: string; creation_timestamp: number; title?: string; media_metadata?: any };

function deMedia(media: MediaMeta[], tipo: Publicacion['tipo'], titulo?: string, ts?: number): Publicacion {
  const texto = arreglarTextoMeta(titulo || media.find((m) => m.title)?.title || '');
  const ubicacion = media.map((m) => m.media_metadata?.photo_metadata?.exif_data?.find?.((e: any) => e.location)?.location).find(Boolean);
  return {
    fecha: new Date((ts ?? media[0].creation_timestamp) * 1000),
    tipo,
    texto,
    ...(ubicacion ? { ubicacion: arreglarTextoMeta(ubicacion) } : {}),
    archivos: media.map((m) => m.uri),
  };
}

export function leerPublicaciones(dir: string, leer: Leer = (r) => readFileSync(r, 'utf8')): Publicacion[] {
  const out: Publicacion[] = [];
  for (const sub of CARPETAS) {
    const carpeta = join(dir, sub);
    if (!existsSync(carpeta)) continue;
    for (const f of readdirSync(carpeta)) {
      const ruta = join(carpeta, f);
      if (/^posts_\d+\.json$/.test(f)) {
        for (const p of JSON.parse(leer(ruta)) as { media: MediaMeta[]; title?: string; creation_timestamp?: number }[]) {
          if (p.media?.length) out.push(deMedia(p.media, 'post', p.title, p.creation_timestamp));
        }
      } else if (f === 'reels.json') {
        const j = JSON.parse(leer(ruta)) as { ig_reels_media: { media: MediaMeta[] }[] };
        for (const r of j.ig_reels_media ?? []) if (r.media?.length) out.push(deMedia(r.media, 'reel'));
      }
    }
  }
  return out.sort((a, b) => b.fecha.valueOf() - a.fecha.valueOf());
}

const RE_VIAJE = /\b(viaje|escapada|vacaciones|ruta por|fin de semana en|findesemana en)\b/i;
const RE_PLAN = /\b(plan|planazo|paseo|mercado|feria|concierto|evento|exposici[oó]n|ruta|visita|actividad)\b/i;
const RE_COMER = /\b(desayun\w*|comer|comida|cena\w*|tapa\w*|tapeo|restaurante|cafeter[ií]a|brunch|men[uú]|pizza\w*|hamburgues\w*|tostas?|raciones|asador|caf[eé])\b/i;

export function proponer(p: Publicacion): { sitio: string; seccion: 'comer' | 'plan' | 'viaje' | '?'; zona: 'capital' | 'provincia' | '?' } {
  const t = p.texto;
  const sitio = p.ubicacion ?? t.match(/@[\w.]+/)?.[0] ?? '?';
  const seccion = RE_VIAJE.test(t) ? 'viaje' : RE_COMER.test(t) ? 'comer' : RE_PLAN.test(t) ? 'plan' : '?';
  const zona = seccion === 'viaje' || seccion === '?' ? '?' : /\bLe[oó]n\b/i.test(t) ? 'capital' : '?';
  return { sitio, seccion, zona };
}

const celda = (v: string) => (/[;"\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export function aCSV(pubs: Publicacion[]): string {
  const cab = ['fecha', 'tipo', 'sitio_propuesto', 'seccion_propuesta', 'zona_propuesta', 'ubicacion', 'archivos', 'texto', 'incluir', 'notas'];
  const filas = pubs.map((p) => {
    const pr = proponer(p);
    return [p.fecha.toISOString().slice(0, 10), p.tipo, pr.sitio, pr.seccion, pr.zona, p.ubicacion ?? '', p.archivos.join(' | '), p.texto, '', ''].map(celda).join(';');
  });
  return '\uFEFF' + [cab.join(';'), ...filas].join('\n') + '\n';
}

/** Escribe el archivo directamente (UTF-8 con BOM): redirigir con `>` en PowerShell 5.1 rompe las tildes. */
export function escribirInventario(dir: string, salida: string): number {
  const pubs = leerPublicaciones(dir);
  mkdirSync(dirname(salida), { recursive: true });
  writeFileSync(salida, aCSV(pubs), 'utf8');
  return pubs.length;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [dir, salida = 'import/inventario.csv'] = process.argv.slice(2);
  if (!dir) {
    console.error('Uso: npm run inventario -- <carpeta-exportación> [import/inventario.csv]');
    process.exit(1);
  }
  console.log(`${escribirInventario(dir, salida)} publicaciones → ${salida}`);
}
