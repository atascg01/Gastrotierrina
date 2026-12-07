import { it, expect } from 'vitest';
import { slugify } from '../../src/lib/slug';

it('quita tildes y ñ', () => {
  expect(slugify('Peñalba de Santiago')).toBe('penalba-de-santiago');
});
it('limpia espacios dobles y signos', () => {
  expect(slugify('Mesón  El Ñandú!')).toBe('meson-el-nandu');
});
