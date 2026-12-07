import { describe, it, expect } from 'vitest';
import { z } from 'astro/zod';
import { esquemaSitio, esquemaViaje, esquemaGuia } from '../../src/lib/esquemas';

const image = () => z.string() as any;
const ctx = { image, sitioRef: z.string() };

const sitioBase = {
  nombre: 'Pangea',
  seccion: 'comer',
  zona: 'capital',
  lugar: 'Centro',
  tipo: 'Cafetería',
  precio: 1,
  direccion: 'Plaza de San Marcelo, León',
  coords: [42.5985, -5.5703],
  portada: 'x.jpg',
  volveriamos: true,
  fecha: '2026-11-30',
};

const errores = (r: { success: boolean; error?: z.ZodError }) =>
  r.success ? [] : r.error!.issues.map((i) => `${i.path.join('.')}: ${i.message}`);

describe('esquemaSitio', () => {
  const s = esquemaSitio(ctx);
  it('acepta un sitio válido', () => {
    expect(s.safeParse(sitioBase).success).toBe(true);
  });
  it('exige dirección', () => {
    const { direccion, ...sin } = sitioBase;
    expect(errores(s.safeParse(sin)).some((e) => e.startsWith('direccion'))).toBe(true);
  });
  it('rechaza coordenadas invertidas', () => {
    expect(s.safeParse({ ...sitioBase, coords: [-5.5703, 42.5985], zona: 'provincia' }).success).toBe(false);
  });
  it('rechaza un sitio "capital" fuera de León capital', () => {
    const r = s.safeParse({ ...sitioBase, coords: [42.4589, -6.0563] });
    expect(errores(r).join()).toContain('fuera de León capital');
  });
  it('acepta Astorga como provincia', () => {
    expect(s.safeParse({ ...sitioBase, zona: 'provincia', coords: [42.4589, -6.0563] }).success).toBe(true);
  });
  it('rechaza precio 5', () => {
    expect(s.safeParse({ ...sitioBase, precio: 5 }).success).toBe(false);
  });
  it('rechaza un reel que no es de Instagram', () => {
    expect(s.safeParse({ ...sitioBase, reel: 'https://youtube.com/x' }).success).toBe(false);
  });
  it('acepta un reel de Instagram', () => {
    expect(s.safeParse({ ...sitioBase, reel: 'https://www.instagram.com/reel/ABC123/' }).success).toBe(true);
  });
});

describe('esquemaViaje', () => {
  const v = esquemaViaje(ctx);
  const viaje = {
    destino: 'Oporto', fecha: '2026-10-01', duracion: '3 días', portada: 'x.jpg',
    descripcion: 'd', consejos: [],
    recomendaciones: [{ nombre: 'A', categoria: 'comer', coords: [41.14, -8.61], nota: 'n' }],
  };
  it('acepta un viaje válido', () => {
    expect(v.safeParse(viaje).success).toBe(true);
  });
  it('rechaza un viaje sin recomendaciones', () => {
    expect(v.safeParse({ ...viaje, recomendaciones: [] }).success).toBe(false);
  });
});

describe('esquemaGuia', () => {
  const g = esquemaGuia(ctx);
  it('exige al menos dos sitios', () => {
    const guia = { titulo: 't', seccion: 'comer', sitios: ['a'], portada: 'x.jpg', fecha: '2026-11-01', descripcion: 'd' };
    expect(g.safeParse(guia).success).toBe(false);
    expect(g.safeParse({ ...guia, sitios: ['a', 'b'] }).success).toBe(true);
  });
});

describe('esquemaViaje: coordenadas', () => {
  const v = esquemaViaje(ctx);
  const rec = (nombre: string, coords: number[]) => ({ nombre, categoria: 'comer', coords, nota: 'n' });
  const viaje = { destino: 'Oporto', fecha: '2026-10-01', duracion: '3 días', portada: 'x.jpg', descripcion: 'd', consejos: [] };
  it('rechaza una recomendación con lat y lng invertidas', () => {
    const r = v.safeParse({ ...viaje, recomendaciones: [rec('A', [41.15, -8.61]), rec('B', [41.14, -8.62]), rec('C', [-8.61, 41.15])] });
    expect(r.success).toBe(false);
    expect(errores(r).join()).toContain('lejos del resto');
  });
  it('acepta recomendaciones cercanas entre sí', () => {
    expect(v.safeParse({ ...viaje, recomendaciones: [rec('A', [41.15, -8.61]), rec('B', [41.10, -8.65])] }).success).toBe(true);
  });
});
