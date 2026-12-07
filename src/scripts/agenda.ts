import { etiquetaFecha, grupo, hoyEnMadrid, ordenarPorProximo, vigente, type Fechas } from '../lib/agenda';

const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const fechasDe = (el: HTMLElement): Fechas => JSON.parse(el.dataset.fechas!);
const tituloDe = (el: HTMLElement) => el.querySelector('.titulo')?.textContent ?? '';

/** Oculta las entradas pasadas, actualiza su fecha y devuelve las vigentes en orden. */
export function actualizarEntradas(raiz: ParentNode, hoy: string): HTMLElement[] {
  const todas = [...raiz.querySelectorAll<HTMLElement>('[data-evento]')];
  for (const el of todas) {
    const f = fechasDe(el);
    const ok = vigente(f, hoy);
    el.hidden = !ok;
    if (!ok) continue;
    const e = etiquetaFecha(f, hoy);
    el.querySelector('[data-dia-grande]')!.textContent = e.grande;
    el.querySelector('[data-dia-peque]')!.textContent = e.peque;
  }
  return ordenarPorProximo(todas, fechasDe, tituloDe, hoy);
}

export function iniciarAgenda() {
  const raiz = document.querySelector<HTMLElement>('[data-agenda]');
  if (!raiz) return;
  const hoy = hoyEnMadrid(new Date());
  const grupos = Object.fromEntries(
    [...raiz.querySelectorAll<HTMLElement>('[data-grupo]')].map((g) => [g.dataset.grupo!, g]),
  );
  const vacio = raiz.querySelector<HTMLElement>('[data-vacio]')!;
  const botones = [...raiz.querySelectorAll<HTMLButtonElement>('button[data-tipo], button[data-zona]')];

  // Recoloca cada entrada vigente en su grupo, en orden.
  const vigentes = actualizarEntradas(raiz, hoy);
  for (const el of vigentes) grupos[grupo(fechasDe(el), hoy)].querySelector('[data-lista]')!.append(el);
  const d = new Date(`${hoy}T12:00:00Z`);
  grupos.hoy.querySelector('h2')!.textContent = `Hoy · ${DIAS[d.getUTCDay()]} ${d.getUTCDate()} ${MESES[d.getUTCMonth()]}`;

  const params = new URLSearchParams(location.search);
  let tipo = params.get('tipo') ?? '';
  let zona = params.get('zona') ?? '';

  const pintar = () => {
    let visibles = 0;
    for (const el of vigentes) {
      const ok = (!tipo || el.dataset.tipos!.split(' ').includes(tipo)) && (!zona || el.dataset.zona === zona);
      el.hidden = !ok;
      if (ok) visibles++;
    }
    for (const g of Object.values(grupos)) g.hidden = !g.querySelector('[data-evento]:not([hidden])');
    vacio.hidden = vigentes.length > 0;
    raiz.querySelector<HTMLElement>('[data-sin-filtro]')!.hidden = vigentes.length === 0 || visibles > 0;
    for (const b of botones) {
      const activo = b.dataset.tipo !== undefined
        ? b.dataset.tipo === tipo && (tipo !== '' || zona === '')
        : b.dataset.zona === zona;
      b.setAttribute('aria-pressed', String(activo));
      b.classList.toggle('chip--outline', !activo);
    }
    const qs = new URLSearchParams();
    if (tipo) qs.set('tipo', tipo);
    if (zona) qs.set('zona', zona);
    const s = qs.toString();
    history.replaceState(null, '', s ? `?${s}` : location.pathname);
  };

  for (const b of botones) {
    b.addEventListener('click', () => {
      if (b.dataset.zona !== undefined) zona = zona === b.dataset.zona ? '' : b.dataset.zona;
      else if (b.dataset.tipo === '') { tipo = ''; zona = ''; }
      else tipo = tipo === b.dataset.tipo ? '' : b.dataset.tipo!;
      pintar();
    });
  }
  pintar();
}
