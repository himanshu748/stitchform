import { expect, test } from "@playwright/test";

test("the judge site catches a seeded regression, then records a passing repair", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Try the transfer regression check" }).click();
  const card = page.getByRole("region", { name: "Catch a wrong-field transfer" });
  const repair = card.getByRole("button", { name: "Restore field and recheck" });
  await expect(repair).toBeDisabled();
  await card.getByRole("button", { name: "Run seeded regression" }).click();
  await expect(card.getByRole("heading", { name: "FAIL · Seeded form" })).toBeVisible();
  await expect(card.getByText(/Guardian full name.*conflict.*Copied value: none/)).toBeVisible();
  await repair.click();
  await expect(card.getByRole("heading", { name: "PASS · Repaired form" })).toBeVisible();
  await expect(card.getByText(/Full name.*ready.*Copied value: Asha Willow/)).toBeVisible();
  if (process.env.FEATURE_SCREENSHOTS) {
    await card.screenshot({ path: `${process.env.FEATURE_SCREENSHOTS}/stitchform-transfer-regression.png` });
  }
});

test("a transfer without copyable answers still opens destination review", async ({ page }) => {
  await page.goto("/app/?sample=sample-moonfield-scholarship");
  await page.getByRole("button", { name: "Continue to answers" }).click();
  await page.getByRole("button", { name: "Review answers" }).click();
  await page.getByRole("button", { name: "Transfer to another form" }).click();
  const dialog = page.getByRole("dialog", { name: "Transfer to another form" });
  await dialog.getByLabel("Destination form").selectOption("sample-lantern-hill-admission");
  await dialog.getByRole("button", { name: "Preview transfer" }).click();
  await expect(dialog.getByText("Missing required answer").first()).toBeVisible();
  await expect(dialog.getByText("Ready to copy")).toHaveCount(0);
  await dialog.getByRole("button", { name: "Apply and review destination" }).click();
  await expect(page.locator(".review-row").filter({ hasText: "Guardian name" })).toBeVisible();
});

for (const width of [1280, 390]) {
  test(`scholarship answers transfer safely to admission at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/app/?sample=sample-moonfield-scholarship");
    await page.getByRole("button", { name: "Continue to answers" }).click();
    await page.getByLabel("Full name", { exact: true }).fill("Asha Willow");
    await page.getByLabel("Full name", { exact: true }).press("Enter");
    await page.getByLabel("Date of birth", { exact: true }).fill("5 March 2004");
    await page.getByLabel("Date of birth", { exact: true }).press("Enter");
    await page.getByRole("button", { name: "Skip for now" }).click();
    await page.getByLabel("Course of study", { exact: true }).fill("Arts (demo)");
    await page.getByLabel("Course of study", { exact: true }).press("Enter");
    await page.getByRole("button", { name: "Review answers" }).click();
    await page.getByRole("button", { name: "Transfer to another form" }).click();
    const dialog = page.getByRole("dialog", { name: "Transfer to another form" });
    await dialog.getByLabel("Destination form").selectOption("sample-lantern-hill-admission");
    await dialog.getByRole("button", { name: "Preview transfer" }).click();
    await expect(dialog.getByRole("listitem").filter({ hasText: "Full name" })).toContainText("Ready to copy");
    await expect(dialog.getByRole("listitem").filter({ hasText: "Course choice" })).toContainText("Conflict");
    await expect(dialog.getByRole("listitem").filter({ hasText: "Guardian name" })).toContainText("Missing required answer");
    await expect(dialog.getByRole("listitem").filter({ has: page.getByText("Signature", { exact: true }) })).toContainText("Enter again");
    await expect.poll(() => dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.screenshot({ path: process.env.FEATURE_SCREENSHOTS
      ? `${process.env.FEATURE_SCREENSHOTS}/stitchform-transfer-${width}.png`
      : testInfo.outputPath(`transfer-${width}.png`) });
    await dialog.getByRole("button", { name: "Apply and review destination" }).click();
    await expect(page.getByRole("heading", { name: "Lantern Hill College of Arts and Sciences (fictional)" })).toBeVisible();
    await expect(page.locator(".review-row").filter({ hasText: "Full name" })).toContainText("Asha Willow");
    await expect(page.locator(".review-row").filter({ hasText: "Date of birth" })).toContainText("05/03/2004");
    await expect(page.locator(".review-row").filter({ hasText: "Course choice" })).not.toContainText("Arts (demo)");
  });
}
