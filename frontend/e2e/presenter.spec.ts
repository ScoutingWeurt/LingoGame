import { expect, test } from "@playwright/test";

const pin = process.env.PRESENTER_PIN ?? "1234";

async function login(page: import("@playwright/test").Page) {
  await page.goto("/presentatie");
  await page.getByLabel("Pincode").fill(pin);
  await page.getByRole("button", { name: "Inloggen" }).click();
  await expect(page.getByRole("heading", { name: "Kerstballen Lingo" })).toBeVisible();
}

test.describe("presenter interface", () => {
  test("rejects an invalid PIN and accepts a valid PIN", async ({ page }) => {
    await page.goto("/presentatie");
    await page.getByLabel("Pincode").fill("9999");
    await page.getByRole("button", { name: "Inloggen" }).click();
    await expect(page.getByText("Ongeldige pincode.")).toBeVisible();
    await page.getByLabel("Pincode").fill(pin);
    await page.getByRole("button", { name: "Inloggen" }).click();
    await expect(page.getByRole("heading", { name: "Kerstballen Lingo" })).toBeVisible();
  });

  test("restores a session after reload and logs out", async ({ page }) => {
    await login(page);
    await page.reload();
    await expect(page.getByRole("heading", { name: "Kerstballen Lingo" })).toBeVisible();
    await page.getByRole("button", { name: "Uitloggen" }).click();
    await expect(page.getByText("Voer de pincode van de leiding in.")).toBeVisible();
  });

  test("starts a game and exposes normal-word controls", async ({ page }) => {
    await login(page);
    page.once("dialog", dialog => dialog.accept());
    const reset = page.getByRole("button", { name: "Spel resetten" });
    if (await reset.isVisible()) await reset.click();
    await page.reload();
    await expect(page.getByRole("button", { name: "Start spel" })).toBeVisible();
    const startGame = page.getByRole("button", { name: "Start spel" });
    if (await startGame.isVisible()) await startGame.click();
    await expect(page.getByRole("button", { name: "Start woord" })).toBeVisible();
    await page.getByRole("button", { name: "Start woord" }).click();
    const input = page.getByLabel("Antwoord");
    await expect(input).toBeVisible();
    expect(await input.evaluate((element) => getComputedStyle(element).borderTopWidth)).not.toBe("0px");
    await expect(page.getByRole("button", { name: "Pauzeren" })).toBeVisible();
    expect(await page.locator(".panel .timer").evaluate((element) => getComputedStyle(element).color)).toBe("rgb(0, 26, 130)");
    expect(await page.getByRole("button", { name: "Pauzeren" }).evaluate((element) => getComputedStyle(element).borderTopWidth)).not.toBe("0px");
    await input.fill("ZAAR");
    await page.getByRole("button", { name: "Antwoord indienen" }).click();
    await expect(page.locator(".feedback-tile")).toHaveCount(4);
    await expect(page.locator(".feedback-tile.RED")).toHaveCount(2);
    await expect(page.locator(".feedback-tile.YELLOW")).toHaveCount(1);
    const yellow = page.locator(".feedback-tile.YELLOW");
    const yellowGeometry = await yellow.evaluate((tile) => {
      const tileRect = tile.getBoundingClientRect();
      const markerRect = tile.querySelector<HTMLElement>(".tile-marker")!.getBoundingClientRect();
      const letterRect = tile.querySelector<HTMLElement>(".tile-letter")!.getBoundingClientRect();
      return { tile: tileRect.toJSON(), marker: markerRect.toJSON(), letter: letterRect.toJSON() };
    });
    expect(yellowGeometry.marker.width / yellowGeometry.tile.width).toBeGreaterThan(.8);
    expect(yellowGeometry.letter.left).toBeGreaterThanOrEqual(yellowGeometry.tile.left);
    expect(yellowGeometry.letter.right).toBeLessThanOrEqual(yellowGeometry.tile.right);
  });

  test("keeps the mobile presenter within the viewport", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await login(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await expect(page.getByRole("button", { name: "Uitloggen" })).toBeVisible();
    await page.screenshot({ path: "test-results/presenter-mobile.png", fullPage: true });
    await context.close();
  });
});
