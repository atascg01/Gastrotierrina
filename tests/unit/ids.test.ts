import { it, expect, beforeAll } from 'vitest';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { idDeArchivo, existeSitio } from '../../src/lib/ids';

let dir = '';
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'gt-'));
  writeFileSync(join(dir, 'Mesón El Ñandú.md'), '');
  writeFileSync(join(dir, 'Ney.md'), '');
});

it('el id de una ficha no lleva tildes, ñ ni mayúsculas', () => {
  expect(idDeArchivo('Mesón El Ñandú.md')).toBe('meson-el-nandu');
  expect(idDeArchivo('sub/Ney.md')).toBe('ney');
});
it('existeSitio compara con los ids normalizados, no con el nombre del archivo', () => {
  expect(existeSitio(dir, 'meson-el-nandu')).toBe(true);
  expect(existeSitio(dir, 'ney')).toBe(true);
  expect(existeSitio(dir, 'Ney')).toBe(false);
  expect(existeSitio(dir, 'otro')).toBe(false);
});
