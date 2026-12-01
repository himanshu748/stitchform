import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

test("the landing page opens a scholarship sample and leads to a PDF", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Fill a paper form from a photo." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "A paper form leaves you guessing." })).toBeAttached();
  const exampleImages = page.locator("figure img");
  await expect(exampleImages).toHaveCount(2);
  for (const image of await exampleImages.all()) {
    await expect.poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  const sample = page.getByRole("link", { name: "Try the scholarship sample" }).first();
  await expect(page.getByText(/fictional sample starts with editable fields/)).toBeVisible();
  await sample.focus();
  await expect(sample).toBeFocused();
  await sample.press("Enter");
  await expect(page).toHaveURL(/\/app\/$/);
  await expect(page.getByRole("heading", { name: "Check detected fields" })).toBeFocused();
  await expect(page.getByRole("heading", { name: /Moonfield Merit Scholarship Trust/ })).toBeVisible();
  await page.getByRole("button", { name: "Continue to answers" }).click();
  await page.getByLabel("Full name", { exact: true }).fill("Asha Willow");
  await page.getByRole("button", { name: "Save answer and next" }).click();
  await page.getByLabel("Date of birth", { exact: true }).fill("5 March 2004");
  await page.getByRole("button", { name: "Save answer and next" }).click();
  await page.getByRole("button", { name: "Review answers" }).click();
  await expect(page.locator(".task-panel")).toContainText("05/03/2004");

  await page.getByRole("button", { name: "Continue to print and save" }).click();
  const pdfDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Make and download PDF" }).click();
  const pdfPath = await (await pdfDownload).path();
  expect(pdfPath).toBeTruthy();
  const pdf = await PDFDocument.load(await readFile(pdfPath!));
  expect(pdf.getPageCount()).toBe(1);
  expect(pdf.getTitle()).toContain("SAMPLE / DEMO DATA");
});

test("a corrected layout opens on the same sample without carrying answers", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Try the scholarship sample" }).first().click();
  await page.getByLabel("Field label", { exact: true }).fill("Applicant name (corrected)");
  await page.getByRole("button", { name: "Continue to answers" }).click();
  await page.getByLabel("Applicant name (corrected)", { exact: true }).fill("Private Fictional Answer");
  await page.getByRole("button", { name: "Save answer and next" }).click();
  await page.getByRole("navigation", { name: "Form steps" }).getByRole("button", { name: /^02 / }).click();
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download field layout" }).click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe("stitchform-layout.json");
  const bytes = await readFile((await file.path())!);
  expect(bytes.toString("utf8")).toContain("Applicant name (corrected)");
  expect(bytes.toString("utf8")).not.toContain("Private Fictional Answer");
  await page.goto("/");
  await page.getByRole("link", { name: "Try the scholarship sample" }).first().click();
  await expect(page.getByLabel("Field label", { exact: true })).toHaveValue("Full name");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByLabel("Open field layout", { exact: true }).setInputFiles({
    name: "layout.json", mimeType: "application/json", buffer: bytes,
  });
  await expect(page.getByLabel("Field label", { exact: true })).toHaveValue("Applicant name (corrected)");
  await page.getByRole("button", { name: "Continue to answers" }).click();
  await expect(page.getByLabel("Applicant name (corrected)", { exact: true })).toHaveValue("");
});

test("an in-app camera photo explains why its layout cannot be reused", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement("canvas");
      canvas.width = 320;
      canvas.height = 240;
      const context = canvas.getContext("2d")!;
      context.fillRect(10, 20, 100, 60);
      const stream = canvas.captureStream(10);
      const timer = setInterval(() => {
        if (!stream.active) clearInterval(timer);
        else context.fillRect(10, 20, 100, 60);
      }, 100);
      return stream;
    };
  });
  await page.route("**/*.template.json", (route) => route.abort());
  await page.goto("/app/");
  await page.getByRole("button", { name: "Take a photo" }).click();
  await expect.poll(() => page.locator("video").evaluate((video: HTMLVideoElement) => video.videoWidth)).toBe(320);
  await page.getByRole("button", { name: "Capture page" }).click();
  await page.getByRole("button", { name: "Add a field" }).click();
  await expect(page.getByRole("button", { name: "Download field layout" })).toHaveCount(0);
  await expect(page.getByText(/Upload a saved image to reuse a layout/)).toBeVisible();
});

test("shift-arrow resize stays inside the page at the far edge", async ({ page }) => {
  await page.goto("/app/");
  await page.getByRole("button", { name: "Start with a blank page" }).click();
  await page.getByRole("button", { name: "Add a field" }).click();
  const left = page.getByRole("spinbutton", { name: "Left" });
  await left.fill("98");
  await left.press("Tab");
  const box = page.locator(".patch").first();
  await box.press("Shift+ArrowRight");
  await expect(page.getByRole("spinbutton", { name: "Width" })).toHaveValue("2");
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download field layout" }).click();
  const json = JSON.parse(await readFile((await (await pending).path())!, "utf8"));
  expect(json.fields[0].bbox.x + json.fields[0].bbox.w).toBeLessThanOrEqual(1);
});

test("a field placed at 100 percent keeps a visible size after export and reopen", async ({ page }) => {
  await page.goto("/app/");
  await page.getByRole("button", { name: "Start with a blank page" }).click();
  await page.getByRole("button", { name: "Add a field" }).click();
  for (const name of ["Left", "Top"]) {
    const input = page.getByRole("spinbutton", { name });
    await input.fill("100");
    await input.press("Tab");
  }
  await expect(page.getByRole("spinbutton", { name: "Width" })).toHaveValue("1.5");
  await expect(page.getByRole("spinbutton", { name: "Height" })).toHaveValue("1.5");
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download field layout" }).click();
  const file = await (await pending).path();
  await page.goto("/app/");
  await page.getByRole("button", { name: "Start with a blank page" }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByLabel("Open field layout", { exact: true }).setInputFiles(file!);
  await expect(page.getByRole("spinbutton", { name: "Width" })).toHaveValue("1.5");
  await expect(page.getByRole("spinbutton", { name: "Height" })).toHaveValue("1.5");
});

test("moving a tiny field keeps its original size through a layout round trip", async ({ page }) => {
  const layout = {
    format: "stitchform-layout/1",
    pageKey: "blank:595.28x841.89",
    formId: "manual-tiny",
    fields: [{
      id: "tiny", label: "Tiny mark", type: "text", required: false, page: 0,
      bbox: { x: 0.1, y: 0.1, w: 0.007, h: 0.006 },
    }],
  };
  const openBlank = async () => {
    await page.goto("/app/");
    await page.getByRole("button", { name: "Start with a blank page" }).click();
    page.once("dialog", (dialog) => dialog.accept());
  };
  await openBlank();
  await page.getByLabel("Open field layout", { exact: true }).setInputFiles({
    name: "layout.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(layout)),
  });
  const left = page.getByRole("spinbutton", { name: "Left" });
  await left.fill("25");
  await left.press("Tab");
  await expect(page.getByRole("spinbutton", { name: "Width" })).toHaveValue("0.7");
  await expect(page.getByRole("spinbutton", { name: "Height" })).toHaveValue("0.6");
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download field layout" }).click();
  const file = (await (await pending).path())!;
  const exported = JSON.parse(await readFile(file, "utf8"));
  expect(exported.fields[0].bbox).toEqual({ ...layout.fields[0]!.bbox, x: 0.25 });
  await openBlank();
  await page.getByLabel("Open field layout", { exact: true }).setInputFiles(file);
  await expect(page.getByRole("spinbutton", { name: "Width" })).toHaveValue("0.7");
  await expect(page.getByRole("spinbutton", { name: "Height" })).toHaveValue("0.6");
});

test("a sample load failure leaves the form picker available", async ({ page }) => {
  await page.route("**/sample-moonfield-scholarship.template.json", (route) =>
    route.fulfill({ status: 503 }),
  );
  await page.goto("/");
  await page.getByRole("link", { name: "Try the scholarship sample" }).first().click();
  await expect(page.getByRole("heading", { name: "Open a form" })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("The sample could not open");
  await expect(page.getByRole("button", { name: "Upload an image" })).toBeVisible();
  await page.getByRole("button", { name: "Try this sample" }).first().click();
  await expect(page.getByRole("heading", { name: /Lantern Hill College/ })).toBeVisible();
});

test("a paper field opens its answer from review and print", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Try the scholarship sample" }).first().click();
  await page.getByRole("button", { name: "04 Review" }).click();

  const dateBox = page.getByRole("button", { name: "Date of birth: Needs a fix" });
  await dateBox.focus();
  await dateBox.press("Enter");
  const date = page.getByRole("textbox", { name: "Date of birth" });
  await expect(date).toBeVisible();
  await date.fill("5 March 2004");
  await page.getByRole("button", { name: "Save answer and next" }).click();

  await page.getByRole("button", { name: "05 Print and save" }).click();
  await page.getByRole("button", { name: "Date of birth: Stitched" }).click();
  await expect(date).toHaveValue("05/03/2004");
  await expect(page.getByRole("button", { name: "03 Answer" })).toHaveAttribute("aria-current", "step");
});
