import { expect, test, type Page } from "@playwright/test";

const email = process.env.E2E_TEST_EMAIL;
const password = process.env.E2E_TEST_PASSWORD;
const viewports = [
  { width: 1440, height: 900 },
  { width: 1280, height: 800 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
] as const;

async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("이메일").fill(email!);
  await page.getByLabel("비밀번호").fill(password!);
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test.describe("operations layout regression", () => {
  test.skip(!email || !password, "E2E_TEST_EMAIL and E2E_TEST_PASSWORD are required");

  test("dashboard and marine cards stay aligned across target viewports", async ({ page }) => {
    test.setTimeout(120_000);
    await login(page);

    await expect(page.locator('.brand[href="/dashboard"]')).toHaveAttribute("aria-label", /통합 관제 대시보드/);
    await expect(page.locator('.notification-button[href="/alerts"]')).toHaveAttribute("title", "알림 관리");
    const badge = page.locator(".notification-badge");
    if (await badge.count()) await expect(badge).toHaveText(/^(?:[1-9]|[1-9][0-9]|99\+)$/);

    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      const buttons = page.locator(".scenario-filter button");
      await expect(buttons.first()).toBeVisible();
      await expect(buttons).toHaveCount(4);
      const boxes = await buttons.evaluateAll((elements) => elements.map((element) => {
        const box = element.getBoundingClientRect();
        return { left: box.left, right: box.right, top: box.top, bottom: box.bottom };
      }));
      for (let index = 1; index < boxes.length; index += 1) {
        const previous = boxes[index - 1]; const current = boxes[index];
        expect(current.top > previous.top || current.left >= previous.right).toBe(true);
      }
      if (viewport.width >= 1280) {
        expect(new Set(boxes.map(({ top }) => Math.round(top))).size).toBe(1);
        const [mapBottom, alertBottom, summaryHeight, organizationsHeight] = await page.evaluate(() => {
          const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
          return [box(".map-panel").bottom, box(".alerts-panel").bottom, box(".summary-panel").height, box(".organizations-panel").height];
        });
        expect(Math.abs(mapBottom - alertBottom)).toBeLessThanOrEqual(2);
        expect(Math.abs(summaryHeight - organizationsHeight)).toBeLessThanOrEqual(2);
      }
    }

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/risk", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".environment-row").first()).toBeVisible();
    const environmentFits = await page.locator(".environment-row").evaluateAll((rows) => rows.every((row) => {
      const rowBox = row.getBoundingClientRect(); const valueBox = row.querySelector("b")!.getBoundingClientRect();
      return valueBox.left >= rowBox.left && valueBox.right <= rowBox.right + 1;
    }));
    expect(environmentFits).toBe(true);
  });
});
