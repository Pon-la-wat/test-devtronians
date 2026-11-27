import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

type AxePage = ConstructorParameters<typeof AxeBuilder>[0]["page"];

async function expectNoSeriousViolations(page: Page) {
  const results = await new AxeBuilder({
    page: page as unknown as AxePage,
  }).analyze();
  const bad = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
  expect(bad).toEqual([]);
}

test("[EX-7] by keyboard only: Tab through fields, Enter calculates, errors and clear work", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (r) => requests.push(new URL(r.url()).pathname));
  await page.goto("/office-qa-discount");
  await expect(
    page.getByRole("heading", { level: 1, name: "คำนวณส่วนลดและราคาสุทธิ" }),
  ).toBeVisible();
  await expectNoSeriousViolations(page);

  await page.keyboard.press("Tab");
  await expect(page.getByLabel("ราคา (บาท)")).toBeFocused();
  await page.keyboard.type("1250");
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("ส่วนลด (%)")).toBeFocused();
  await page.keyboard.type("20");
  await page.keyboard.press("Enter");
  await expect(page.getByText("250.00 บาท", { exact: true })).toBeVisible();
  await expect(page.getByText("1,000.00 บาท", { exact: true })).toBeVisible();
  await expectNoSeriousViolations(page);

  await expect(page.getByLabel("ส่วนลด (%)")).toBeFocused();
  await page.keyboard.press("Control+a");
  await page.keyboard.type("101");
  await page.keyboard.press("Enter");
  await expect(page.getByText("ส่วนลดต้องไม่เกิน 100")).toBeVisible();
  await expect(page.getByText("1,000.00 บาท", { exact: true })).toHaveCount(0);
  await expect(page.getByLabel("ส่วนลด (%)")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expectNoSeriousViolations(page);

  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "คำนวณ", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "ล้างค่า" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("ราคา (บาท)")).toHaveValue("");
  await expect(page.getByLabel("ส่วนลด (%)")).toHaveValue("");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expectNoSeriousViolations(page);

  // EX-8: nothing but the page's own files was requested; no calculation call.
  expect(requests.filter((p) => p.startsWith("/api"))).toEqual([]);
});

test("[EX-7] the page fits a 320 px phone without sideways scrolling", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/office-qa-discount");
  await expect(page.getByRole("button", { name: "ล้างค่า" })).toBeVisible();
  await page.getByLabel("ราคา (บาท)").fill("abc");
  await page.getByRole("button", { name: "คำนวณ", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveCount(2);
  await expect(page.getByText("ราคาต้องเป็นตัวเลขเท่านั้น")).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  await expectNoSeriousViolations(page);
});
