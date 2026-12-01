import { describe, expect, it } from 'vitest';
import type { FormField, FormModel } from '../form-model';
import { mapAnswers } from './map-answers';
import { reviewTransfer } from './transfer';

const ctx = { today: { y: 2026, m: 12, d: 1 }, lang: 'en' } as const;
const field = (id: string, overrides: Partial<FormField> = {}): FormField => ({
  id, label: id, type: 'text', page: 0, required: true, bbox: { x: 0, y: 0, w: 1, h: 1 }, ...overrides,
});
const form = (id: string, fields: FormField[]): FormModel => ({ id, fields, pages: [], title: id, source: 'sample' });

describe('reviewTransfer', () => {
  it('copies only matching validated answers and distinguishes conflicts from missing answers', () => {
    const source = form('first', [
      field('name'), field('course'), field('type', { type: 'choice', choices: ['A', 'B'] }),
      field('signed', { type: 'signature' }), field('agree', { type: 'checkbox' }),
    ]);
    const result = mapAnswers(source, [
      { seq: 0, text: 'Asha', promptedFieldId: 'name', lang: 'en', source: 'typed' },
      { seq: 1, text: 'Law', promptedFieldId: 'course', lang: 'en', source: 'typed' },
      { seq: 2, text: 'B', promptedFieldId: 'type', lang: 'en', source: 'typed' },
      { seq: 3, text: 'yes', promptedFieldId: 'agree', lang: 'en', source: 'typed' },
    ], new Set(['signed']), ctx);
    const target = form('second', [
      field('name'), field('course', { type: 'choice', choices: ['Law'] }),
      field('type', { type: 'choice', choices: ['A', 'C'] }), field('city'),
      field('signed', { type: 'signature' }), field('agree', { type: 'checkbox' }),
    ]);
    const rows = reviewTransfer(source, result, target, ctx);
    expect(rows.map((row) => row.state)).toEqual(['ready', 'conflict', 'conflict', 'missing', 'manual', 'manual']);
    expect(rows[0]).toMatchObject({ answer: { text: 'Asha', promptedFieldId: 'name' } });
    expect(rows[1]).toMatchObject({ reason: 'definition' });
    expect(rows[2]).toMatchObject({ reason: 'value' });
  });
});
