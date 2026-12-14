import { expect, test } from "vitest";
import { environment, game } from "./src/settings";
test("rejects invalid ports and unsupported config versions", () => {
	expect(environment.safeParse({ PORT: 65536 }).success).toBe(false);
	expect(game.safeParse({ schemaVersion: 2, rounds: [] }).success).toBe(false);
});
