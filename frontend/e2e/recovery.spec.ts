import { existsSync, writeFileSync, unlinkSync } from "node:fs";
import { expect, test } from "@playwright/test";

const pin = process.env.PRESENTER_PIN ?? "1234";
const markerDir = existsSync("/work") ? "/work" : "/tmp";
const readyMarker = `${markerDir}/recovery-ready`;
const restartedMarker = `${markerDir}/recovery-restarted`;

test("presenter refresh preserves a paused timer and private state", async ({ page }) => {
  await page.goto("/presentatie");
  await page.getByLabel("Pincode").fill(pin);
  await page.getByRole("button", { name: "Inloggen" }).click();
  await expect(page.getByRole("heading", { name: "Kerstballen Lingo" })).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Spel resetten" }).click();
  await expect.poll(async () => (await page.request.get("/api/game/controller")).json().then((s) => s.phase)).toBe("LOBBY");
  await page.reload();
  await page.getByRole("button", { name: "Start spel" }).click();
  await page.getByRole("button", { name: "Start woord" }).click();
  await page.getByRole("button", { name: "Pauzeren" }).click();
  await expect(page.getByText(/paused|seconden/)).toBeVisible();
  const before = (await (await page.request.get("/api/game/controller")).json()) as { revision: number; currentAnswer: string; state: { phase: string; remaining: number } };
  writeFileSync(readyMarker, "restart-check\n");
  try {
    if (process.env.RECOVERY_ORCHESTRATED === "true") {
      await expect.poll(() => existsSync(restartedMarker), { timeout: 120_000 }).toBe(true);
    } else {
      await page.waitForTimeout(3_000);
    }
    await page.reload();
    if (await page.getByText("Voer de pincode van de leiding in.").isVisible()) {
      await page.getByLabel("Pincode").fill(pin);
      await page.getByRole("button", { name: "Inloggen" }).click();
      await expect(page.getByRole("heading", { name: "Kerstballen Lingo" })).toBeVisible();
    }
    await expect(page.getByText(before.currentAnswer, { exact: true })).toBeVisible();
    const after = (await (await page.request.get("/api/game/controller")).json()) as { revision: number; currentAnswer: string; state: { phase: string; remaining: number } };
    expect(after.revision).toBeGreaterThanOrEqual(before.revision);
    expect(after.currentAnswer).toBe(before.currentAnswer);
    expect(after.state.phase).toBe(before.state.phase);
    expect(after.state.remaining).toBeGreaterThan(0);
  } finally {
    try { unlinkSync(readyMarker); } catch { /* external orchestration may already remove it */ }
  }
});
