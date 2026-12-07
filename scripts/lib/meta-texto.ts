/**
 * La exportación JSON de Meta guarda el UTF-8 como si cada byte fuera un carácter latin-1
 * ("cafetería" → "cafeterÃ­a"). Se deshace reinterpretando los caracteres como bytes.
 * Si el texto ya era UTF-8 correcto, la decodificación estricta falla y se devuelve tal cual.
 */
export function arreglarTextoMeta(s: string): string {
  if (!s || [...s].some((c) => c.charCodeAt(0) > 0xff)) return s;
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(s, (c) => c.charCodeAt(0)));
  } catch {
    return s;
  }
}
