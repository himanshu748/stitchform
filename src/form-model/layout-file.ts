import type { BBox, FieldType, FormField, FormModel } from "./types";
import { validateFormModel } from "./validate-model";
import { clampBox } from "./edit";

export const MAX_LAYOUT_BYTES = 512_000;
export const FIELD_TEXT_LIMIT = 4_000;
const MAX_FIELDS = 200;
const fieldTypes = new Set<string>(["text", "date", "number", "choice", "checkbox", "signature", "photo"]);
const idPattern = /^[a-z0-9-]{1,128}$/;
type ObjectValue = Record<string, unknown>;

const object = (value: unknown): ObjectValue | undefined =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? value as ObjectValue : undefined;
const label = (value: unknown): value is string =>
  typeof value === "string" && value.length <= FIELD_TEXT_LIMIT && value.trim().length > 0;

function readField(value: unknown): FormField | undefined {
  const field = object(value);
  const box = object(field?.["bbox"]);
  if (!field || !box) return;
  const { id, label: name, type, required, page, choices, dateRole } = field;
  const { x, y, w, h } = box;
  if (typeof id !== "string" || !idPattern.test(id) || !label(name)
    || typeof type !== "string" || !fieldTypes.has(type)
    || typeof required !== "boolean" || !Number.isInteger(page) || typeof page !== "number"
    || typeof x !== "number" || typeof y !== "number" || typeof w !== "number" || typeof h !== "number"
    || w <= 0 || h <= 0) return;
  const bbox: BBox = { x, y, w, h };
  const parsed: FormField = { id, label: name, type: type as FieldType, required, page, bbox };
  if (type === "choice") {
    if (!Array.isArray(choices) || !choices.every(label)) return;
    parsed.choices = choices;
  }
  if (type === "date" && (dateRole === "dob" || dateRole === "other")) parsed.dateRole = dateRole;
  return parsed;
}

export async function layoutPageKey(form: FormModel, photo?: Uint8Array): Promise<string> {
  if (photo) {
    const digest = await crypto.subtle.digest("SHA-256", new Uint8Array(photo));
    return `image:${Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
  }
  if (form.source === "sample") return `sample:${form.id}`;
  return `blank:${form.pages.map(({ widthPt, heightPt }) => `${widthPt}x${heightPt}`).join(",")}`;
}

export function parseLayoutFile(raw: string, key: string, form: FormModel):
  | { ok: true; formId: string; fields: FormField[] }
  | { ok: false; reason: "invalid" | "different" } {
  const invalid = { ok: false, reason: "invalid" } as const;
  let record: ObjectValue | undefined;
  try {
    record = object(JSON.parse(raw));
  } catch {
    return invalid;
  }
  if (!record || record["format"] !== "stitchform-layout/1" || typeof record["pageKey"] !== "string") return invalid;
  const { formId, fields } = record;
  if (typeof formId !== "string" || !idPattern.test(formId)
    || !Array.isArray(fields) || fields.length === 0 || fields.length > MAX_FIELDS) return invalid;
  if (record["pageKey"] !== key) return { ok: false, reason: "different" };
  if (form.source === "sample" ? formId !== form.id : formId.startsWith("sample-")) return invalid;
  const parsed = fields.map(readField);
  if (!parsed.every((field): field is FormField => field !== undefined)
    || !validateFormModel({ ...form, fields: parsed }).ok) return invalid;
  return { ok: true, formId, fields: parsed };
}

export function encodeLayoutFile(form: FormModel, key: string): Uint8Array<ArrayBuffer> | undefined {
  const fields = form.fields.map((field) =>
    Object.values(field.bbox).every(Number.isFinite)
      ? readField({ ...field, bbox: clampBox(field.bbox) })
      : undefined);
  if (!fields.every((field): field is FormField => field !== undefined)) return;
  const data = JSON.stringify({ format: "stitchform-layout/1", pageKey: key, formId: form.id, fields }, null, 2);
  const bytes = new TextEncoder().encode(data);
  return bytes.byteLength <= MAX_LAYOUT_BYTES && parseLayoutFile(data, key, form).ok ? bytes : undefined;
}
