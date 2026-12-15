import { expect, test, type Page } from "@playwright/test";

const pin = process.env.PRESENTER_PIN ?? "1234";

async function login(page: Page) {
  await page.goto("/presentatie");
  await page.getByLabel("Pincode").fill(pin);
  await page.getByRole("button", { name: "Inloggen" }).click();
  await expect(page.getByRole("heading", { name: "Kerstballen Lingo" })).toBeVisible();
}

async function state(page: Page) {
  const response = await page.request.get("/api/game/controller");
  expect(response.ok()).toBeTruthy();
  return (await response.json()) as {
    revision: number;
    phase: string;
    currentAnswer?: string;
    participants?: number[];
    tieScores?: number[];
    shortage?: boolean;
    state: { scores: number[] };
  };
}

async function command(page: Page, action: Record<string, unknown>, csrf: string) {
  const current = await state(page);
  const response = await page.request.post("/api/game/commands", {
    headers: { "X-CSRF-Token": csrf },
    data: {
      id: crypto.randomUUID(),
      revision: current.revision,
      action,
    },
  });
  expect(response.ok()).toBeTruthy();
  return response.json();
}

async function waitPhase(page: Page, phase: string) {
  await expect.poll(async () => (await state(page)).phase, { timeout: 10_000 }).toBe(phase);
}

test("tiebreaker repeats and resolves after reserve exhaustion", async ({ browser }) => {
  const presenterContext = await browser.newContext();
  const beamerContext = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const presenter = await presenterContext.newPage();
  const beamer = await beamerContext.newPage();
  await beamer.goto("/beamer");
  await login(presenter);

  const session = await presenter.request.get("/api/auth/session");
  const { csrf } = (await session.json()) as { csrf: string };
  await command(presenter, { type: "reset", confirm: true }, csrf);
  await command(presenter, { type: "advance" }, csrf);

  // Prepare a tied 0-0-0 final score using the authoritative command API only
  // for isolation. The tiebreaker itself is controlled through the presenter.
  for (let round = 0; round < 3; round++) {
    for (let slot = 0; slot < 3; slot++) {
      await command(presenter, { type: "start" }, csrf);
      await command(presenter, { type: "stop" }, csrf);
      await command(presenter, { type: "advance" }, csrf);
      await command(presenter, { type: "advance" }, csrf);
      if (slot < 2) {
        await command(presenter, { type: "start", seconds: 30 }, csrf);
        await command(presenter, { type: "stop" }, csrf);
        await command(presenter, { type: "advance" }, csrf);
      }
    }
    if (round < 2) await command(presenter, { type: "advance" }, csrf);
  }
  await command(presenter, { type: "advance" }, csrf);
  await waitPhase(presenter, "TIEBREAK_READY");
  const tied = await state(presenter);
  expect(tied.participants).toEqual([0, 1, 2]);
  expect(tied.state.scores).toEqual([0, 0, 0]);

  // Two complete tiebreak rounds consume all six reserve words and keep the
  // regular scores unchanged. Each answer is entered through the presenter.
  for (let cycle = 0; cycle < 2; cycle++) {
    let completedScores: number[] = [];
    for (let participant = 0; participant < 3; participant++) {
      await presenter.getByRole("button", { name: "Start woord" }).click();
      await waitPhase(presenter, "TIEBREAK_PLAYING");
      const answer = (await state(presenter)).currentAnswer!;
      await presenter.getByLabel("Antwoord").fill(answer);
      await presenter.getByRole("button", { name: "Antwoord indienen" }).click();
      await waitPhase(presenter, "TIEBREAK_RESULT");
      if (participant === 2) completedScores = (await state(presenter)).tieScores ?? [];
      await expect(presenter.getByText(new RegExp(`Resultaat: ${answer}`))).toBeVisible();
      await presenter.getByRole("button", { name: "Volgende" }).click();
      await waitPhase(presenter, participant === 2 ? "TIEBREAK_READY" : "TIEBREAK_READY");
    }
    const progress = await state(presenter);
    expect(completedScores.filter((score) => score === 5)).toHaveLength(3);
    expect(progress.state.scores).toEqual([0, 0, 0]);
    if (cycle === 0) expect(progress.shortage).toBe(false);
  }

  const exhausted = await state(presenter);
  expect(exhausted.shortage).toBe(true);
  await expect(beamer.getByText("Beslissingsronde")).toBeVisible();
  await presenter.getByRole("button", { name: /wint wegens onvoldoende reservewoorden/ }).first().click();
  await waitPhase(presenter, "GAME_FINISHED");
  await expect(beamer.getByText(/wint!/)).toBeVisible();
  await presenterContext.close();
  await beamerContext.close();
});
