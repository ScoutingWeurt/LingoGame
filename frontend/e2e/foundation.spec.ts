import { expect, test } from "@playwright/test";
import { io } from "socket.io-client";
for (const [path, heading] of [
	["/", "Scherm kiezen"],
	["/beamer", "Kerstballen Lingo"],
	["/presentatie", "Spelbediening"],
]) {
	test(path, async ({ page }) => {
		await page.goto(path);
		await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
	});
}
test("proxied health and websocket", async ({ request }) => {
	for (const [path, status] of [
		["live", "ok"],
		["ready", "ready"],
	]) {
		expect(
				await (await request.get("/api/health/" + path)).json(),
		).toEqual({ status });
	}
	const socket = io(process.env["BASE_URL"] ?? "http://localhost:8080", {
		autoConnect: false,
		transports: ["websocket"],
		reconnection: false,
	});
	try {
		await new Promise<void>((resolve, reject) => {
			socket.once("connect", resolve).once("connect_error", reject).connect();
		});
	} finally {
		socket.close();
	}
});

test("public snapshot excludes private state and anonymous commands fail closed", async ({
	request,
}) => {
	const before = await (await request.get("/api/game")).json();
	expect(before).not.toHaveProperty("currentAnswer");
	expect(before).not.toHaveProperty("state");
	expect([401, 403]).toContain((await request.get("/api/game/controller")).status());
	const denied = await request.post("/api/game/commands", { data: { id: "3578213e-80db-49ef-a6c3-742fd2070898", revision: before.revision, action: { type: "reset", confirm: true } } });
	expect([401, 403]).toContain(denied.status());
	expect(
			(await (await request.get("/api/game")).json()).revision,
	).toBe(before.revision);
});
