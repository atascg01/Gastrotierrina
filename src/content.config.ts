import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { existeSitio, idDeArchivo } from './lib/ids';
import { z } from 'astro/zod';
import { esquemaSitio, esquemaGuia, esquemaViaje, esquemaNovedad, esquemaEvento } from './lib/esquemas';

/** Las pruebas construyen la web con tests/fixtures/contenido (GT_CONTENIDO); producción usa src/content. */
const BASE = process.env.GT_CONTENIDO ?? './src/content';

const sitios = defineCollection({
  loader: glob({ pattern: '**/*.md', base: `${BASE}/sitios`, generateId: ({ entry }) => idDeArchivo(entry) }),
  schema: ({ image }) => esquemaSitio({ image, sitioRef: reference('sitios') }),
});

const guias = defineCollection({
  loader: glob({ pattern: '**/*.md', base: `${BASE}/guias`, generateId: ({ entry }) => idDeArchivo(entry) }),
  schema: ({ image }) => esquemaGuia({ image, sitioRef: sitioExistente() }),
});

const viajes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: `${BASE}/viajes`, generateId: ({ entry }) => idDeArchivo(entry) }),
  schema: ({ image }) => esquemaViaje({ image, sitioRef: reference('sitios') }),
});

const novedades = defineCollection({
  loader: glob({ pattern: '**/*.md', base: `${BASE}/novedades`, generateId: ({ entry }) => idDeArchivo(entry) }),
  schema: ({ image }) => esquemaNovedad({ image, sitioRef: reference('sitios') }),
});

const eventos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: `${BASE}/eventos`, generateId: ({ entry }) => idDeArchivo(entry) }),
  schema: ({ image }) => esquemaEvento({ image, sitioRef: sitioExistente() }),
});

/** Astro solo avisa de referencias rotas; esto las convierte en error de build. */
const sitioExistente = () =>
  z
    .string()
    .refine((slug) => existeSitio(`${BASE}/sitios`, slug), {
      message: `No existe ninguna ficha con ese slug en ${BASE}/sitios/`,
    })
    .pipe(reference('sitios'));

export const collections = { sitios, guias, viajes, novedades, eventos };
