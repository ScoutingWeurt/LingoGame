import { expect, test } from "@playwright/test";
import { io } from "socket.io-client";

const pin = process.env.PRESENTER_PIN ?? "1234";

test("authentication boundaries, cookies, CSRF and bearer-token rejection", async ({ page, context }) => {
  test.setTimeout(90_000);
  const anonymousController = await page.request.get("/api/game/controller");
  expect(anonymousController.status()).toBe(401);
  const anonymousCommand = await page.request.post("/api/game/commands", {
    data: { id: crypto.randomUUID(), revision: 0, action: { type: "reset", confirm: true } },
  });
  expect(anonymousCommand.status()).toBe(401);
  const bearer = await page.request.get("/api/game/controller", {
    headers: { Authorization: "Bearer temporary-m02-token" },
  });
  expect(bearer.status()).toBe(401);

  for (let attempt = 0; attempt < 5; attempt++) {
    const invalid = await page.request.post("/api/auth/login", {
      headers: { "X-Forwarded-For": `203.0.113.${attempt + 1}` },
      data: { pin: "9999" },
    });
    expect(invalid.status()).toBe(401);
  }
  const limited = await page.request.post("/api/auth/login", {
    headers: { "X-Forwarded-For": "198.51.100.99" },
    data: { pin: "9999" },
  });
  expect(limited.status()).toBe(429);
  await page.waitForTimeout(1_300);

  await page.goto("/presentatie");
  await page.getByLabel("Pincode").fill(pin);
  await page.getByRole("button", { name: "Inloggen" }).click();
  await expect(page.getByRole("heading", { name: "Kerstballen Lingo" })).toBeVisible();
  const cookies = await context.cookies();
  const sessionCookie = cookies.find((cookie) => cookie.name === "lingo_session");
  expect(sessionCookie?.httpOnly).toBe(true);
  expect(sessionCookie?.sameSite).toBe("Strict");
  expect(sessionCookie?.secure).toBe(false);

  const session = await page.request.get("/api/auth/session");
  expect(session.ok()).toBeTruthy();
  const csrf = ((await session.json()) as { csrf: string }).csrf;
  const missingCsrf = await page.request.post("/api/game/commands", {
    data: { id: crypto.randomUUID(), revision: 0, action: { type: "reset", confirm: true } },
  });
  expect(missingCsrf.status()).toBe(403);
  const invalidCsrf = await page.request.post("/api/game/commands", {
    headers: { "X-CSRF-Token": "invalid" },
    data: { id: crypto.randomUUID(), revision: 0, action: { type: "reset", confirm: true } },
  });
  expect(invalidCsrf.status()).toBe(403);
  expect(csrf).toBeTruthy();

  const publicSnapshot = await page.request.get("/api/game");
  const publicBody = await publicSnapshot.text();
  expect(publicBody).not.toContain("currentAnswer");
  expect(publicBody).not.toContain("bigAnswer");
  expect(publicBody).not.toContain("events");

  const socket = io(process.env.BASE_URL ?? "http://localhost:8080", { transports: ["websocket", "polling"] });
  const publicMessage = await new Promise<unknown>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("public Socket.IO update timeout")), 5_000);
    socket.once("game:update", (message: unknown) => { clearTimeout(timeout); resolve(message); });
  });
  socket.close();
  const publicSocketBody = JSON.stringify(publicMessage);
  expect(publicSocketBody).not.toContain("currentAnswer");
  expect(publicSocketBody).not.toContain("bigAnswer");
  expect(publicSocketBody).not.toContain("events");

  if (process.env.EXPECT_SESSION_EXPIRATION === "true") {
    await page.waitForTimeout(Number(process.env.SESSION_EXPIRATION_WAIT_MS ?? "5_500"));
    expect((await page.request.get("/api/auth/session")).status()).toBe(401);
    expect((await page.request.get("/api/game/controller")).status()).toBe(401);
    await page.reload();
    await page.getByLabel("Pincode").fill(pin);
    await page.getByRole("button", { name: "Inloggen" }).click();
    await expect(page.getByRole("heading", { name: "Kerstballen Lingo" })).toBeVisible();
  }
  await page.getByRole("button", { name: "Uitloggen" }).click();
  await expect(page.getByText("Voer de pincode van de leiding in.")).toBeVisible();
  expect((await page.request.get("/api/game/controller")).status()).toBe(401);
  expect((await page.request.post("/api/game/commands", { headers: { "X-CSRF-Token": csrf }, data: { id: crypto.randomUUID(), revision: 0, action: { type: "reset", confirm: true } } })).status()).toBe(401);
});
