import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { game } from "./src/settings";
import { ConfigurationRepository, fromBootstrap, normalizeEditable, toEngineConfig, validateEditable } from "./src/configuration";
import { Store } from "./src/store";
import type { Action } from "./src/engine";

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

test("selects distinct normal words across repeated round lengths", () => {
	const editable = fromBootstrap(bootstrap);
	const repeated = {
		...editable,
		rounds: [{ length: 4 }, { length: 4 }, { length: 5 }],
		normalWords: {
			...editable.normalWords,
			4: [...editable.normalWords["4"], "MERA", "NOVA", "PINO"],
		},
	};
	const selected = toEngineConfig(repeated, bootstrap);
	const words = selected.rounds.flatMap((round) => round.words);
	expect(new Set(words).size).toBe(words.length);
	expect(selected.rounds.map((round) => round.words[0]?.length)).toEqual([4, 4, 5]);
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

test("reset does not select or require an incomplete saved configuration", async () => {
	const dir = await mkdtemp(join(tmpdir(), "lingo-config-reset-"));
	try {
		const repository = new ConfigurationRepository(dir, bootstrap);
		await repository.load();
		const incomplete = { ...fromBootstrap(bootstrap), normalWords: { "4": [] } };
		await repository.update(0, incomplete);
		const store = await Store.open(bootstrap, dir, Date.now, () => repository.selectEngineConfig());
		await store.execute({ id: randomUUID(), revision: store.revision, action: { type: "reset", confirm: true } });
		expect(store.state.phase).toBe("LOBBY");
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
});

test("replays two selected configurations and the second game's state after restart", async () => {
	const dir = await mkdtemp(join(tmpdir(), "lingo-config-replay-"));
	try {
		const editable = fromBootstrap(bootstrap);
		const first = toEngineConfig(editable, bootstrap);
		const secondEditable = { ...editable, teamOrder: "fixed" as const, bigWords: ["KERSTBALLENLUKA", "KERSTBALLENVEMI", "KERSTBALLENZARO"] };
		const second = toEngineConfig(secondEditable, bootstrap);
		let selection = 0;
		let store = await Store.open(bootstrap, dir, Date.now, async () => selection++ === 0 ? first : second);
		const send = (action: Action) => store.execute({ id: randomUUID(), revision: store.revision, action });
		await send({ type: "advance" });
		await send({ type: "reset", confirm: true });
		await send({ type: "advance" });
		await send({ type: "start" });
		await send({ type: "stop" });
		await send({ type: "advance" });
		const before = { state: structuredClone(store.state), config: store.config, arrangement: store.state.arrangement };
		store = await Store.open(bootstrap, dir);
		expect(store.config.teamOrder).toBe(second.teamOrder);
		expect(store.config.bigWords).toEqual(second.bigWords);
		expect(store.state).toEqual(before.state);
		expect(store.state.arrangement).toBe(before.arrangement);
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
});
