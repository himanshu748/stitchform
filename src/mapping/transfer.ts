import type { Answer, FormField, FormModel, MappingResult } from '../form-model';
import { normaliseText, validateField, type ValidationContext } from '../validation';

type TransferRow =
  | { field: FormField; state: 'ready'; answer: Answer }
  | { field: FormField; state: 'missing' | 'manual' }
  | { field: FormField; state: 'conflict'; reason: 'definition' | 'value' };

const labelKey = (label: string) => normaliseText(label).toLowerCase();

export function reviewTransfer(
  source: FormModel,
  result: MappingResult,
  target: FormModel,
  ctx: ValidationContext,
): TransferRow[] {
  return target.fields.map((field, seq) => {
    if (field.type === 'signature' || field.type === 'photo' || field.type === 'checkbox') {
      return { field, state: 'manual' };
    }
    const previous = source.fields.find((f) => f.id === field.id);
    const answer = previous && result.fields[previous.id];
    if (!previous || !answer || !(answer.value || answer.raw)) return { field, state: 'missing' };
    if (previous.type !== field.type || labelKey(previous.label) !== labelKey(field.label)) {
      return { field, state: 'conflict', reason: 'definition' };
    }
    if (answer.status !== 'filled' || !answer.value || !validateField(field, answer.value, ctx).ok) {
      return { field, state: 'conflict', reason: 'value' };
    }
    return {
      field,
      state: 'ready',
      answer: { promptedFieldId: field.id, text: answer.value, source: answer.provenance ?? 'typed', lang: ctx.lang, seq },
    };
  });
}
