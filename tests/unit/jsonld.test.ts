import { it, expect } from 'vitest';
import { jsonLdSitio, jsonLdGuia, jsonLdViaje } from '../../src/lib/jsonld';

const sitio = {
  nombre: 'Pangea', seccion: 'comer', zona: 'capital', lugar: 'Centro', tipo: 'Cafetería', precio: 2,
  direccion: 'Plaza de San Marcelo, León', coords: [42.5985, -5.5703], volveriamos: true,
  fecha: new Date('2026-11-30'), borrador: false,
} as any;

it('un sitio de comer es un Restaurant con priceRange y geo', () => {
  const j: any = jsonLdSitio(sitio, 'https://gastrotierrina.com/donde-comer/pangea/', 'https://x/img.jpg');
  expect(j['@type']).toBe('Restaurant');
  expect(j.priceRange).toBe('€€');
  expect(j.geo.latitude).toBe(42.5985);
  expect(j.geo.longitude).toBe(-5.5703);
  expect(j.address.streetAddress).toBe('Plaza de San Marcelo, León');
  expect(j).not.toHaveProperty('openingHours');
});

it('un plan es TouristAttraction y el horario se incluye si existe', () => {
  const j: any = jsonLdSitio({ ...sitio, seccion: 'plan', horario: 'L–D 10–14' }, 'u', 'i');
  expect(j['@type']).toBe('TouristAttraction');
  expect(j.openingHours).toBe('L–D 10–14');
});

it('una guía es un Article con ItemList en orden', () => {
  const j: any = jsonLdGuia({ titulo: 'G', descripcion: 'd', fecha: new Date('2026-12-01') } as any, 'u', 'i', [
    { nombre: 'A', url: 'ua' }, { nombre: 'B', url: 'ub' },
  ]);
  expect(j['@type']).toBe('Article');
  expect(j.mainEntity.itemListElement.map((x: any) => [x.position, x.name])).toEqual([[1, 'A'], [2, 'B']]);
});

it('un viaje es un TouristTrip con itinerario', () => {
  const j: any = jsonLdViaje({ destino: 'Oporto', descripcion: 'd', recomendaciones: [{ nombre: 'X', coords: [41, -8] }] } as any, 'u', 'i');
  expect(j['@type']).toBe('TouristTrip');
  expect(j.itinerary.itemListElement[0].item.name).toBe('X');
});
