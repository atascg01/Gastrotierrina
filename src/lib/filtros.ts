export type Zona = 'capital' | 'provincia';
export type Precio = 1 | 2 | 3 | 4;

export type SitioLigero = {
  slug: string;
  nombre: string;
  seccion: 'comer' | 'plan';
  zona: Zona;
  lugar: string;
  tipo: string;
  precio: Precio;
  coords: [number, number];
  portada: string;
  volveriamos: boolean;
};

export type Filtros = { zona?: Zona; lugar?: string; tipo?: string; precio?: number[] };

const orden = new Intl.Collator('es').compare;

export function filtrar(sitios: SitioLigero[], f: Filtros): SitioLigero[] {
  const lugarValido = f.lugar && sitios.some((s) => s.lugar === f.lugar && (!f.zona || s.zona === f.zona));
  return sitios.filter(
    (s) =>
      (!f.zona || s.zona === f.zona) &&
      (!lugarValido || s.lugar === f.lugar) &&
      (!f.tipo || s.tipo === f.tipo) &&
      (!f.precio?.length || f.precio.includes(s.precio)),
  );
}

export function opciones(sitios: SitioLigero[], f: Filtros) {
  const base = sitios.filter((s) => !f.zona || s.zona === f.zona);
  const unicos = <T,>(xs: T[]) => [...new Set(xs)];
  return {
    lugares: unicos(base.map((s) => s.lugar)).sort(orden),
    tipos: unicos(base.map((s) => s.tipo)).sort(orden),
    precios: unicos(base.map((s) => s.precio)).sort((a, b) => a - b),
  };
}

export function filtrosDesdeURL(p: URLSearchParams): Filtros {
  const f: Filtros = {};
  const zona = p.get('zona');
  if (zona === 'capital' || zona === 'provincia') f.zona = zona;
  const lugar = p.get('lugar');
  if (lugar) f.lugar = lugar;
  const tipo = p.get('tipo');
  if (tipo) f.tipo = tipo;
  const precio = (p.get('precio') ?? '')
    .split(',')
    .map(Number)
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 4);
  if (precio.length) f.precio = precio;
  return f;
}

export function filtrosAURL(f: Filtros): string {
  const p = new URLSearchParams();
  if (f.zona) p.set('zona', f.zona);
  if (f.lugar) p.set('lugar', f.lugar);
  if (f.tipo) p.set('tipo', f.tipo);
  if (f.precio?.length) p.set('precio', f.precio.join(','));
  return p.toString();
}
