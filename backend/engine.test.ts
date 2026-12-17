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
		layouts = (c.bigWords ?? c.rounds.map((r) => r.big)).map(shuffle);
	const run = (a: Action, now = 100) => transition(c, state, a, now, layouts);
	const advance = () => run({ type: "advance" }),
		start = () => run({ type: "start" });
	return { s: state, run, advance, start, layouts };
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
test("LUKA feedback stays positional across consecutive guesses", () => {

	expect(feedback("LUKA", "LEEG")).toEqual(["RED", "NEUTRAL", "NEUTRAL", "NEUTRAL"]);
	expect(feedback("LUKA", "LEGO")).toEqual(["RED", "NEUTRAL", "NEUTRAL", "NEUTRAL"]);
	expect(feedback("LUKA", "LIJK")).toEqual(["RED", "NEUTRAL", "NEUTRAL", "YELLOW"]);
	expect(feedback("LUKA", "LUST")).toEqual(["RED", "RED", "NEUTRAL", "NEUTRAL"]);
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
test("steal ownership, grab bag rules and Big Lingo exclusion are per opportunity", () => {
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
	expect(s.phase).toBe("BIG_WORD_READY");
	expect(s.bag).toEqual({ red: 6, green: 5, gold: 6 });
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
	expect(s.phase).toBe("BALL_DRAW");
	run({ type: "draw", color: "gold" });
	expect(s.phase).toBe("BALL_DRAW");
	run({ type: "draw", color: "green" });
	expect(s.phase).toBe("BIG_WORD_READY");
	expect(s.excluded).toEqual([]);
});
test("complete three rounds with nine Big Lingo opportunities and rotating teams", () => {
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
			run({ type: "draw", color: "red" });
			expect(s.phase).toBe("BIG_WORD_READY");
			start();
			expect(s.deadline).toBe(30100);
			run({ type: "stop" });
			advance();
			if (i < 2) expect(s.phase).toBe("WORD_READY");
		}
		expect(s.phase).toBe("ROUND_RESULT");
		advance();
	}
	expect(s.scores).toEqual([15, 15, 15]);
	expect(s.phase).toBe("TIEBREAK_READY");
	expect(s.tied).toEqual([0, 1, 2]);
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
		let now = 100;
		const store = await Store.open(c, dir, () => now);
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
		expect(store.publicView()).not.toHaveProperty("anagram");
		await send({ type: "start" });
		expect(store.publicView().anagram).toHaveLength((c.bigWords ?? c.rounds.map((r) => r.big))[0].length);
		await send({ type: "buzz", team: 1 });
		expect(store.publicView()).toMatchObject({
			buzzerTeam: 1,
			timerStatus: "paused",
		});
		expect(store.publicView().anagram).toHaveLength((c.bigWords ?? c.rounds.map((r) => r.big))[0].length);
		await send({ type: "assess", correct: false });
		expect(store.publicView().excludedTeams).toEqual([1]);
		now += 30000;
		expect(store.publicView()).not.toHaveProperty("anagram");
		await store.tick();
		expect(store.publicView().phase).toBe("BIG_WORD_RESULT");
		expect(store.publicView()).not.toHaveProperty("anagram");
		expect(store.publicView()).not.toHaveProperty("answer");
		await send({ type: "advance" });
		await send({ type: "start" });
		await send({ type: "stop" });
		await send({ type: "advance" });
		await send({ type: "advance" });
		await send({ type: "start" });
		await send({ type: "buzz", team: 2 });
		await send({ type: "assess", correct: true });
		expect(store.publicView()).toMatchObject({
			answer: (c.bigWords ?? c.rounds.map((r) => r.big))[0],
			bigWinner: 2,
			pointsAwarded: 10,
		});
		expect(store.publicView()).not.toHaveProperty("anagram");
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
});

test("confirmed reset is durable, idempotent and isolates undo history", async () => {
	const dir = await mkdtemp(join(tmpdir(), "lingo-reset-"));
	try {
		let selections = 0;
		let store = await Store.open(c, dir, () => 100, async () => { selections++; return c; });
		const send = (action: Action) =>
			store.execute({ id: randomUUID(), revision: store.revision, action });
		await send({ type: "advance" });
		await send({ type: "start" });
		await send({ type: "guess", word: "ZARO" });
		expect(store.publicView()).toMatchObject({
			successfulTeam: 0,
			pointsAwarded: 5,
		});
		await send({ type: "advance" });
		await send({ type: "draw", color: "green" });
		expect(store.publicView()).toMatchObject({
			phase: "BIG_WORD_READY",
			latestDraw: { color: "green", effect: "letters_corrected" },
			remainingDraws: 0,
		});
		await send({ type: "start" });
		const cmd = {
			id: randomUUID(),
			revision: store.revision,
			action: { type: "reset", confirm: true },
		};
		await expect(
			store.execute({ ...cmd, action: { type: "reset" } }),
		).rejects.toThrow();
		await store.execute(cmd);
		expect(selections).toBe(1);
		expect(store.state).toEqual(initial(c));
		store = await Store.open(c, dir, () => 100);
		await store.execute(cmd);
		expect(store.revision).toBe(cmd.revision + 1);
		await expect(send({ type: "undo" })).rejects.toThrow();
		await send({ type: "advance" });
		const layout = store.state.arrangement;
		store = await Store.open(c, dir, () => 100);
		expect(store.state.arrangement).toBe(layout);
		expect(store.publicView()).not.toHaveProperty("anagram");
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
});

test("independent Big Lingo pool persists unsolved words and advances only after success", () => {
	const { s, run, advance, start } = fixture();
	advance();
	start();
	run({ type: "guess", word: c.rounds[0].words[0] });
	advance();
	run({ type: "draw", color: "red" });
	const firstWord = s.arrangement;
	start();
	run({ type: "stop" });
	advance();
	expect(s.phase).toBe("WORD_READY");
	start();
	for (const word of ["VAAA", "VBBB", "VCCC", "VDDD", "VEEE"]) run({ type: "guess", word });
	run({ type: "advance" });
	run({ type: "advance" });
	expect(s.phase).toBe("BIG_WORD_READY");
	expect(s.bigIndex).toBe(0);
	expect(s.arrangement).toBe(firstWord);
	start();
	run({ type: "buzz", team: 0 });
	run({ type: "assess", correct: true });
	expect(s.scores[0]).toBe(15);
	advance();
	expect(s.phase).toBe("WORD_READY");
	start();
	run({ type: "guess", word: c.rounds[0].words[2] });
	advance();
	run({ type: "draw", color: "red" });
	start();
	expect(s.bigIndex).toBe(1);
	expect(s.arrangement).not.toBe(firstWord);
});

test("prepares the next Big Lingo layout before the following green draw", () => {
	const { s, run, advance, start, layouts } = fixture();
	advance();
	start();
	run({ type: "guess", word: c.rounds[0].words[0] });
	advance();
	run({ type: "draw", color: "red" });
	start();
	run({ type: "buzz", team: 0 });
	run({ type: "assess", correct: true });
	const secondLayout = layouts[1]!;
	advance();
	expect(s.bigIndex).toBe(1);
	expect(s.arrangement).toBe(secondLayout);
	start();
	run({ type: "guess", word: c.rounds[0].words[1] });
	advance();
	const before = s.arrangement;
	run({ type: "draw", color: "green" });
	expect(s.bigIndex).toBe(1);
	expect(s.arrangement).toBe(green((c.bigWords ?? c.rounds.map((r) => r.big))[1], before));
});

test("exhausted legacy Big Lingo pool never enters an invalid draw or Big phase", () => {
	const { bigWords: _ignored, ...legacy } = c as typeof c & { bigWords?: string[] };
	const layouts = legacy.rounds.map((round) => shuffle(round.big));
	const s = initial(legacy);
	s.phase = "BIG_WORD_RESULT";
	s.round = 0;
	s.slot = 0;
	s.bigIndex = legacy.rounds.length - 1;
	s.solved = true;
	transition(legacy, s, { type: "advance" }, 100, layouts);
	expect(s.bigIndex).toBe(legacy.rounds.length);
	expect(s.phase).toBe("WORD_READY");
	s.phase = "WORD_RESULT";
	s.successful = null;
	transition(legacy, s, { type: "advance" }, 100, layouts);
	expect(s.phase).toBe("WORD_READY");
});

test("five failed tiebreaker guesses end in TIEBREAK_RESULT without stealing", () => {
	const { s, run } = fixture();
	s.phase = "TIEBREAK_PLAYING";
	s.reserve = 0;
	s.tieSlot = 0;
	s.tied = [0, 1];
	s.deadline = 100000;
	const answer = c.reserves[0];
	for (let i = 0; i < 5; i++) {
		const suffix = String.fromCharCode(66 + i).repeat(answer.length - 1);
		run({ type: "guess", word: answer[0] + suffix });
	}
	expect(s.phase).toBe("TIEBREAK_RESULT");
});

test("gold first draw permits one second draw and no third draw", () => {
	const { s, run, advance, start } = fixture();
	advance();
	start();
	run({ type: "guess", word: c.rounds[0].words[0] });
	advance();
	run({ type: "draw", color: "gold" });
	expect(s.phase).toBe("BALL_DRAW");
	run({ type: "draw", color: "green" });
	expect(s.phase).toBe("BIG_WORD_READY");
	expect(s.draws).toBe(2);
	expect(s.bag).toEqual({ red: 6, green: 5, gold: 6 });
	expect(() => run({ type: "draw", color: "gold" })).toThrow();
});
