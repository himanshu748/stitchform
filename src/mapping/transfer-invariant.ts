import type { FormModel } from '../form-model';
import { mapAnswers } from './map-answers';
import { reviewTransfer } from './transfer';

export function transferInvariant(source: FormModel, target: FormModel, seeded: boolean) {
  const fieldId = 'full-name';
  const text = 'Asha Willow';
  const ctx = { today: { y: 2026, m: 12, d: 1 }, lang: 'en' } as const;
  const destination = seeded ? {
    ...target,
    fields: target.fields.map(field => field.id === fieldId
      ? { ...field, label: 'Guardian full name' } : field),
  } : target;
  const input = mapAnswers(source, [
    { promptedFieldId: fieldId, text, source: 'typed', lang: 'en', seq: 0 },
  ], new Set(), ctx);
  const rows = reviewTransfer(source, input, destination, ctx);
  const row = rows.find(candidate => candidate.field.id === fieldId);
  if (!row) throw new Error('The admission fixture is missing the name field.');
  const output = mapAnswers(destination, rows.flatMap(candidate =>
    candidate.state === 'ready' ? [candidate.answer] : []), new Set(), ctx);
  const copied = output.fields[fieldId]?.value ?? '';
  return { label: row.field.label, state: row.state, copied, passes: row.state === 'ready' && copied === text };
}
