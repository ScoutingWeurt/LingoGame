import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { game } from "./src/settings";
import { ConfigurationRepository, fromBootstrap, normalizeEditable, toEngineConfig, validateEditable } from "./src/configuration";
import { Store } from "./src/store";

const bootstrap = game.parse(JSON.parse(readFileSync(new URL("../config/game.example.json", import.meta.url), "utf8")));

test("imports bootstrap configuration and reports the editable capacity", () => {
	const editable = fromBootstrap(bootstrap);
	const validation = validateEditable(editable);
	expect(editable.rounds).toHaveLength(3);
	expect(editable.normalWords["4"]).toHaveLength(3);
	expect(validation.valid).toBe(true);
});

test("normalizes editable words and team names", () => {
	const editable = fromBootstrap(bootstrap);
	const normalized = normalizeEditable({ ...editable, teams: editable.teams.map((team) => ({ ...team, name: ` ${team.name.toLowerCase()} ` })), rounds: editable.rounds.map((round) => ({ length: String(round.length) })), bigWords: editable.bigWords.map((word) => ` ${word.toLowerCase()} `) });
	expect(normalized.teams[0].name).toBe("rood");
	expect(normalized.bigWords[0]).toBe(editable.bigWords[0]);
	expect(normalized.rounds[0].length).toBe(4);
});

test("selects distinct normal words across repeated lengths", () => {
	const editable = fromBootstrap(bootstrap);
	const selected = toEngineConfig(editable, bootstrap);
	const words = selected.rounds.flatMap((round) => round.words);
	expect(new Set(words).size).toBe(words.length);
});

test("permits a short independent Big Lingo pool without invalid legacy duplicates", () => {
	const editable = fromBootstrap(bootstrap);
	const shortPool = { ...editable, bigWords: editable.bigWords.slice(0, 1) };
	const validation = validateEditable(shortPool);
	expect(validation.valid).toBe(true);
	expect(toEngineConfig(shortPool, bootstrap).bigWords).toHaveLength(1);
});

test("persists the selected normal plan and Big Lingo layouts when a game starts", async () => {
	const editable = fromBootstrap(bootstrap);
	const selected = toEngineConfig(editable, bootstrap);
	const dir = await mkdtemp(join(tmpdir(), "lingo-config-"));
	const store = await Store.open(bootstrap, dir, Date.now, () => Promise.resolve(selected));
	await store.execute({ id: randomUUID(), revision: store.revision, action: { type: "advance" } });
	const reopened = await Store.open(bootstrap, dir);
	expect(reopened.config.rounds.flatMap((round) => round.words)).toEqual(selected.rounds.flatMap((round) => round.words));
	expect(reopened.state.phase).toBe("WORD_READY");
});

test("serializes concurrent configuration updates using revisions", async () => {
	const dir = await mkdtemp(join(tmpdir(), "lingo-config-concurrent-"));
	const repository = new ConfigurationRepository(dir, bootstrap);
	await repository.load();
	const draft = fromBootstrap(bootstrap);
	const results = await Promise.allSettled([repository.update(0, draft), repository.update(0, draft)]);
	expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
	expect(repository.snapshot().revision).toBe(1);
});
