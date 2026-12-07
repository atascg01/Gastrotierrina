import { it, expect } from 'vitest';
import { fechaCorta } from '../../src/lib/texto';

it('fechaCorta sin año', () => expect(fechaCorta(new Date('2026-12-24'))).toBe('24 dic'));
it('fechaCorta con año y sin cero delante', () => expect(fechaCorta(new Date('2099-06-05'), true)).toBe('5 jun 2099'));
