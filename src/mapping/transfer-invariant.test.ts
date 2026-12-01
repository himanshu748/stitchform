import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import type { FormModel } from '../form-model';
import { transferInvariant } from './transfer-invariant';

const fixture = (id: string): FormModel => JSON.parse(readFileSync(
  new URL(`../../public/samples/${id}.template.json`, import.meta.url), 'utf8',
));

test('a reused ID does not copy an applicant name into a guardian field', () => {
  const source = fixture('sample-moonfield-scholarship');
  const target = fixture('sample-lantern-hill-admission');
  expect(transferInvariant(source, target, true)).toEqual({
    label: 'Guardian full name', state: 'conflict', copied: '', passes: false,
  });
  expect(transferInvariant(source, target, false)).toEqual({
    label: 'Full name', state: 'ready', copied: 'Asha Willow', passes: true,
  });
});
