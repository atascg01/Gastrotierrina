import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { arreglarTextoMeta } from '../../scripts/lib/meta-texto';
import { leerPublicaciones, proponer, aCSV } from '../../scripts/inventario';

const DIR = 'tests/fixtures/instagram';

describe('arreglarTextoMeta', () => {
  it('repara tildes', () => expect(arreglarTextoMeta('cafeterÃ\u00ada')).toBe('cafetería'));
  it('repara emojis', () => expect(arreglarTextoMeta('\u00f0\u009f\u008d\u00b3')).toBe('🍳'));
  it('no toca texto ya correcto', () => {
    expect(arreglarTextoMeta('cafetería')).toBe('cafetería');
    expect(arreglarTextoMeta('León 🍳')).toBe('León 🍳');
  });
});

describe('leerPublicaciones', () => {
  it('lee posts y reels ordenados por fecha, con el texto arreglado', () => {
    const p = leerPublicaciones(DIR);
    expect(p.map((x) => x.tipo)).toEqual(['reel', 'post', 'post']);
    expect(p[1].texto).toContain('cafetería Ney 🍳');
    expect(p[0].texto).toContain('Día 5');
    expect(p[2].archivos).toEqual(['media/posts/202611/b.jpg']);
    expect(p[0].fecha.toISOString()).toBe(new Date(1764900000 * 1000).toISOString());
  });
  it('nunca abre los mensajes privados', () => {
    const leidos: string[] = [];
    leerPublicaciones(DIR, (ruta) => { leidos.push(ruta); return readFileSync(ruta, 'utf8'); });
    expect(leidos.length).toBeGreaterThan(0);
    expect(leidos.some((r) => /messages|inbox/.test(r))).toBe(false);
    expect(leidos.every((r) => /your_instagram_activity\/(content|media)\//.test(r.replaceAll('\\', '/')))).toBe(true);
  });
});

describe('proponer', () => {
  const base = { fecha: new Date(), tipo: 'post' as const, archivos: [] };
  it('detecta un viaje', () => expect(proponer({ ...base, texto: 'Escapada a Oporto' }).seccion).toBe('viaje'));
  it('detecta comer y la @mención como sitio', () => {
    const r = proponer({ ...base, texto: 'Desayuno con @latostarica en León' });
    expect(r).toMatchObject({ sitio: '@latostarica', seccion: 'comer', zona: 'capital' });
  });
  it('si no sabe, pone ?', () => expect(proponer({ ...base, texto: 'Hola' })).toEqual({ sitio: '?', seccion: '?', zona: '?' }));
});

describe('aCSV', () => {
  it('usa ; y escapa comillas, ; y saltos de línea', () => {
    const csv = aCSV([{ fecha: new Date('2026-12-01T10:00:00Z'), tipo: 'post', texto: 'a;b "c"\nd', archivos: ['x.jpg'] }]);
    expect(csv.startsWith('\uFEFFfecha;tipo;')).toBe(true);
    expect(csv).toContain('"a;b ""c""\nd"');
  });
});

describe('escribirInventario', () => {
  it('escribe el CSV en UTF-8 con BOM y crea la carpeta', async () => {
    const { mkdtempSync, readFileSync: leer } = await import('node:fs');
    const { join } = await import('node:path');
    const { tmpdir } = await import('node:os');
    const { escribirInventario } = await import('../../scripts/inventario');
    const salida = join(mkdtempSync(join(tmpdir(), 'gt-')), 'import', 'inventario.csv');
    escribirInventario(DIR, salida);
    const bytes = leer(salida);
    expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(bytes.toString('utf8')).toContain('cafetería Ney 🍳');
  });
});
