import { expect, test } from "@playwright/test";

test("presenter and public beamer stay synchronized through a representative game", async ({ browser }) => {
  const presenterContext = await browser.newContext();
  const beamerContext = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const presenter = await presenterContext.newPage();
  const beamer = await beamerContext.newPage();
  await beamer.goto("/beamer");
  await presenter.goto("/presentatie");
  await presenter.getByLabel("Pincode").fill(process.env.PRESENTER_PIN ?? "1234");
  await presenter.getByRole("button", { name: "Inloggen" }).click();
  await expect(presenter.getByRole("heading", { name: "Kerstballen Lingo" })).toBeVisible();

  const reset = presenter.getByRole("button", { name: "Spel resetten" });
  presenter.once("dialog", dialog => dialog.accept());
  await reset.click();
  await presenter.reload();
  await expect(presenter.getByRole("button", { name: "Start spel" })).toBeVisible();
  await presenter.getByRole("button", { name: "Start spel" }).click();
  await presenter.getByRole("button", { name: "Start woord" }).click();
  await presenter.getByLabel("Antwoord").fill("ZARA");
  await presenter.getByRole("button", { name: "Antwoord indienen" }).click();
  await expect(beamer.locator(".grid")).toBeVisible();
  await presenter.getByLabel("Antwoord").fill("ZARO");
  await presenter.getByRole("button", { name: "Antwoord indienen" }).click();
  await expect(beamer.getByText(/Woordresultaat|Groot Lingo/)).toBeVisible();

  await presenter.getByRole("button", { name: "Volgende" }).click();
  await expect(presenter.getByRole("button", { name: "Groen" })).toBeVisible();
  await presenter.getByRole("button", { name: "Groen" }).click();
  await expect(presenter.getByRole("button", { name: "Rood" })).toBeEnabled();
  await presenter.getByRole("button", { name: "Rood" }).click();
  await presenter.getByRole("button", { name: "Start 30 seconden" }).click();
  await expect(beamer.locator(".anagram")).toBeVisible();
  const buzzer = presenter.locator("button:not([disabled])").filter({ hasText: "drukt" }).first();
  await buzzer.click();
  await expect(beamer.getByText(/timer gepauzeerd/)).toBeVisible();
  await presenter.getByRole("button", { name: "Incorrect" }).click();
  await expect(beamer.locator(".anagram")).toBeVisible();
  await presenter.locator("button:not([disabled])").filter({ hasText: "drukt" }).first().click();
  await presenter.getByRole("button", { name: "Correct", exact: true }).click();
  await expect(beamer.getByText(/wint 10 punten/)).toBeVisible();
  await beamer.reload();
  await expect(beamer.locator(".scoreboard")).toBeVisible();
  await presenterContext.close();
  await beamerContext.close();
});
