import { writeFileSync, unlinkSync } from "node:fs";
import { expect, test } from "@playwright/test";

const pin = process.env.PRESENTER_PIN ?? "1234";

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
  const before = (await (await page.request.get("/api/game/controller")).json()) as { currentAnswer: string; state: { remaining: number } };
  writeFileSync("/work/recovery-ready", `${before.currentAnswer}\n`);
  await page.waitForTimeout(3_000);
  await page.reload();
  if (await page.getByText("Voer de pincode van de leiding in.").isVisible()) {
    await page.getByLabel("Pincode").fill(pin);
    await page.getByRole("button", { name: "Inloggen" }).click();
    await expect(page.getByRole("heading", { name: "Kerstballen Lingo" })).toBeVisible();
  }
  await expect(page.getByText(before.currentAnswer, { exact: true })).toBeVisible();
  const after = (await (await page.request.get("/api/game/controller")).json()) as { currentAnswer: string; state: { remaining: number } };
  expect(after.currentAnswer).toBe(before.currentAnswer);
  expect(after.state.remaining).toBeGreaterThan(0);
  try { unlinkSync("/work/recovery-ready"); } catch { /* external orchestration may already remove it */ }
});
