import { it, expect } from 'vitest';
import { jsonLdSitio, jsonLdGuia, jsonLdViaje, jsonLdAgenda, jsonLdNoticia, jsonLdServicio } from '../../src/lib/jsonld';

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

it('la agenda es un ItemList de Event con fechas, lugar y oferta', () => {
  const j: any = jsonLdAgenda([
    { titulo: 'Cena', inicio: '2099-06-23', fin: '2099-06-23', lugar: 'Real Colegiata', municipio: 'León', gratis: false, enlace: 'https://example.com/r', url: 'https://gastrotierrina.com/agenda/' },
  ]);
  const ev = j.itemListElement[0].item;
  expect(j['@type']).toBe('ItemList');
  expect(ev['@type']).toBe('Event');
  expect(ev.startDate).toBe('2099-06-23');
  expect(ev.isAccessibleForFree).toBe(false);
  expect(ev.location.address.addressLocality).toBe('León');
  expect(ev.offers.url).toBe('https://example.com/r');
  expect(ev.eventStatus).toBe('https://schema.org/EventScheduled');
});

it('una noticia es un BlogPosting', () => {
  const j: any = jsonLdNoticia({ titulo: 'T', resumen: 'R', fecha: new Date('2026-12-01') }, 'https://x/', 'https://x/i.jpg');
  expect(j['@type']).toBe('BlogPosting');
  expect(j.headline).toBe('T');
  expect(j.datePublished).toBe('2026-12-01T00:00:00.000Z');
});

it('planifica es un Service de Gastrotierrina', () => {
  const j: any = jsonLdServicio('https://gastrotierrina.com/planifica-tu-viaje/');
  expect(j['@type']).toBe('Service');
  expect(j.areaServed).toEqual(['León', 'Cualquier destino']);
});
