// Lógica de fechas de la agenda y de las novedades. Sin dependencias de Astro:
// la usan el build y el navegador. Las fechas son cadenas civiles 'YYYY-MM-DD'.

export type Fechas = { inicio: string; fin: string } | { sueltas: string[] };
export type Grupo = 'hoy' | 'semana' | 'mes' | 'despues';

const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const fmtMadrid = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' });

export function hoyEnMadrid(ahora: Date): string {
  return fmtMadrid.format(ahora);
}

const aDate = (iso: string) => new Date(`${iso}T12:00:00Z`);
const sumarDias = (iso: string, n: number) => {
  const d = aDate(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export function ultimoDia(f: Fechas): string {
  return 'sueltas' in f ? f.sueltas[f.sueltas.length - 1] : f.fin;
}

export function proximoDia(f: Fechas, hoy: string): string | null {
  if ('sueltas' in f) return f.sueltas.find((d) => d >= hoy) ?? null;
  if (f.fin < hoy) return null;
  return f.inicio > hoy ? f.inicio : hoy;
}

export function vigente(f: Fechas, hoy: string): boolean {
  return ultimoDia(f) >= hoy;
}

export function grupo(f: Fechas, hoy: string): Grupo {
  const p = proximoDia(f, hoy) ?? hoy;
  if (p === hoy) return 'hoy';
  const diaIso = aDate(hoy).getUTCDay() || 7; // lunes = 1 … domingo = 7
  if (p <= sumarDias(hoy, 7 - diaIso)) return 'semana';
  if (p.slice(0, 7) === hoy.slice(0, 7)) return 'mes';
  return 'despues';
}

const esRango = (f: Fechas) => !('sueltas' in f) && f.inicio !== f.fin;

export function ordenarPorProximo<T>(xs: T[], fechas: (x: T) => Fechas, titulo: (x: T) => string, hoy: string): T[] {
  return xs
    .map((x) => ({ x, p: proximoDia(fechas(x), hoy) }))
    .filter((o): o is { x: T; p: string } => o.p !== null)
    // A igual día, lo que pasa ese día concreto va antes que lo que dura semanas.
    .sort((a, b) => a.p.localeCompare(b.p) || Number(esRango(fechas(a.x))) - Number(esRango(fechas(b.x))) || titulo(a.x).localeCompare(titulo(b.x), 'es'))
    .map((o) => o.x);
}

/** Para la portada: lo que ya lleva días en marcha (mercados, pistas…) va al final, para que se vea lo que llega. */
export function paraPortada<T>(xs: T[], fechas: (x: T) => Fechas, titulo: (x: T) => string, hoy: string): T[] {
  const enMarcha = (x: T) => {
    const f = fechas(x);
    return !('sueltas' in f) && f.inicio < hoy;
  };
  const orden = ordenarPorProximo(xs, fechas, titulo, hoy);
  return [...orden.filter((x) => !enMarcha(x)), ...orden.filter(enMarcha)];
}

export function etiquetaFecha(f: Fechas, hoy: string): { grande: string; peque: string } {
  const dia = (iso: string) => String(Number(iso.slice(8, 10)));
  const mes = (iso: string) => MESES[Number(iso.slice(5, 7)) - 1];
  if ('sueltas' in f || f.inicio === f.fin) {
    const d = 'sueltas' in f ? (proximoDia(f, hoy) ?? ultimoDia(f)) : f.inicio;
    return { grande: dia(d), peque: DIAS[aDate(d).getUTCDay()] };
  }
  if (f.inicio < hoy) return { grande: dia(f.fin), peque: `hasta ${mes(f.fin)}` };
  const mismoMes = f.inicio.slice(0, 7) === f.fin.slice(0, 7);
  return {
    grande: `${dia(f.inicio)}–${dia(f.fin)}`,
    peque: mismoMes ? mes(f.inicio) : `${mes(f.inicio)}–${mes(f.fin)}`,
  };
}

export function novedadesOrdenadas<T>(xs: T[], fecha: (x: T) => string, fijadaHasta: (x: T) => string | undefined, hoy: string): T[] {
  const fijada = (x: T) => {
    const h = fijadaHasta(x);
    return h !== undefined && h >= hoy;
  };
  return [...xs].sort((a, b) => Number(fijada(b)) - Number(fijada(a)) || fecha(b).localeCompare(fecha(a)));
}
