import { expect, test, type Page } from "@playwright/test";

const pin = process.env.PRESENTER_PIN ?? "1234";

type Controller = {
  phase: string;
  round: number;
  wordNumber: number;
  winner?: number | null;
  currentAnswer?: string;
  bigAnswer?: string;
  teams: { score: number }[];
  state?: { active: number; bag?: Record<string, number> };
};

async function controller(page: Page) {
  const response = await page.request.get("/api/game/controller");
  expect(response.ok()).toBeTruthy();
  return (await response.json()) as Controller;
}

async function waitPhase(page: Page, phase: string) {
  await expect.poll(async () => (await controller(page)).phase, { timeout: 10_000 }).toBe(phase);
}

async function login(page: Page) {
  await page.goto("/presentatie");
  await page.getByLabel("Pincode").fill(pin);
  await page.getByRole("button", { name: "Inloggen" }).click();
  await expect(page.getByRole("heading", { name: "Kerstballen Lingo" })).toBeVisible();
}

async function resetAndStart(page: Page) {
  await login(page);
  const reset = page.getByRole("button", { name: "Spel resetten" });
  if (await reset.isVisible()) {
    page.once("dialog", (dialog) => dialog.accept());
    await reset.click();
    await expect.poll(async () => (await controller(page)).phase).toBe("LOBBY");
  }
  await page.reload();
  await page.getByRole("button", { name: "Start spel" }).click();
  await waitPhase(page, "WORD_READY");
}

function wrongGuess(answer: string) {
  const letters = [...answer];
  letters[letters.length - 1] = letters[letters.length - 1] === "A" ? "B" : "A";
  return letters.join("");
}

async function submitGuess(page: Page, word: string) {
  await page.getByLabel("Antwoord").fill(word);
  await page.getByRole("button", { name: "Antwoord indienen" }).click();
}

async function startWord(page: Page) {
  await page.getByRole("button", { name: "Start woord" }).click();
  await waitPhase(page, "WORD_PLAYING");
}

async function draw(page: Page, color: "Groen" | "Rood" | "Goud") {
  await page.getByRole("button", { name: color, exact: true }).click();
  if (color === "Groen") await expect(page.getByText(/Groen: 5/)).toBeVisible();
  if (color === "Rood") await waitPhase(page, "BIG_WORD_READY");
}

async function startBig(page: Page, seconds: 30 | 60) {
  await page.getByRole("button", { name: `Start ${seconds} seconden` }).click();
  await waitPhase(page, "BIG_WORD_PLAYING");
}

async function buzzAndAssess(page: Page, team: string, correct: boolean) {
  await page.getByRole("button", { name: `${team} drukt`, exact: true }).click();
  await waitPhase(page, "BIG_WORD_ANSWERING");
  await page.getByRole("button", { name: correct ? "Correct" : "Incorrect", exact: true }).click();
  await waitPhase(page, correct ? "BIG_WORD_RESULT" : "BIG_WORD_PLAYING");
}

async function finishBig(page: Page, team: string) {
  await buzzAndAssess(page, team, true);
  await page.getByRole("button", { name: "Volgende" }).click();
  await waitPhase(page, "WORD_READY");
}

async function playSuccessfulNormal(page: Page, incorrectFirst = false) {
  const before = await controller(page);
  const answer = before.currentAnswer!;
  const active = before.teams[before.state?.active ?? 0]?.score ?? 0;
  await startWord(page);
  if (incorrectFirst) {
    await submitGuess(page, wrongGuess(answer));
    await expect.poll(async () => (await controller(page)).phase).toBe("WORD_PLAYING");
  }
  await submitGuess(page, answer);
  await waitPhase(page, "WORD_RESULT");
  await expect(page.getByText(new RegExp(`Resultaat: ${answer}`))).toBeVisible();
  const after = await controller(page);
  expect(after.teams[before.state?.active ?? 0].score).toBeGreaterThan(active);
}

test("complete presenter-driven three-round game with public beamer", async ({ browser }) => {
  const presenterContext = await browser.newContext();
  const beamerContext = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const presenter = await presenterContext.newPage();
  const beamer = await beamerContext.newPage();
  await beamer.goto("/beamer");
  await resetAndStart(presenter);

  // Round 1, word 1: feedback, scoring, green and gold draws, and a 30-second Big Lingo.
  await playSuccessfulNormal(presenter, true);
  await presenter.getByRole("button", { name: "Volgende" }).click();
  await waitPhase(presenter, "BALL_DRAW");
  await expect(presenter.getByText(/Groen: 6/)).toBeVisible();
  await draw(presenter, "Groen");
  await expect(presenter.getByText(/Groen: 5/)).toBeVisible();
  await draw(presenter, "Goud");
  await waitPhase(presenter, "BIG_WORD_READY");
  await expect(beamer.getByText("Groot Lingo")).toBeVisible();
  await expect(beamer.locator(".anagram")).toHaveCount(0);
  const firstBig = await controller(presenter);
  await startBig(presenter, 30);
  await expect(beamer.locator(".anagram-tile")).toHaveCount(firstBig.bigAnswer!.length);
  const anagramGeometry = await beamer.locator(".anagram-tile").evaluateAll((tiles) => tiles.map((tile) => {
    const tileRect = tile.getBoundingClientRect();
    const letterRect = tile.querySelector<HTMLElement>(".tile-letter")!.getBoundingClientRect();
    const marker = tile.querySelector<HTMLElement>(".tile-marker");
    return { tile: tileRect.toJSON(), letter: letterRect.toJSON(), marker: marker?.getBoundingClientRect().toJSON() };
  }));
  for (const geometry of anagramGeometry) {
    expect(geometry.letter.left).toBeGreaterThanOrEqual(geometry.tile.left);
    expect(geometry.letter.right).toBeLessThanOrEqual(geometry.tile.right);
    if (geometry.marker && geometry.marker.width > 0) {
      expect(geometry.marker.width / geometry.tile.width).toBeGreaterThan(.8);
    }
  }
  await presenter.getByRole("button", { name: "Stoppen" }).click();
  await waitPhase(presenter, "BIG_WORD_RESULT");
  await presenter.getByRole("button", { name: "Volgende" }).click();
  await waitPhase(presenter, "WORD_READY");

  // Round 1, word 2: successful steal and red draw, then an incorrect/correct Big Lingo.
  await startWord(presenter);
  await presenter.getByRole("button", { name: "Stoppen" }).click();
  await waitPhase(presenter, "WORD_STEAL");
  await presenter.getByRole("button", { name: "Rood drukt", exact: true }).click();
  await submitGuess(presenter, (await controller(presenter)).currentAnswer!);
  await waitPhase(presenter, "WORD_RESULT");
  await presenter.getByRole("button", { name: "Volgende" }).click();
  await waitPhase(presenter, "BALL_DRAW");
  await draw(presenter, "Rood");
  const secondBig = await controller(presenter);
  await startBig(presenter, 60);
  await expect(beamer.locator(".anagram-tile")).toHaveCount(secondBig.bigAnswer!.length);
  await buzzAndAssess(presenter, "Rood", false);
  await expect(beamer.getByText(/Rood/)).toBeVisible();
  await finishBig(presenter, "Goud");

  // Round 1, word 3: unsuccessful steal completed explicitly; no answer is revealed.
  await startWord(presenter);
  await presenter.getByRole("button", { name: "Stoppen" }).click();
  await waitPhase(presenter, "WORD_STEAL");
  await presenter.getByRole("button", { name: "Niemand weet het" }).click();
  await waitPhase(presenter, "WORD_RESULT");
  await expect(beamer.getByText("Woordresultaat")).toBeVisible();
  await presenter.getByRole("button", { name: "Volgende" }).click();
  await waitPhase(presenter, "ROUND_RESULT");
  await expect(beamer.getByText(/zes ballen van elke kleur/)).toBeVisible();

  // Rounds 2 and 3: all remaining scheduled words are controlled through the UI.
  for (const round of [2, 3]) {
    await presenter.getByRole("button", { name: "Volgende" }).click();
    await waitPhase(presenter, "WORD_READY");
    // Word 1 opens the draw and anagram; solving Big Lingo means later words
    // in the same round proceed directly without another draw.
    await playSuccessfulNormal(presenter, true);
    await presenter.getByRole("button", { name: "Volgende" }).click();
    await waitPhase(presenter, "BALL_DRAW");
    await draw(presenter, "Groen");
    await draw(presenter, "Goud");
    const big = await controller(presenter);
    await startBig(presenter, round === 2 ? 60 : 30);
    await buzzAndAssess(presenter, "Rood", true);
    await expect(beamer.getByText(/wint 10 punten/)).toBeVisible();
    await presenter.getByRole("button", { name: "Volgende" }).click();
    await waitPhase(presenter, "WORD_READY");
    expect(big.bigAnswer).toBeTruthy();

    for (let word = 2; word <= 3; word++) {
      await playSuccessfulNormal(presenter, false);
      await presenter.getByRole("button", { name: "Volgende" }).click();
      await waitPhase(presenter, word === 3 ? "ROUND_RESULT" : "WORD_READY");
    }
  }

  await presenter.getByRole("button", { name: "Volgende" }).click();
  await waitPhase(presenter, "GAME_FINISHED");

  const final = await controller(presenter);
  expect(final.phase).toBe("GAME_FINISHED");
  const scores = final.teams.map((team) => team.score);
  expect(scores).toHaveLength(3);
  expect(scores).toEqual([35, 9, 19]);
  expect(final.winner).not.toBeNull();
  await expect(beamer.locator(".scoreboard article")).toHaveCount(3);
  await beamer.reload();
  await expect(beamer.locator(".scoreboard article")).toHaveCount(3);
  await presenterContext.close();
  await beamerContext.close();
});
