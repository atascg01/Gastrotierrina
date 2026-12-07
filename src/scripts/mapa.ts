import { textoSitios } from '../lib/texto';
import type { PuntoMapa } from '../components/MapaPapel.astro';

type Estado = { ids: string[] | null };
const estado: Estado = { ids: null };

window.addEventListener('gt:filtrar', (e) => {
  estado.ids = (e as CustomEvent<{ ids: string[] }>).detail.ids;
});

const escapar = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

async function montar(el: HTMLElement) {
  const [{ default: L }] = await Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]);
  const puntos: PuntoMapa[] = JSON.parse(el.dataset.puntos ?? '[]');
  const nPolaroids = Number(el.dataset.polaroids ?? 0);

  const mapa = L.map(el, { scrollWheelZoom: false, zoomControl: true, attributionControl: true });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(mapa);

  const capas = puntos.map((p, i) => {
    const clase = `gt-pin gt-pin--${p.color}${p.numero ? ' gt-pin--num' : ''}`;
    const marcador = L.marker(p.coords, {
      icon: L.divIcon({ className: clase, html: `<i></i>${p.numero ?? ''}`, iconSize: undefined }),
      title: p.titulo,
      alt: p.titulo,
      keyboard: true,
    });
    const foto = p.foto ? `<img src="${escapar(p.foto)}" alt="">` : '';
    const enlace = p.href ? `<a href="${escapar(p.href)}">Ver ficha →</a>` : '';
    marcador.bindPopup(`<div class="gt-popup">${foto}<div><b>${escapar(p.titulo)}</b>${enlace}</div></div>`);
    const extra =
      i < nPolaroids && p.foto
        ? L.marker(p.coords, {
            interactive: false,
            zIndexOffset: -1000,
            icon: L.divIcon({
              className: 'gt-polaroid',
              html: `<div style="rotate:${i % 2 ? 4 : -5}deg"><img src="${escapar(p.foto)}" alt=""><span>${escapar(p.titulo)}</span></div>`,
              iconAnchor: i % 2 ? [-14, 60] : [106, 70],
            }),
          })
        : null;
    return { id: p.id, coords: p.coords, marcador, extra };
  });

  const aplicar = (ids: string[] | null) => {
    const visibles = capas.filter((c) => !ids || ids.includes(c.id));
    for (const c of capas) {
      const ver = visibles.includes(c);
      for (const capa of [c.marcador, c.extra]) {
        if (!capa) continue;
        if (ver && !mapa.hasLayer(capa)) capa.addTo(mapa);
        if (!ver && mapa.hasLayer(capa)) mapa.removeLayer(capa);
      }
    }
    encuadrar(visibles.length ? visibles.map((c) => c.coords) : capas.map((c) => c.coords));
  };

  const encuadrar = (coords: [number, number][]) => {
    if (!coords.length) return mapa.setView([42.5987, -5.5671], 13);
    if (coords.length === 1) return mapa.setView(coords[0], 15);
    mapa.fitBounds(L.latLngBounds(coords), { padding: [36, 36], maxZoom: 16 });
  };

  aplicar(estado.ids);
  window.addEventListener('gt:filtrar', (e) => aplicar((e as CustomEvent<{ ids: string[] }>).detail.ids));
}

// La etiqueta se actualiza aunque el mapa aún no se haya montado (carga perezosa).
window.addEventListener('gt:filtrar', (e) => {
  const n = (e as CustomEvent<{ ids: string[] }>).detail.ids.length;
  document.querySelectorAll('[data-seccion] .mapa-etiqueta').forEach((el) => (el.textContent = textoSitios(n)));
});

export function montarMapas() {
  const lienzos = document.querySelectorAll<HTMLElement>('.mapa-lienzo:not([data-montado])');
  const io = new IntersectionObserver(
    (entradas) => {
      for (const e of entradas) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        montar(e.target as HTMLElement);
      }
    },
    { rootMargin: '200px' },
  );
  lienzos.forEach((l) => {
    l.dataset.montado = '';
    io.observe(l);
  });
}
