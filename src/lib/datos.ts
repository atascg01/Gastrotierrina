import { getCollection, type CollectionEntry } from 'astro:content';
import { getImage } from 'astro:assets';
import type { SitioLigero } from './filtros';

export type Seccion = 'comer' | 'plan';

export const RUTA_SECCION: Record<Seccion, string> = { comer: '/donde-comer/', plan: '/planes/' };

const publicado = ({ data }: { data: { borrador: boolean } }) => !(import.meta.env.PROD && data.borrador);

export function rutaSitio(s: CollectionEntry<'sitios'>): string {
  return `${RUTA_SECCION[s.data.seccion]}${s.id}/`;
}

export async function sitios(seccion?: Seccion) {
  const todos = await getCollection('sitios', (e) => publicado(e) && (!seccion || e.data.seccion === seccion));
  return todos.sort((a, b) => b.data.fecha.valueOf() - a.data.fecha.valueOf());
}

export async function guias(seccion?: Seccion) {
  const todas = await getCollection('guias', (e) => publicado(e) && (!seccion || e.data.seccion === seccion));
  return todas.sort((a, b) => b.data.fecha.valueOf() - a.data.fecha.valueOf());
}

export async function viajes() {
  const todos = await getCollection('viajes', publicado);
  return todos.sort((a, b) => b.data.fecha.valueOf() - a.data.fecha.valueOf());
}

export async function miniatura(img: ImageMetadata, width = 400): Promise<string> {
  return (await getImage({ src: img, width, format: 'webp' })).src;
}

export async function sitiosLigeros(seccion: Seccion): Promise<SitioLigero[]> {
  const lista = await sitios(seccion);
  return Promise.all(
    lista.map(async (s) => ({
      slug: s.id,
      nombre: s.data.nombre,
      seccion: s.data.seccion,
      zona: s.data.zona,
      lugar: s.data.lugar,
      tipo: s.data.tipo,
      precio: s.data.precio,
      coords: s.data.coords as [number, number],
      portada: await miniatura(s.data.portada, 240),
      volveriamos: s.data.volveriamos,
    })),
  );
}

export const euros = (n: number) => '€'.repeat(n);
