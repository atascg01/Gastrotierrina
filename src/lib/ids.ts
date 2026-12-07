import { readdirSync, existsSync } from 'node:fs';
import { slugify } from './slug';

/** Id (y URL) de una ficha a partir de su archivo: sin tildes, ñ ni mayúsculas, igual en Windows y en Linux. */
export function idDeArchivo(ruta: string): string {
  const nombre = ruta.split(/[\/]/).pop()!.replace(/\.md$/i, '');
  return slugify(nombre);
}

export function existeSitio(dirSitios: string, id: string): boolean {
  if (!existsSync(dirSitios)) return false;
  return readdirSync(dirSitios, { recursive: true })
    .map(String)
    .filter((f) => f.endsWith('.md'))
    .some((f) => idDeArchivo(f) === id);
}
