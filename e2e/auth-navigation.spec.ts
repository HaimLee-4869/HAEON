import { expect, test } from "@playwright/test";

const email = process.env.E2E_TEST_EMAIL;
const password = process.env.E2E_TEST_PASSWORD;

test("anonymous dashboard access redirects to login", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard$/);
  await expect(page.getByRole("heading", { name: "관리자 로그인" })).toBeVisible();
});

test("invalid login shows a safe error", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("이메일").fill("invalid@example.com");
  await page.getByLabel("비밀번호").fill("not-the-password");
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page.locator(".login-error")).toContainText("이메일 또는 비밀번호", { timeout: 30_000 });
});

test.describe("authenticated operator flow", () => {
  test.skip(!email || !password, "E2E_TEST_EMAIL and E2E_TEST_PASSWORD are required");

  test("login, navigation, public data, map, and logout", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("이메일").fill(email!);
    await page.getByLabel("비밀번호").fill(password!);
    await page.getByRole("button", { name: "로그인" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await expect(page.locator(".data-state")).toBeVisible({ timeout: 20_000 });
    await expect(page.locator(".kakao-map-surface canvas").first()).toBeVisible({ timeout: 20_000 });

    await page.getByRole("link", { name: "AI 위험 예측" }).click();
    await expect(page).toHaveURL(/\/risk$/);
    await page.getByRole("link", { name: "데이터 분석" }).click();
    await expect(page).toHaveURL(/\/analytics$/);
    await page.getByRole("link", { name: "통합 대시보드" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.locator(".profile-button").click();
    await page.getByRole("button", { name: "로그아웃" }).click();
    await expect(page).toHaveURL(/\/login$/);
  });
});
