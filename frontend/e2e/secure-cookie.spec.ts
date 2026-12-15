import { expect, test } from "@playwright/test";

test("cookie security matches the configured deployment mode", async ({ page, context }) => {
  const response = await page.request.post("/api/auth/login", { data: { pin: process.env.PRESENTER_PIN ?? "1234" } });
  expect(response.status()).toBe(201);
  const sessionCookie = (await context.cookies()).find((cookie) => cookie.name === "lingo_session");
  expect(sessionCookie?.httpOnly).toBe(true);
  expect(sessionCookie?.sameSite).toBe("Strict");
  expect(sessionCookie?.secure).toBe(process.env.EXPECT_SECURE_COOKIE === "true");
});
