import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { existsSync } from 'node:fs';
import { z } from 'astro/zod';
import { esquemaSitio, esquemaGuia, esquemaViaje } from './lib/esquemas';

const sitios = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/sitios' }),
  schema: ({ image }) => esquemaSitio({ image, sitioRef: reference('sitios') }),
});

const guias = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/guias' }),
  schema: ({ image }) => esquemaGuia({ image, sitioRef: sitioExistente() }),
});

const viajes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/viajes' }),
  schema: ({ image }) => esquemaViaje({ image, sitioRef: reference('sitios') }),
});

/** Astro solo avisa de referencias rotas; esto las convierte en error de build. */
const sitioExistente = () =>
  z
    .string()
    .refine((slug) => existsSync(`./src/content/sitios/${slug}.md`), {
      message: 'No existe ninguna ficha con ese slug en src/content/sitios/',
    })
    .pipe(reference('sitios'));

export const collections = { sitios, guias, viajes };
