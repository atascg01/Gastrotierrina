import { describe, it, expect } from 'vitest';
import { hoyEnMadrid, proximoDia, vigente, grupo, etiquetaFecha, ordenarPorProximo, novedadesOrdenadas, paraPortada, type Fechas } from '../../src/lib/agenda';

const dia = (d: string): Fechas => ({ inicio: d, fin: d });
const rango = (inicio: string, fin: string): Fechas => ({ inicio, fin });

describe('hoyEnMadrid', () => {
  it('a las 23:30 UTC del 31-dic ya es 1-ene en Madrid', () => expect(hoyEnMadrid(new Date('2026-12-31T23:30:00Z'))).toBe('2027-01-01'));
  it('en verano (UTC+2) a las 22:30 UTC ya es el día siguiente', () => expect(hoyEnMadrid(new Date('2027-07-14T22:30:00Z'))).toBe('2027-07-15'));
  it('a mediodía es el mismo día', () => expect(hoyEnMadrid(new Date('2026-12-07T12:00:00Z'))).toBe('2026-12-07'));
});

describe('vigencia', () => {
  it('un evento sigue vigente su último día', () => expect(vigente(dia('2026-12-23'), '2026-12-23')).toBe(true));
  it('deja de estarlo al día siguiente', () => expect(vigente(dia('2026-12-23'), '2026-12-24')).toBe(false));
  it('rango en curso: próximo día es hoy', () => expect(proximoDia(rango('2026-12-04', '2027-01-31'), '2026-12-20')).toBe('2026-12-20'));
  it('rango futuro: próximo día es el inicio', () => expect(proximoDia(rango('2026-12-25', '2027-01-01'), '2026-12-20')).toBe('2026-12-25'));
  it('sueltas: salta al siguiente día suelto', () => expect(proximoDia({ sueltas: ['2026-12-07', '2026-12-12', '2026-12-19'] }, '2026-12-08')).toBe('2026-12-12'));
  it('sueltas pasadas: null', () => expect(proximoDia({ sueltas: ['2026-12-07'] }, '2026-12-08')).toBeNull());
});

describe('grupo (hoy = lunes 2026-12-07)', () => {
  const hoy = '2026-12-07';
  it('hoy', () => expect(grupo(dia('2026-12-07'), hoy)).toBe('hoy'));
  it('rango en curso → hoy', () => expect(grupo(rango('2026-12-04', '2027-01-31'), hoy)).toBe('hoy'));
  it('domingo de esta semana → semana', () => expect(grupo(dia('2026-12-13'), hoy)).toBe('semana'));
  it('lunes siguiente → mes', () => expect(grupo(dia('2026-12-14'), hoy)).toBe('mes'));
  it('mes siguiente → despues', () => expect(grupo(dia('2027-01-02'), hoy)).toBe('despues'));
  it('si hoy es domingo, el lunes ya no es "semana"', () => expect(grupo(dia('2026-12-14'), '2026-12-13')).toBe('mes'));
  it('fin de mes: semana gana a mes aunque cruce de mes', () => expect(grupo(dia('2027-01-03'), '2026-12-30')).toBe('semana'));
});

describe('etiquetaFecha', () => {
  it('un día', () => expect(etiquetaFecha(dia('2026-12-23'), '2026-12-07')).toEqual({ grande: '23', peque: 'mié' }));
  it('rango mismo mes', () => expect(etiquetaFecha(rango('2026-12-04', '2026-12-31'), '2026-12-01')).toEqual({ grande: '4–31', peque: 'dic' }));
  it('rango entre meses', () => expect(etiquetaFecha(rango('2026-12-25', '2027-01-01'), '2026-12-07')).toEqual({ grande: '25–1', peque: 'dic–ene' }));
  it('rango ya empezado: "hasta" y el último día', () => expect(etiquetaFecha(rango('2026-12-05', '2027-01-05'), '2026-12-07')).toEqual({ grande: '5', peque: 'hasta ene' }));
  it('rango que empieza hoy sigue mostrando el rango', () => expect(etiquetaFecha(rango('2026-12-07', '2026-12-09'), '2026-12-07')).toEqual({ grande: '7–9', peque: 'dic' }));
  it('sueltas usa el próximo', () => expect(etiquetaFecha({ sueltas: ['2026-12-07', '2026-12-12'] }, '2026-12-08')).toEqual({ grande: '12', peque: 'sáb' }));
});

describe('ordenarPorProximo', () => {
  it('quita pasados y ordena por próximo día y título', () => {
    const xs = [
      { t: 'B', f: dia('2026-12-10') },
      { t: 'Pasado', f: dia('2026-12-01') },
      { t: 'A', f: dia('2026-12-10') },
      { t: 'Pista', f: rango('2026-12-04', '2027-01-31') },
    ];
    expect(ordenarPorProximo(xs, (x) => x.f, (x) => x.t, '2026-12-07').map((x) => x.t)).toEqual(['Pista', 'A', 'B']);
  });
  it('el mismo día, lo que pasa ese día va antes que lo que dura semanas', () => {
    const xs = [
      { t: 'A mercado', f: rango('2026-12-04', '2027-01-06') },
      { t: 'Z videomapping', f: { sueltas: ['2026-12-07', '2026-12-12'] } as Fechas },
      { t: 'M concierto', f: dia('2026-12-07') },
    ];
    expect(ordenarPorProximo(xs, (x) => x.f, (x) => x.t, '2026-12-07').map((x) => x.t)).toEqual(['M concierto', 'Z videomapping', 'A mercado']);
  });
});

describe('novedadesOrdenadas', () => {
  const xs = [
    { id: 'vieja', fecha: '2026-11-01' },
    { id: 'adviento', fecha: '2026-12-01', fijadaHasta: '2026-12-24' },
    { id: 'nueva', fecha: '2026-12-05' },
  ];
  const ord = (hoy: string) => novedadesOrdenadas(xs, (x) => x.fecha, (x) => x.fijadaHasta, hoy).map((x) => x.id);
  it('la fijada va primero mientras dura (incluido el último día)', () => expect(ord('2026-12-24')).toEqual(['adviento', 'nueva', 'vieja']));
  it('al caducar vuelve a su sitio por fecha', () => expect(ord('2026-12-25')).toEqual(['nueva', 'adviento', 'vieja']));
});

describe('paraPortada', () => {
  it('lo que ya está en marcha desde hace días va detrás de lo que llega esta semana', () => {
    const xs = [
      { t: 'Mercado', f: rango('2026-12-04', '2027-01-06') },
      { t: 'Pista', f: rango('2026-12-04', '2027-01-31') },
      { t: 'Candlelight', f: dia('2026-12-19') },
      { t: 'Videomapping', f: { sueltas: ['2026-12-12'] } as Fechas },
      { t: 'Gala', f: rango('2026-12-28', '2027-01-01') },
    ];
    expect(paraPortada(xs, (x) => x.f, (x) => x.t, '2026-12-09').map((x) => x.t))
      .toEqual(['Videomapping', 'Candlelight', 'Gala', 'Mercado', 'Pista']);
  });
});
