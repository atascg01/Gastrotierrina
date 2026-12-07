import { describe, it, expect } from 'vitest';
import { z } from 'astro/zod';
import { esquemaSitio, esquemaViaje, esquemaGuia, esquemaEvento, esquemaNovedad } from '../../src/lib/esquemas';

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

describe('esquemaEvento', () => {
  const e = esquemaEvento(ctx);
  const eventoBase = {
    titulo: 'Cena con velas', inicio: '2099-06-23', hora: '20:30', lugar: 'Real Colegiata', municipio: 'León',
    zona: 'capital', coords: [42.6006, -5.5713], tipos: ['cena', 'musica'], precio: '85 €', gratis: false,
    enlace: 'https://example.com/reservas', fuente: 'https://example.com/noticia',
  };
  it('acepta un evento válido', () => expect(errores(e.safeParse(eventoBase))).toEqual([]));
  it('rechaza inicio y fechas a la vez', () =>
    expect(errores(e.safeParse({ ...eventoBase, fechas: ['2099-06-24'] })).join()).toContain('no las dos cosas'));
  it('rechaza un evento sin inicio ni fechas', () => {
    const { inicio, ...sin } = eventoBase;
    expect(errores(e.safeParse(sin)).join()).toContain('no las dos cosas');
  });
  it('rechaza fin < inicio', () =>
    expect(errores(e.safeParse({ ...eventoBase, fin: '2099-06-22' })).join()).toContain('fin es anterior a inicio'));
  it('rechaza fechas desordenadas', () => {
    const { inicio, ...sin } = eventoBase;
    expect(errores(e.safeParse({ ...sin, fechas: ['2099-06-12', '2099-06-07'] })).join()).toContain('en orden y sin repetir');
  });
  it('acepta fechas sueltas ordenadas', () => {
    const { inicio, ...sin } = eventoBase;
    expect(e.safeParse({ ...sin, fechas: ['2099-06-07', '2099-06-12'] }).success).toBe(true);
  });
  it('rechaza gratis con precio', () =>
    expect(errores(e.safeParse({ ...eventoBase, gratis: true })).join()).toContain('deja precio vacío'));
  it('rechaza coords de capital fuera de León capital', () =>
    expect(errores(e.safeParse({ ...eventoBase, coords: [42.4589, -6.0563] })).join()).toContain('fuera de León capital'));
  it('exige enlace y fuente', () => {
    const { enlace, fuente, ...sin } = eventoBase;
    const es = errores(e.safeParse(sin));
    expect(es.some((x) => x.startsWith('enlace'))).toBe(true);
    expect(es.some((x) => x.startsWith('fuente'))).toBe(true);
  });
  it('rechaza tipos vacíos', () => expect(e.safeParse({ ...eventoBase, tipos: [] }).success).toBe(false));
});

describe('esquemaNovedad', () => {
  const n = esquemaNovedad(ctx);
  const base = { titulo: 'Calendario de Adviento', fecha: '2026-12-01', resumen: '24 sorteos.' };
  it('acepta una novedad sin portada', () => expect(errores(n.safeParse(base))).toEqual([]));
  it('rechaza un resumen de 201 caracteres', () => expect(n.safeParse({ ...base, resumen: 'x'.repeat(201) }).success).toBe(false));
  it('rechaza reel que no es de instagram', () => expect(n.safeParse({ ...base, reel: 'https://youtube.com/x' }).success).toBe(false));
});
