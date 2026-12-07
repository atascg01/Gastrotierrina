export const textoSitios = (n: number) => `${n} ${n === 1 ? 'sitio' : 'sitios'}`;

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
/** "24 dic" o "24 dic 2026". Las fechas del contenido son días civiles guardados a medianoche UTC. */
export const fechaCorta = (d: Date, conAnio = false) =>
  `${d.getUTCDate()} ${MESES[d.getUTCMonth()]}${conAnio ? ` ${d.getUTCFullYear()}` : ''}`;
