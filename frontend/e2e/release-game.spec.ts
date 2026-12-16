import { expect, test, type Page } from "@playwright/test";

const pin = process.env.PRESENTER_PIN ?? "1234";
type Controller = { phase: string; round: number; wordNumber: number; winner?: number | null; currentAnswer?: string; bigAnswer?: string; teams: { score: number }[]; state?: { active: number; bag?: Record<string, number> } };
async function controller(page: Page) { const response = await page.request.get("/api/game/controller"); expect(response.ok()).toBeTruthy(); return (await response.json()) as Controller; }
async function waitPhase(page: Page, phase: string) { await expect.poll(async () => (await controller(page)).phase, { timeout: 10_000 }).toBe(phase); }
async function login(page: Page) { await page.goto("/presentatie"); await page.getByLabel("Pincode").fill(pin); await page.getByRole("button", { name: "Inloggen" }).click(); await expect(page.getByRole("heading", { name: "Kerstballen Lingo" })).toBeVisible(); }
async function resetAndStart(page: Page) { await login(page); const reset = page.getByRole("button", { name: "Spel resetten" }); if (await reset.isVisible()) { page.once("dialog", (dialog) => dialog.accept()); await reset.click(); await expect.poll(async () => (await controller(page)).phase).toBe("LOBBY"); } await page.reload(); await page.getByRole("button", { name: "Start spel" }).click(); await waitPhase(page, "WORD_READY"); }
async function submit(page: Page, answer: string) { await page.getByLabel("Antwoord").fill(answer); await page.getByRole("button", { name: "Antwoord indienen" }).click(); }
async function playNormal(page: Page, mode: "correct" | "steal" | "unsuccessful") {
 const before = await controller(page); const answer = before.currentAnswer!; await page.getByRole("button", { name: "Start woord" }).click(); await waitPhase(page, "WORD_PLAYING");
 if (mode === "correct") await submit(page, answer);
 else { await page.getByRole("button", { name: "Stoppen" }).click(); await waitPhase(page, "WORD_STEAL"); if (mode === "steal") { await page.locator("button:not([disabled])").filter({ hasText: "drukt" }).first().click(); await submit(page, answer); } else await page.getByRole("button", { name: "Niemand weet het" }).click(); }
 await waitPhase(page, "WORD_RESULT"); return { answer, successful: mode !== "unsuccessful" };
}
async function completeBig(page: Page, seconds: 30 | 60, solve: boolean) {
 await page.getByRole("button", { name: `Start ${seconds} seconden` }).click(); await waitPhase(page, "BIG_WORD_PLAYING");
 if (solve) { await page.getByRole("button", { name: "Rood drukt", exact: true }).click(); await waitPhase(page, "BIG_WORD_ANSWERING"); await page.getByRole("button", { name: "Correct", exact: true }).click(); }
 else await page.getByRole("button", { name: "Stoppen" }).click();
 await waitPhase(page, "BIG_WORD_RESULT");
}

test("complete presenter-driven three-round game with independent Big Lingo pool", async ({ browser }) => {
 const presenterContext = await browser.newContext(); const beamerContext = await browser.newContext({ viewport: { width: 1280, height: 720 } });
 const presenter = await presenterContext.newPage(); const beamer = await beamerContext.newPage(); await beamer.goto("/beamer"); await resetAndStart(presenter);
 for (let round = 1; round <= 3; round++) {
  for (let slot = 1; slot <= 3; slot++) {
   const mode = round === 1 && slot === 2 ? "steal" : round === 1 && slot === 3 ? "unsuccessful" : "correct";
   const result = await playNormal(presenter, mode);
   await presenter.getByRole("button", { name: "Volgende" }).click();
   if (result.successful) { await waitPhase(presenter, "BALL_DRAW"); await presenter.getByRole("button", { name: "Rood", exact: true }).click(); }
   await waitPhase(presenter, "BIG_WORD_READY");
   await completeBig(presenter, round === 2 ? 60 : 30, round === 1 && slot === 1);
   await expect(beamer.locator(".scoreboard article")).toHaveCount(3);
   await presenter.getByRole("button", { name: "Volgende" }).click();
   if (slot < 3) await waitPhase(presenter, "WORD_READY"); else await waitPhase(presenter, "ROUND_RESULT");
  }
  if (round < 3) { await expect(presenter.getByText(/zes ballen van elke kleur/)).toBeVisible(); await presenter.getByRole("button", { name: "Volgende" }).click(); await waitPhase(presenter, "WORD_READY"); }
 }
 await presenter.getByRole("button", { name: "Volgende" }).click(); await waitPhase(presenter, "GAME_FINISHED");
 const final = await controller(presenter); const scores = final.teams.map((team) => team.score); expect(scores.reduce((sum, score) => sum + score, 0)).toBeGreaterThan(0); expect(final.winner).not.toBeNull(); await expect(beamer.getByText(/wint!/)).toBeVisible(); await beamer.reload(); await expect(beamer.locator(".scoreboard article")).toHaveCount(3);
 await presenterContext.close(); await beamerContext.close();
});
