import { expect, test } from "@playwright/test";

test.describe("publiek beamerscherm", () => {
  test("is publiek toegankelijk en toont permanent scoreboard", async ({ page }) => {
    await page.goto("/beamer");
    await expect(page.getByRole("heading", { name: "Kerstballen Lingo", exact: true })).toBeVisible();
    await expect(page.getByText("Rood", { exact: true })).toBeVisible();
    await expect(page.getByText("Groen", { exact: true })).toBeVisible();
    await expect(page.getByText("Goud", { exact: true })).toBeVisible();
    await expect(page.locator(".beamer")).toBeVisible();
    await expect(page.getByText(/Pincode/)).toHaveCount(0);
  });

  for (const viewport of [{ width: 1920, height: 1080 }, { width: 1280, height: 720 }]) {
    test(`geen overflow op ${viewport.width}x${viewport.height}`, async ({ browser }) => {
      const context = await browser.newContext({ viewport });
      const page = await context.newPage();
      await page.goto("/beamer");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.screenshot({ path: `test-results/beamer-${viewport.width}.png`, fullPage: true });
      await context.close();
    });
  }
});
