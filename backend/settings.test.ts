import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { environment, game } from "./src/settings";
const c = game.parse(JSON.parse(readFileSync(new URL("../config/game.example.json", import.meta.url), "utf8")));
test("rejects invalid ports and unsupported config versions", () => {
	expect(environment.safeParse({ PORT: 65536 }).success).toBe(false);
	expect(game.safeParse({ schemaVersion: 3, rounds: [] }).success).toBe(false);
});
test("accepts an independent nine-word Big Lingo pool and rejects short pools", () => {
	expect(c.bigWords?.length).toBeGreaterThanOrEqual(9);
	expect(game.safeParse({ ...c, bigWords: c.bigWords?.slice(0, 3) }).success).toBe(false);
});
