import { describe, it, expect } from 'vitest';
import { filtrar, opciones, filtrosDesdeURL, filtrosAURL, type SitioLigero, type Filtros } from '../../src/lib/filtros';

const s = (slug: string, zona: 'capital' | 'provincia', lugar: string, tipo: string, precio: 1 | 2 | 3 | 4): SitioLigero => ({
  slug, nombre: slug, seccion: 'comer', zona, lugar, tipo, precio, coords: [42.6, -5.57], portada: '', volveriamos: false,
});
const sitios = [
  s('a', 'capital', 'Centro', 'Tapas', 1),
  s('b', 'capital', 'Húmedo', 'Cafetería', 2),
  s('c', 'provincia', 'Astorga', 'Asador', 3),
  s('d', 'provincia', 'Valdevimbre', 'Tapas', 2),
];
const ids = (r: SitioLigero[]) => r.map((x) => x.slug);

describe('filtrar', () => {
  it('sin filtros devuelve todos', () => expect(ids(filtrar(sitios, {}))).toEqual(['a', 'b', 'c', 'd']));
  it('por zona', () => expect(ids(filtrar(sitios, { zona: 'provincia' }))).toEqual(['c', 'd']));
  it('por tipo', () => expect(ids(filtrar(sitios, { tipo: 'Tapas' }))).toEqual(['a', 'd']));
  it('por varios precios', () => expect(ids(filtrar(sitios, { precio: [1, 2] }))).toEqual(['a', 'b', 'd']));
  it('combinados', () => expect(ids(filtrar(sitios, { zona: 'provincia', tipo: 'Tapas' }))).toEqual(['d']));
  it('sin coincidencias devuelve []', () => expect(filtrar(sitios, { tipo: 'Sushi' })).toEqual([]));
  it('ignora un lugar que no pertenece a la zona', () =>
    expect(ids(filtrar(sitios, { zona: 'capital', lugar: 'Astorga' }))).toEqual(['a', 'b']));
});

describe('opciones', () => {
  it('con zona capital no ofrece pueblos', () => {
    const o = opciones(sitios, { zona: 'capital' });
    expect(o.lugares).toEqual(['Centro', 'Húmedo']);
    expect(o.tipos).toEqual(['Cafetería', 'Tapas']);
    expect(o.precios).toEqual([1, 2]);
  });
});

describe('URL', () => {
  it('ida y vuelta', () => {
    const f: Filtros = { zona: 'provincia', lugar: 'Astorga', tipo: 'Asador', precio: [2, 3] };
    expect(filtrosDesdeURL(new URLSearchParams(filtrosAURL(f)))).toEqual(f);
  });
  it('filtros vacíos dan cadena vacía', () => expect(filtrosAURL({})).toBe(''));
  it('ignora precios no numéricos y zonas inventadas', () =>
    expect(filtrosDesdeURL(new URLSearchParams('precio=abc,2&zona=marte'))).toEqual({ precio: [2] }));
});
