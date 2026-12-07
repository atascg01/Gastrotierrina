import { hoyEnMadrid, novedadesOrdenadas, paraPortada, type Fechas } from '../lib/agenda';
import { actualizarEntradas } from './agenda';

/** Reordena las novedades con la fecha del visitante (la fijada caduca sola) y muestra las `max` primeras. */
export function ordenarNovedades(raiz: ParentNode, hoy: string, max = Infinity) {
  const lista = raiz.querySelector<HTMLElement>('[data-novedades]');
  if (!lista) return;
  const items = [...lista.querySelectorAll<HTMLElement>('[data-novedad]')];
  const orden = novedadesOrdenadas(items, (el) => el.dataset.fecha!, (el) => el.dataset.fijadaHasta || undefined, hoy);
  orden.forEach((el, i) => {
    lista.append(el);
    el.hidden = i >= max;
    const f = el.querySelector<HTMLElement>('[data-fijada]');
    if (f) f.hidden = el.dataset.fijadaHasta! < hoy;
  });
}

export function iniciarPortada() {
  const hoy = hoyEnMadrid(new Date());
  ordenarNovedades(document, hoy, 3);
  const semana = document.querySelector<HTMLElement>('[data-esta-semana]');
  if (!semana) return;
  const vigentes = paraPortada(actualizarEntradas(semana, hoy), (el) => JSON.parse(el.dataset.fechas!) as Fechas, (el) => el.querySelector('.titulo')?.textContent ?? '', hoy);
  const lista = semana.querySelector('[data-lista]')!;
  vigentes.forEach((el, i) => {
    lista.append(el);
    el.hidden = i >= 4;
  });
  semana.hidden = vigentes.length === 0;
}
