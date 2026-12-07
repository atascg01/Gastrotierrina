type Sitio = {
  nombre: string; seccion: 'comer' | 'plan'; tipo: string; precio: number; direccion: string; lugar: string;
  coords: [number, number] | number[]; horario?: string; fecha: Date;
};

const euros = (n: number) => '€'.repeat(n);

export function jsonLdSitio(s: Sitio, url: string, imagen: string): object {
  return {
    '@context': 'https://schema.org',
    '@type': s.seccion === 'comer' ? 'Restaurant' : 'TouristAttraction',
    name: s.nombre,
    url,
    image: imagen,
    ...(s.seccion === 'comer' ? { servesCuisine: s.tipo, priceRange: euros(s.precio) } : {}),
    address: { '@type': 'PostalAddress', streetAddress: s.direccion, addressLocality: s.lugar, addressRegion: 'León', addressCountry: 'ES' },
    geo: { '@type': 'GeoCoordinates', latitude: s.coords[0], longitude: s.coords[1] },
    ...(s.horario ? { openingHours: s.horario } : {}),
  };
}

export function jsonLdGuia(
  g: { titulo: string; descripcion: string; fecha: Date },
  url: string,
  imagen: string,
  items: { nombre: string; url: string }[],
): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: g.titulo,
    description: g.descripcion,
    datePublished: g.fecha.toISOString(),
    image: imagen,
    url,
    author: { '@type': 'Organization', name: 'Gastrotierrina', url: 'https://gastrotierrina.com/' },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.nombre, url: it.url })),
    },
  };
}

export function jsonLdViaje(
  v: { destino: string; descripcion: string; recomendaciones: { nombre: string; coords: number[] }[] },
  url: string,
  imagen: string,
): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name: v.destino,
    description: v.descripcion,
    image: imagen,
    url,
    itinerary: {
      '@type': 'ItemList',
      itemListElement: v.recomendaciones.map((r, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: { '@type': 'Place', name: r.nombre, geo: { '@type': 'GeoCoordinates', latitude: r.coords[0], longitude: r.coords[1] } },
      })),
    },
  };
}

const AUTOR = { '@type': 'Organization', name: 'Gastrotierrina', url: 'https://gastrotierrina.com/' };

export function jsonLdNoticia(n: { titulo: string; resumen: string; fecha: Date }, url: string, imagen: string): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: n.titulo,
    description: n.resumen,
    datePublished: n.fecha.toISOString(),
    image: imagen,
    url,
    author: AUTOR,
  };
}

export type EventoJsonLd = {
  titulo: string; inicio: string; fin: string; lugar: string; municipio: string; gratis: boolean; enlace: string; url: string;
};

export function jsonLdAgenda(items: EventoJsonLd[]): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: items.map((e, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'Event',
        name: e.titulo,
        startDate: e.inicio,
        endDate: e.fin,
        url: e.url,
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        location: {
          '@type': 'Place',
          name: e.lugar,
          address: { '@type': 'PostalAddress', addressLocality: e.municipio, addressRegion: 'León', addressCountry: 'ES' },
        },
        isAccessibleForFree: e.gratis,
        offers: { '@type': 'Offer', url: e.enlace },
      },
    })),
  };
}

export function jsonLdServicio(url: string): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Te ayudo a planificar tu viaje',
    url,
    provider: AUTOR,
    areaServed: ['León', 'Cualquier destino'],
  };
}
