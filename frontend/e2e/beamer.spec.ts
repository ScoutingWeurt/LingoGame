import { expect, test } from "@playwright/test";

async function waitForControllerPhase(page: import("@playwright/test").Page, phase: string) {
  await expect.poll(async () => (await (await page.request.get("/api/game/controller")).json()).phase).toBe(phase);
}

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

  for (const viewport of [{ width: 1920, height: 1080 }, { width: 1280, height: 720 }, { width: 1366, height: 768 }]) {
    test(`geen overflow op ${viewport.width}x${viewport.height}`, async ({ browser }) => {
      const context = await browser.newContext({ viewport });
      const page = await context.newPage();
      await page.goto("/beamer");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)).toBe(true);
      const bounds = await page.locator(".beamer").boundingBox();
      expect(bounds?.width).toBeGreaterThan(viewport.width - 4);
      expect(bounds?.height).toBeGreaterThan(viewport.height - 4);
      const stage = await page.locator(".stage").boundingBox();
      expect(stage?.y).toBeGreaterThanOrEqual(0);
      expect((stage?.y ?? 0) + (stage?.height ?? 0)).toBeLessThanOrEqual(viewport.height + 1);
      const cards = await page.locator(".scoreboard article").evaluateAll(els => els.map(el => (el as HTMLElement).getBoundingClientRect().height));
      expect(cards).toHaveLength(3);
      expect(Math.max(...cards) - Math.min(...cards)).toBeLessThan(3);
      await page.screenshot({ path: `test-results/beamer-${viewport.width}.png` });
      await context.close();
    });
  }

  test("renders the complete five-row four-letter board and fullscreen control", async ({ page }) => {
    await page.goto("/presentatie");
    await page.getByLabel("Pincode").fill(process.env.PRESENTER_PIN ?? "1234");
    await page.getByRole("button", { name: "Inloggen" }).click();
    await expect(page.getByRole("heading", { name: "Kerstballen Lingo", exact: true })).toBeVisible();
    page.once("dialog", dialog => dialog.accept());
    const reset = page.getByRole("button", { name: "Spel resetten" });
    await expect(reset).toBeVisible();
    await reset.click();
    await waitForControllerPhase(page, "LOBBY");
    await page.reload();
    const startGame = page.getByRole("button", { name: "Start spel" });
    await expect(startGame).toBeVisible();
    await startGame.click();
    await waitForControllerPhase(page, "WORD_READY");
    await expect(page.getByRole("button", { name: "Start woord" })).toBeVisible();
    await page.getByRole("button", { name: "Start woord" }).click();
    await waitForControllerPhase(page, "WORD_PLAYING");
    const beamer = await page.context().newPage();
    await beamer.setViewportSize({ width: 1366, height: 768 });
    await beamer.goto("/beamer");
    await expect(beamer.locator(".grid-row")).toHaveCount(5);
    await expect(beamer.locator(".grid-cell")).toHaveCount(20);
    await page.getByLabel("Antwoord").fill("ZAAR");
    const submit = page.getByRole("button", { name: "Antwoord indienen" });
    await expect(submit).toBeEnabled();
    await submit.click();
    const guessedRow = beamer.locator(".grid-row").first();
    await expect(guessedRow.locator(".grid-cell")).toHaveCount(4);
    await expect(guessedRow.locator(".grid-cell")).toHaveText(["Z", "A", "A", "R"]);
    await expect(guessedRow.locator(".RED")).toHaveCount(2);
    await expect(guessedRow.locator(".NEUTRAL")).toHaveCount(1);
    await expect(guessedRow.locator(".YELLOW")).toHaveCount(1);
    const tileGeometry = await guessedRow.locator(".grid-cell").evaluateAll((tiles) => tiles.map((tile) => {
      const tileRect = tile.getBoundingClientRect();
      const letterRect = tile.querySelector<HTMLElement>(".tile-letter")!.getBoundingClientRect();
      const marker = tile.querySelector<HTMLElement>(".tile-marker");
      const markerRect = marker?.getBoundingClientRect();
      return {
        tile: tileRect.toJSON(),
        letter: letterRect.toJSON(),
        marker: markerRect?.toJSON(),
      };
    }));
    for (const geometry of tileGeometry) {
      expect(geometry.letter.left).toBeGreaterThanOrEqual(geometry.tile.left);
      expect(geometry.letter.right).toBeLessThanOrEqual(geometry.tile.right);
      expect(geometry.letter.top).toBeGreaterThanOrEqual(geometry.tile.top);
      expect(geometry.letter.bottom).toBeLessThanOrEqual(geometry.tile.bottom);
    }
    const yellowGeometry = tileGeometry[3];
    expect(yellowGeometry.marker).toBeDefined();
    expect(Math.abs((yellowGeometry.marker!.left + yellowGeometry.marker!.width / 2) - (yellowGeometry.tile.left + yellowGeometry.tile.width / 2))).toBeLessThan(1);
    expect(Math.abs((yellowGeometry.marker!.top + yellowGeometry.marker!.height / 2) - (yellowGeometry.tile.top + yellowGeometry.tile.height / 2))).toBeLessThan(1);
    expect(yellowGeometry.marker!.width / yellowGeometry.tile.width).toBeGreaterThan(.8);
    await expect(beamer.getByRole("button", { name: "Volledig scherm" })).toBeVisible();
    await beamer.screenshot({ path: "test-results/beamer-normal-1366.png" });
    await beamer.close();
  });
});
