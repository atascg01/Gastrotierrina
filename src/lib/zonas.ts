export type Caja = { latMin: number; latMax: number; lngMin: number; lngMax: number };

/** Término municipal de León (aprox.), con margen para San Andrés y Villaquilambre. */
export const CAJA_LEON_CAPITAL: Caja = { latMin: 42.55, latMax: 42.64, lngMin: -5.62, lngMax: -5.52 };

export function dentroDeCaja([lat, lng]: [number, number], caja: Caja): boolean {
  return lat >= caja.latMin && lat <= caja.latMax && lng >= caja.lngMin && lng <= caja.lngMax;
}

/** Provincia de León (aprox.), con un pequeño margen. */
export const CAJA_PROVINCIA_LEON: Caja = { latMin: 41.95, latMax: 43.3, lngMin: -7.15, lngMax: -4.65 };
