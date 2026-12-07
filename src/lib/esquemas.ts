import { z } from 'astro/zod';
import { CAJA_LEON_CAPITAL, CAJA_PROVINCIA_LEON, dentroDeCaja } from './zonas';

type Ctx<I extends z.ZodType, R extends z.ZodType> = { image: () => I; sitioRef: R };

const coords = z.tuple([z.number().min(-90).max(90), z.number().min(-180).max(180)]);
const urlInstagram = z.url().regex(/^https:\/\/(www\.)?instagram\.com\//, 'Debe ser un enlace de instagram.com');
const fecha = z.coerce.date();

export const esquemaSitio = <I extends z.ZodType, R extends z.ZodType>({ image }: Ctx<I, R>) =>
  z
    .object({
      nombre: z.string().min(1),
      seccion: z.enum(['comer', 'plan']),
      zona: z.enum(['capital', 'provincia']),
      lugar: z.string().min(1),
      tipo: z.string().min(1),
      precio: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
      direccion: z.string().min(1),
      coords,
      horario: z.string().optional(),
      pedir: z.array(z.string()).optional(),
      reel: urlInstagram.optional(),
      portada: image(),
      volveriamos: z.boolean().default(false),
      fecha,
      instagram: urlInstagram.optional(),
      porConfirmar: z.array(z.enum(['horario', 'precio'])).optional(),
      borrador: z.boolean().default(false),
    })
    .superRefine((s, ctx) => {
      if (s.zona === 'capital' && !dentroDeCaja(s.coords as [number, number], CAJA_LEON_CAPITAL)) {
        ctx.addIssue({ code: 'custom', path: ['coords'], message: 'Coordenadas fuera de León capital: ¿zona "provincia" o coordenadas invertidas?' });
      }
      if (s.zona === 'provincia' && !dentroDeCaja(s.coords as [number, number], CAJA_PROVINCIA_LEON)) {
        ctx.addIssue({ code: 'custom', path: ['coords'], message: 'Coordenadas fuera de la provincia de León: ¿coordenadas invertidas?' });
      }
    });

export const esquemaGuia = <I extends z.ZodType, R extends z.ZodType>({ image, sitioRef }: Ctx<I, R>) =>
  z.object({
    titulo: z.string().min(1),
    seccion: z.enum(['comer', 'plan']),
    sitios: z.array(sitioRef).min(2),
    portada: image(),
    fecha,
    descripcion: z.string().min(1),
    borrador: z.boolean().default(false),
  });

export const esquemaViaje = <I extends z.ZodType, R extends z.ZodType>({ image }: Ctx<I, R>) =>
  z.object({
    destino: z.string().min(1),
    fecha,
    duracion: z.string().min(1),
    video: urlInstagram.optional(),
    portada: image(),
    descripcion: z.string().min(1),
    recomendaciones: z
      .array(
        z.object({
          nombre: z.string().min(1),
          categoria: z.enum(['comer', 'ver', 'dormir']),
          coords,
          nota: z.string().min(1),
          foto: image().optional(),
        }),
      )
      .min(1),
    consejos: z.array(z.string()).default([]),
    borrador: z.boolean().default(false),
  });
