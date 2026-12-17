import { expect, test } from "@playwright/test";

const pin = process.env.PRESENTER_PIN ?? "1234";
let original: { revision: number; config: unknown } | undefined;

test.afterEach(async ({ page }) => {
  if (!original) return;
  const session = await page.request.get("/api/auth/session");
  if (!session.ok()) return;
  const csrf = ((await session.json()) as { csrf: string }).csrf;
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
  await roundSelects.last().selectOption({ label: "7 letters" });
  await page.getByLabel("7 letterwoorden", { exact: true }).fill("VAKANTY\nZOMEREN\nREGENBO");
  await page.getByRole("button", { name: "Meerdere woorden toevoegen" }).last().click();
  await expect(page.getByText(/7 letters \(\d+ beschikbaar, \d+ nodig/)).toBeVisible();
  await page.getByRole("button", { name: "Opslaan" }).click();
  await expect(page.getByText("Opgeslagen.")).toBeVisible();
  await page.reload();
  expect(await page.locator(".round-row select").count()).toBeGreaterThanOrEqual(4);
  await expect(page.locator(".round-row select").last().locator("option:checked")).toHaveText("7 letters");
  await expect(page.getByRole("textbox", { name: "VAKANTY" }).first()).toHaveValue("VAKANTY");
});
