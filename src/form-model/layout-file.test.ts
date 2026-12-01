import { expect, it } from "vitest";
import { encodeLayoutFile, layoutPageKey, parseLayoutFile } from "./layout-file";
import type { FormModel } from "./types";

const form: FormModel = {
  id: "manual-sample-test",
  title: "Fixture form",
  source: "manual",
  pages: [{ index: 0, widthPt: 595, heightPt: 842 }],
  fields: [{
    id: "submitted-by", label: "Submitted by", type: "choice", choices: ["Library", "Museum"],
    required: true, page: 0, bbox: { x: 0.1, y: 0.4, w: 0.4, h: 0.05 },
  }],
};

it("round-trips only fields and binds photo layouts to exact image bytes", async () => {
  const original = new Uint8Array([10, 11, 12]);
  const key = await layoutPageKey(form, original);
  const source = { ...form, fields: [{ ...form.fields[0]!, answer: "Private answer" }] };
  const file = new TextDecoder().decode(encodeLayoutFile(source, key)!);
  expect(file).not.toContain("Private answer");
  expect(parseLayoutFile(file, key, { ...form, id: "manual-reopened", fields: [] })).toEqual({
    ok: true, formId: form.id, fields: form.fields,
  });
  expect(parseLayoutFile(file, await layoutPageKey(form, new Uint8Array([10, 11, 13])), form))
    .toEqual({ ok: false, reason: "different" });
});

it("rejects malformed fields, duplicate IDs and boxes outside the page", async () => {
  const key = await layoutPageKey(form);
  const data = JSON.parse(new TextDecoder().decode(encodeLayoutFile(form, key)!));
  const field = form.fields[0]!;
  for (const fields of [[field, field], [{ ...field, type: "unknown" }], [{ ...field, bbox: { ...field.bbox, x: 0.9 } }], [null]]) {
    expect(parseLayoutFile(JSON.stringify({ ...data, fields }), key, form)).toEqual({ ok: false, reason: "invalid" });
  }
});

it("round-trips labels and choices as long as the editor allows", async () => {
  const source = { ...form, fields: [{ ...form.fields[0]!, label: "L".repeat(4_000), choices: ["C".repeat(4_000)] }] };
  const key = await layoutPageKey(source);
  const encoded = encodeLayoutFile(source, key);
  expect(encoded).toBeDefined();
  expect(parseLayoutFile(new TextDecoder().decode(encoded), key, source)).toMatchObject({
    ok: true, fields: source.fields,
  });
});

it("clips overflowing boxes when exporting without changing the source form", async () => {
  const bbox = { x: 0.995, y: 0.995, w: 0.015, h: 0.02 };
  const source = { ...form, fields: [{ ...form.fields[0]!, bbox: { ...bbox } }] };
  const key = await layoutPageKey(source);
  const encoded = encodeLayoutFile(source, key);
  expect(encoded).toBeDefined();
  expect(parseLayoutFile(new TextDecoder().decode(encoded), key, source)).toMatchObject({
    ok: true, fields: [{ bbox: { x: bbox.x, y: bbox.y, w: 1 - bbox.x, h: 1 - bbox.y } }],
  });
  expect(source.fields[0]!.bbox).toEqual(bbox);
});
