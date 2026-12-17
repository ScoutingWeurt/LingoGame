import { expect, test } from "@playwright/test";

const pin = process.env.PRESENTER_PIN ?? "1234";
let original: { revision: number; config: unknown } | undefined;

test.afterEach(async ({ page }) => {
  if (!original) return;
  const session = await page.request.get("/api/auth/session");
  if (!session.ok()) return;
  const csrf = ((await session.json()) as { csrf: string }).csrf;
  const controller = await page.request.get("/api/game/controller");
  if (controller.ok()) {
    const state = (await controller.json()) as { phase: string; revision: number };
    if (state.phase !== "LOBBY") {
      await page.request.post("/api/game/commands", { headers: { "X-CSRF-Token": csrf }, data: { id: crypto.randomUUID(), revision: state.revision, action: { type: "reset", confirm: true } } });
    }
  }
  const current = await page.request.get("/api/config");
  if (current.ok()) {
    const value = (await current.json()) as { revision: number };
    await page.request.put("/api/config", { headers: { "X-CSRF-Token": csrf }, data: { revision: value.revision, config: original.config } });
  }
  original = undefined;
});

test("presenter can edit, validate and persist a multi-round configuration", async ({ page }) => {
  await page.goto("/presentatie");
  await page.getByLabel("Pincode").fill(pin);
  await page.getByRole("button", { name: "Inloggen" }).click();
  await expect(page.getByRole("heading", { name: "Kerstballen Lingo" })).toBeVisible();
  const reset = page.getByRole("button", { name: "Spel resetten" });
  if (await reset.isVisible()) {
    page.once("dialog", dialog => dialog.accept());
    await reset.click();
    await expect.poll(async () => (await (await page.request.get("/api/game/controller")).json()).phase).toBe("LOBBY");
  }
  await expect(page.getByRole("link", { name: "Spelinstellingen" })).toBeVisible();
  await page.getByRole("link", { name: "Spelinstellingen" }).click();
  await expect(page.getByRole("heading", { name: "Spelinstellingen" })).toBeVisible();
  original = await page.request.get("/api/config").then(async response => await response.json() as { revision: number; config: unknown });
  await expect(page.getByText(/4 letters \(3 beschikbaar/)).toBeVisible();

  if (await page.locator(".round-row select").count() < 4) {
    await page.getByRole("button", { name: "Ronde toevoegen" }).click();
  }
  const roundSelects = page.locator(".round-row select");
  await expect(roundSelects).toHaveCount(4);
  await roundSelects.last().selectOption({ label: "7 letters" });
  await expect(roundSelects.last().locator("option:checked")).toHaveText("7 letters");
  await page.getByLabel("7 letterwoorden", { exact: true }).fill("VAKANTY\nZOMEREN\nREGENBO");
  await page.getByRole("button", { name: "Meerdere woorden toevoegen" }).last().click();
  await expect(page.getByText(/7 letters \(\d+ beschikbaar, \d+ nodig/)).toBeVisible();
  await page.getByRole("button", { name: "Opslaan" }).click();
  await expect(page.getByText("Opgeslagen.")).toBeVisible();
  await page.reload();
  expect(await page.locator(".round-row select").count()).toBeGreaterThanOrEqual(4);
  const persisted = await page.request.get("/api/config").then(async response => await response.json() as { config: { rounds: { length: number }[] } });
  expect(persisted.config.rounds.slice(-4).map(round => Number(round.length))).toEqual([4, 5, 6, 7]);
  await expect(page.getByRole("textbox", { name: "VAKANTY" }).first()).toHaveValue("VAKANTY");
});

test("plays a configured four-round schedule through the presenter UI", async ({ page }) => {
  test.setTimeout(120_000);
  const controller = async () => (await (await page.request.get("/api/game/controller")).json()) as { phase: string; revision: number; currentAnswer: string; round: number; slot: number; active: number; roundsTotal: number; teams: { name: string; score: number }[] };
  const waitPhase = async (phase: string) => expect.poll(async () => (await controller()).phase, { timeout: 10_000 }).toBe(phase);
  await page.goto("/presentatie");
  await page.getByLabel("Pincode").fill(pin);
  await page.getByRole("button", { name: "Inloggen" }).click();
  await expect(page.getByRole("heading", { name: "Kerstballen Lingo" })).toBeVisible();
  const reset = page.getByRole("button", { name: "Spel resetten" });
  if (await reset.isVisible()) { page.once("dialog", dialog => dialog.accept()); await reset.click(); await waitPhase("LOBBY"); }
  await page.getByRole("link", { name: "Spelinstellingen" }).click();
  await expect(page.getByRole("heading", { name: "Spelinstellingen" })).toBeVisible();
  original = await page.request.get("/api/config").then(async response => await response.json() as { revision: number; config: unknown });
  if (await page.locator(".round-row select").count() < 4) await page.getByRole("button", { name: "Ronde toevoegen" }).click();
  const rounds = page.locator(".round-row select");
  await expect(rounds).toHaveCount(4);
  for (const [index, label] of ["5 letters", "5 letters", "6 letters", "7 letters"].entries()) await rounds.nth(index).selectOption({ label });
  await page.getByLabel("5 letterwoorden", { exact: true }).fill("KERST\nSNEEU\nLICHT");
  await page.getByRole("button", { name: "Meerdere woorden toevoegen" }).nth(1).click();
  await page.getByLabel("7 letterwoorden", { exact: true }).fill("VAKANTY\nZOMEREN\nREGENBO");
  await page.getByRole("button", { name: "Meerdere woorden toevoegen" }).nth(3).click();
  await page.getByRole("button", { name: "Opslaan" }).click();
  await expect(page.getByText("Opgeslagen.")).toBeVisible();
  await page.getByRole("link", { name: "Terug naar spel" }).first().click();
  await expect(page.getByRole("button", { name: "Start spel" })).toBeVisible();
  const start = page.getByRole("button", { name: "Start spel" });
  await start.click();
  const lengths = [5, 5, 6, 7];
  const answers: string[] = [];
  for (let turn = 0; turn < 12; turn++) {
    await waitPhase("WORD_READY");
    const ready = await controller();
    expect(ready.roundsTotal).toBe(4);
    expect(ready.currentAnswer).toHaveLength(lengths[Math.floor(turn / 3)]);
    expect(ready.active).toBe((Math.floor(turn / 3) + turn % 3) % 3);
    answers.push(ready.currentAnswer);
    await page.getByRole("button", { name: "Start woord" }).click();
    await waitPhase("WORD_PLAYING");
    if (turn < 2) {
      const wrong = ready.currentAnswer[0] + (ready.currentAnswer[1] === "X" ? "Y" : "X").repeat(ready.currentAnswer.length - 1);
      await page.getByLabel("Antwoord").fill(wrong);
      await page.getByRole("button", { name: "Antwoord indienen" }).click();
      await expect.poll(async () => (await controller()).phase).toBe("WORD_PLAYING");
    }
    await page.getByLabel("Antwoord").fill(ready.currentAnswer);
    await page.getByRole("button", { name: "Antwoord indienen" }).click();
    await waitPhase("WORD_RESULT");
    await page.getByRole("button", { name: "Volgende" }).click();
    await expect.poll(async () => (await controller()).phase).toMatch(/BALL_DRAW|BIG_WORD_READY/);
    if ((await controller()).phase === "BALL_DRAW") { await page.getByRole("button", { name: "Klaar met grabbelen" }).click(); await waitPhase("BIG_WORD_READY"); }
    await page.getByRole("button", { name: "Start 30 seconden" }).click();
    await waitPhase("BIG_WORD_PLAYING");
    await page.getByRole("button", { name: "Stoppen" }).click();
    await waitPhase("BIG_WORD_RESULT");
    await page.getByRole("button", { name: "Volgende" }).click();
    await expect.poll(async () => (await controller()).phase, { timeout: 10_000 }).toMatch(/ROUND_RESULT|GAME_FINISHED/);
    if ((await controller()).phase === "ROUND_RESULT") { await page.getByRole("button", { name: "Volgende" }).click(); }
  }
  await expect.poll(async () => (await controller()).phase).toBe("GAME_FINISHED");
  expect(new Set(answers).size).toBe(12);
  const finished = await controller();
  expect(finished.teams.map(team => team.score)).toEqual([19, 19, 20]);
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Spel resetten" }).click();
  await waitPhase("LOBBY");
});
