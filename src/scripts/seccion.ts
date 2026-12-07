import { filtrar, opciones, filtrosDesdeURL, filtrosAURL, type Filtros, type SitioLigero } from '../lib/filtros';

export function iniciarSeccion() {
  const raiz = document.querySelector<HTMLElement>('[data-seccion]');
  if (!raiz) return;
  const sitios: SitioLigero[] = JSON.parse(raiz.querySelector('[data-sitios]')!.textContent!);
  const tarjetas = [...raiz.querySelectorAll<HTMLElement>('[data-sitio]')];
  const vacio = raiz.querySelector<HTMLElement>('[data-vacio]')!;
  const botones = [...raiz.querySelectorAll<HTMLButtonElement>('button[data-f]')];
  const select = raiz.querySelector<HTMLSelectElement>('select[data-f="lugar"]');
  let f: Filtros = filtrosDesdeURL(new URLSearchParams(location.search));

  const pintar = () => {
    const ids = filtrar(sitios, f).map((s) => s.slug);
    for (const t of tarjetas) t.hidden = !ids.includes(t.dataset.sitio!);
    vacio.hidden = ids.length > 0;

    const o = opciones(sitios, f);
    for (const b of botones) {
      const { f: campo, v } = b.dataset;
      const activo =
        campo === 'zona' ? (f.zona ?? '') === v :
        campo === 'tipo' ? f.tipo === v :
        (f.precio ?? []).includes(Number(v));
      b.classList.toggle('chip--outline', !activo);
      b.setAttribute('aria-pressed', String(activo));
      if (campo === 'tipo') b.hidden = !o.tipos.includes(v!) && !activo;
    }
    if (select) {
      for (const op of select.options) if (op.value) op.disabled = !o.lugares.includes(op.value);
      select.value = f.lugar && o.lugares.includes(f.lugar) ? f.lugar : '';
    }

    const qs = filtrosAURL(f);
    history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
    window.dispatchEvent(new CustomEvent('gt:filtrar', { detail: { ids } }));
  };

  for (const b of botones) {
    b.addEventListener('click', () => {
      const { f: campo, v } = b.dataset;
      if (campo === 'zona') {
        f = { ...f, zona: (v || undefined) as Filtros['zona'], lugar: undefined };
      } else if (campo === 'tipo') {
        f = { ...f, tipo: f.tipo === v ? undefined : v };
      } else {
        const n = Number(v);
        const p = f.precio ?? [];
        f = { ...f, precio: p.includes(n) ? p.filter((x) => x !== n) : [...p, n].sort() };
      }
      pintar();
    });
  }
  select?.addEventListener('change', () => {
    f = { ...f, lugar: select.value || undefined };
    pintar();
  });
  raiz.querySelector('[data-quitar]')?.addEventListener('click', () => {
    f = {};
    pintar();
  });

  pintar();
}
