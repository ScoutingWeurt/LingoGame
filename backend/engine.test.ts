import { readFileSync } from "node:fs";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { game } from "./src/settings";
import { feedback, green, initial, transition, shuffle } from "./src/engine";
import type { Action } from "./src/engine";
import { Store } from "./src/store";
const c = game.parse(
	JSON.parse(
		readFileSync(
			new URL("../config/game.example.json", import.meta.url),
			"utf8",
		),
	),
);
function fixture() {
	const state = initial(c),
		layouts = c.rounds.map((r) => shuffle(r.big));
	const run = (a: Action, now = 100) => transition(c, state, a, now, layouts);
	const advance = () => run({ type: "advance" }),
		start = () => run({ type: "start" });
	return { s: state, run, advance, start };
}
test("strict round configuration", () => {
	expect(game.safeParse({ ...c, secret: "x" }).success).toBe(false);
	expect(
		game.safeParse({ ...c, reserves: [c.rounds[0].words[0]] }).success,
	).toBe(false);
});
test("letter counts and green swaps preserve exact matches", () => {
	expect(feedback("ABBA", "AAAA")).toEqual([
		"RED",
		"NEUTRAL",
		"NEUTRAL",
		"RED",
	]);
	expect(feedback("ABBA", "AABB")).toEqual(["RED", "YELLOW", "RED", "YELLOW"]);
	expect(green("AABB", "ABBA")).toBe("AABB");
	expect(green("AABB", "AABB")).toBe("AABB");
});
test.each([1, 2, 3, 4, 5])("normal score for attempt %i", (attempt) => {
	const { s, run, advance, start } = fixture();
	advance();
	start();
	for (const bad of ["KARO", "Z1RO", "Z"])
		expect(() => run({ type: "guess", word: bad })).toThrow();
	for (const word of ["ZART", "ZBXX", "ZCXX", "ZDXX"].slice(0, attempt - 1)) {
		run({ type: "guess", word });
		expect(() => run({ type: "guess", word })).toThrow();
		expect(s.hint).toBe("ZAR_");
	}
	run({ type: "guess", word: " zaro " });
	expect(s.scores[0]).toBe(6 - attempt);
});
test("steal, bag limits, buzzer pause, exclusion and big award", () => {
	const { s, run, advance, start } = fixture();
	advance();
	start();
	run({ type: "stop" });
	expect(() => run({ type: "buzz", team: 0 })).toThrow();
	run({ type: "buzz", team: 1 });
	run({ type: "guess", word: "ZXXX" });
	expect(() => run({ type: "buzz", team: 1 })).toThrow();
	run({ type: "buzz", team: 2 });
	run({ type: "guess", word: "ZARO" });
	expect(s.scores).toEqual([0, 0, 1]);
	advance();
	run({ type: "draw", color: "green" });
	run({ type: "draw", color: "gold" });
	expect(s.bag).toEqual({ red: 6, green: 5, gold: 6 });
	expect(() => run({ type: "draw", color: "gold" })).toThrow();
	run({ type: "start", seconds: 60 });
	run({ type: "buzz", team: 2 }, 1100);
	expect(s.remaining).toBe(59000);
	run({ type: "assess", correct: false }, 2100);
	expect(s.deadline).toBe(61100);
	expect(() => run({ type: "buzz", team: 2 })).toThrow();
	run({ type: "buzz", team: 0 });
	run({ type: "assess", correct: true });
	expect(s.scores[0]).toBe(10);
	advance();
	expect(s.active).toBe(1);
	start();
	run({ type: "guess", word: "VEMI" });
	advance();
	expect(s.phase).toBe("WORD_READY");
	expect(() => run({ type: "draw", color: "gold" })).toThrow();
});
test("complete three rounds, nine scheduled words, repeated then resolved tiebreak", () => {
	const { s, run, advance, start } = fixture();
	advance();
	for (let r = 0; r < 3; r++) {
		expect(s.excluded).toEqual([]);
		expect(s.bag.green).toBe(6);
		for (let i = 0; i < 3; i++) {
			expect(s.active).toBe((r + i) % 3);
			start();
			run({ type: "guess", word: c.rounds[r].words[i] });
			advance();
			run({ type: "draw", color: "green" });
			run({ type: "draw", color: "red" });
			if (i < 2) {
				start();
				expect(s.deadline).toBe(30100);
				if (i === 0) {
					run({ type: "buzz", team: 0 });
					run({ type: "assess", correct: false });
				}
				run({ type: "stop" });
				advance();
			}
		}
		expect(s.phase).toBe("ROUND_RESULT");
		advance();
	}
	expect(s.scores).toEqual([15, 15, 15]);
	for (let i = 0; i < 6; i++) {
		start();
		if (i === 4) run({ type: "guess", word: c.reserves[i] });
		else run({ type: "stop" });
		advance();
	}
	expect(s.phase).toBe("GAME_FINISHED");
	expect(s.winner).toBe(1);
	expect(s.scores).toEqual([15, 15, 15]);
});
test("restart, undo, deduplication, timer races and corrupt state", async () => {
	const dir = await mkdtemp(join(tmpdir(), "lingo-"));
	let now = 100;
	try {
		let store = await Store.open(c, dir, () => now);
		const send = (action: Action) =>
			store.execute({ id: randomUUID(), revision: store.revision, action });
		expect(JSON.stringify(store.publicView())).not.toContain("ZARO");
		await expect(send({ type: "start" })).rejects.toThrow();
		expect(store.revision).toBe(0);
		const cmd = { id: randomUUID(), revision: 0, action: { type: "advance" } };
		await Promise.all([store.execute(cmd), store.execute(cmd)]);
		expect(store.revision).toBe(1);
		await send({ type: "start" });
		now += 1000;
		await send({ type: "pause" });
		const layout = store.state.arrangement;
		now += 990000;
		store = await Store.open(c, dir, () => now);
		expect(store.state.remaining).toBe(179000);
		expect(store.state.arrangement).toBe(layout);
		await send({ type: "resume" });
		now += 179000;
		await expect(send({ type: "guess", word: "ZARO" })).rejects.toThrow();
		expect(store.state.phase).toBe("WORD_STEAL");
		expect(JSON.stringify(store.publicView())).not.toContain("ZARO");
		const rev = store.revision;
		await store.tick();
		expect(store.revision).toBe(rev);
		await send({ type: "adjust", team: 2, points: -2, reason: "Correction" });
		store = await Store.open(c, dir, () => now);
		await send({ type: "undo" });
		expect(store.state.scores[2]).toBe(0);
		const file = join(dir, "game-state.json");
		await writeFile(file, "broken");
		await expect(Store.open(c, dir)).rejects.toThrow();
		expect(await readFile(file, "utf8")).toBe("broken");
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
});

test("five misses and two failed steals reveal only at result", () => {
	const { s, run, advance, start } = fixture();
	advance();
	start();
	for (const word of ["ZAAA", "ZBBB", "ZCCC", "ZDDD", "ZEEE"])
		run({ type: "guess", word });
	expect(s.phase).toBe("WORD_STEAL");
	for (const [team, word] of [
		[1, "ZFFF"],
		[2, "ZGGG"],
	] as const) {
		run({ type: "buzz", team });
		run({ type: "guess", word });
	}
	expect(s.phase).toBe("WORD_RESULT");
	expect(s.scores).toEqual([0, 0, 0]);
	advance();
	expect(s.phase).toBe("BIG_WORD_READY");
});
test("insufficient reserves require explicit resolution by a tied leader", () => {
	const s = initial(c);
	s.phase = "ROUND_RESULT";
	s.round = 2;
	s.scores = [1, 1, 0];
	const act = (a: Action) => transition({ ...c, reserves: [] }, s, a, 0, []);
	act({ type: "advance" });
	expect(s.shortage).toBe(true);
	expect(() => act({ type: "start" })).toThrow();
	expect(() => act({ type: "resolve", team: 2 })).toThrow();
	act({ type: "resolve", team: 1 });
	expect(s.winner).toBe(1);
});

test("broadcast projection hides future answers, layouts and controller history", async () => {
	const dir = await mkdtemp(join(tmpdir(), "lingo-view-"));
	try {
		const store = await Store.open(c, dir, () => 100);
		const views: ReturnType<Store["publicView"]>[] = [];
		store.onUpdate = () => views.push(store.publicView());
		const send = (action: Action) =>
			store.execute({ id: randomUUID(), revision: store.revision, action });
		await send({ type: "advance" });
		await send({ type: "start" });
		await send({ type: "stop" });
		for (const view of views) {
			const json = JSON.stringify(view);
			for (const secret of c.rounds
				.flatMap((r) => [r.big, ...r.words])
				.concat(c.reserves))
				expect(json).not.toContain(secret);
			expect(view).not.toHaveProperty("anagram");
			expect(view).not.toHaveProperty("events");
		}
		await send({ type: "advance" });
		expect(store.publicView().answer).toBe("ZARO");
		await send({ type: "advance" });
		expect(store.publicView().anagram).toHaveLength(12);
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
});
