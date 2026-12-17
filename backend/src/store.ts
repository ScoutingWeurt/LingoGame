import { createHash, randomUUID } from "node:crypto";
import { readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import {
	action,
	bigWords,
	initial,
	RuleError,
	shuffle,
	target,
	transition,
} from "./engine.js";
import type { State } from "./engine.js";
import type { Config } from "./settings.js";
import { game as gameConfig } from "./settings.js";
export const command = z.strictObject({
	id: z.uuid(),
	revision: z.number().int().nonnegative(),
	action,
});

const event = command.extend({
	at: z.number().int().nonnegative(),
	resetLayouts: z.array(z.string()).optional(),
	selectedConfig: z.unknown().optional(),
});
type Entry = z.infer<typeof event>;
const journal = z.union([
	z.strictObject({ version: z.literal(1), config: z.string(), layouts: z.array(z.string()), events: z.array(event), gameConfig: z.unknown().optional() }),
	z.strictObject({ version: z.literal(2), ruleset: z.literal("independent-big-pool-v1"), config: z.string(), layouts: z.array(z.string()), events: z.array(event), gameConfig: z.unknown().optional() }),
]);
export class Store {
	state: State;
	private past: { state: State; at: number }[] = [];
	private events: Entry[] = [];
	private layouts: string[] = [];
	private originalLayouts: string[] = [];
	private chain = Promise.resolve();
	onUpdate = () => {};
	private constructor(
		baseConfig: Config,
		private path: string,
		private clock: () => number,
		private readonly selectConfig?: () => Promise<Config>,
	) {
		this.config = baseConfig;
		this.state = initial(baseConfig);
	}
	config: Config;
	get revision() {
		return this.events.length;
	}
	private get fingerprint() {
		return createHash("sha256")
			.update(JSON.stringify(this.config))
			.digest("hex");
	}
	static async open(c: Config, dir: string, clock = Date.now, selectConfig?: () => Promise<Config>) {
		const store = new Store(c, join(dir, "game-state.json"), clock, selectConfig);
		let raw: string;
		try {
			raw = await readFile(store.path, "utf8");
		} catch (e) {
			if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
			store.layouts = bigWords(c).map((word) => shuffle(word));
			store.originalLayouts = store.layouts;
			await store.save([]);
			return store;
		}
		const data = journal.parse(JSON.parse(raw));
		if (data.gameConfig) store.config = gameConfig.parse(data.gameConfig);
		if (data.config !== store.fingerprint)
			throw Error("Game configuration changed");
		store.layouts = data.layouts;
		store.originalLayouts = data.layouts;
		store.validateLayouts(data.layouts);

		for (const entry of data.events) {
			if (
				store.events.some((e) => e.id === entry.id) ||
				entry.revision !== store.revision
			)
				throw Error("Invalid event history");
			const next = store.apply(entry);
			store.commit(entry, next);
		}
		await store.tick();
		return store;
	}
	private validateLayouts(layouts: string[]) {
		if (layouts.length !== bigWords(this.config).length) throw Error("Invalid Big Lingo layout count");
		layouts.forEach((v, i) => {
		const w = bigWords(this.config)[i];
			if (v === w || [...v].sort().join("") !== [...w].sort().join(""))
				throw Error("Invalid anagram");
		});
	}
	private apply(e: Entry) {
		if (e.selectedConfig) this.config = gameConfig.parse(e.selectedConfig);
		if (e.resetLayouts) {
			this.validateLayouts(e.resetLayouts);
			this.layouts = e.resetLayouts;
			this.originalLayouts = e.resetLayouts;
		}
		if (e.action.type === "reset") {
			return initial(this.config);
		}
		if (e.action.type === "undo") {
			const previous = this.past.at(-1);
			if (!previous) throw new RuleError("Nothing to undo");
			const s = structuredClone(previous.state);
			if (s.deadline !== null)
				s.deadline = e.at + Math.max(0, s.deadline - previous.at);
			return s;
		}
		const next = structuredClone(this.state);
		transition(this.config, next, e.action, e.at, this.layouts);
		return next;
	}
	private async save(events: Entry[]) {
		const tmp = `${this.path}.tmp`;
		await writeFile(
			tmp,
			JSON.stringify({
				version: 2,
				ruleset: "independent-big-pool-v1",
				config: this.fingerprint,
				gameConfig: this.config,
				layouts: this.layouts,
				events,
			}),
			{ mode: 0o600, flush: true },
		);
		await rename(tmp, this.path);
	}
	private commit(e: Entry, next: State) {
			if (e.resetLayouts) this.layouts = e.resetLayouts;
			if (e.action.type === "reset") this.past = [];
			else if (e.action.type === "undo") this.past.pop();
		else this.past.push({ state: this.state, at: e.at });
		this.events.push(e);
		this.state = next;
	}
	private async append(e: Entry) {
		const previousConfig = this.config;
		const previousLayouts = this.layouts;
		const previousOriginalLayouts = this.originalLayouts;
		try {
			const next = this.apply(e);
			await this.save([...this.events, e]);
			this.commit(e, next);
			this.onUpdate();
		} catch (error) {
			this.config = previousConfig;
			this.layouts = previousLayouts;
			this.originalLayouts = previousOriginalLayouts;
			throw error;
		}
	}
	private enqueue<T>(job: () => Promise<T>) {
		const p = this.chain.then(job);
		this.chain = p.then(
			() => {},
			() => {},
		);
		return p;
	}
	private async expire(now: number) {
		if (this.state.deadline !== null && this.state.deadline <= now)
			await this.append({
				id: randomUUID(),
				revision: this.revision,
				at: now,
				action: { type: "expire" },
			});
	}
	tick() {
		return this.enqueue(() => this.expire(this.clock()));
	}
	execute(input: unknown) {
		return this.enqueue(async () => {
			const cmd = command.parse(input),
				now = this.clock();
			await this.expire(now);
			const old = this.events.find((e) => e.id === cmd.id);
			if (old) {
				if (
					JSON.stringify(old.action) !== JSON.stringify(cmd.action) ||
					old.revision !== cmd.revision
				)
					throw new RuleError("Command ID reused");
				return this.privateView();
			}
			if (cmd.revision !== this.revision || cmd.action.type === "expire")
				throw new RuleError("Stale revision or reserved command");
			const selectedConfig = cmd.action.type === "advance" && this.state.phase === "LOBBY"
				? await this.selectConfig?.()
				: undefined;
			const effectiveConfig = selectedConfig ?? this.config;
			await this.append({
				...cmd,
				at: now,
				...(selectedConfig ? { selectedConfig } : {}),
				...(selectedConfig
					? { resetLayouts: bigWords(effectiveConfig).map((word) => shuffle(word)) }
					: {}),
			});
			return this.privateView();
		});
	}
	updateConfiguration<T>(operation: () => Promise<T>) {
		return this.enqueue(async () => {
			if (this.state.phase !== "LOBBY") throw new RuleError("De configuratie is vergrendeld zodra het spel is gestart");
			return operation();
		});
	}
	publicView() {
		const s = this.state;
		const now = this.clock();
		const big =
			s.phase === "BIG_WORD_ANSWERING" ||
			(s.phase === "BIG_WORD_PLAYING" &&
				(s.deadline === null || s.deadline > now));
		const drawHistory = s.history
			.filter((d) => d.round === s.round && d.slot === s.slot)
			.map(({ color, effect, team }) => ({ color, effect, team }));
		const teams = this.config.teams.map((_, i) => i);
		const eligible =
			s.phase === "WORD_STEAL"
				? teams.filter((t) => t !== s.active && !s.usedSteals.includes(t))
				: teams.filter((t) => !s.excluded.includes(t));
		const normal =
			s.phase.startsWith("WORD_") || s.phase.startsWith("TIEBREAK");
		return {
			revision: this.revision,
			phase: s.phase,
			round: s.round + 1,
			roundsTotal: this.config.rounds.length,
			wordNumber: s.slot + 1,
			teams: this.config.teams.map((t, i) => ({ ...t, score: s.scores[i] })),
			active: s.active,
			winner: s.winner,
			buzzerTeam: s.buzz,
			successfulTeam: s.successful,
			...(s.phase.endsWith("_RESULT") && s.phase !== "ROUND_RESULT"
				? {
						pointsAwarded:
							s.phase === "BIG_WORD_RESULT"
								? s.solved
									? this.config.bigPoints
									: 0
								: s.resultPoints,
					}
				: {}),
			...(s.phase.startsWith("BIG_WORD")
				? {
						bigSolved: s.solved,
						bigWinner: s.bigWinner,
						excludedTeams: s.excluded,
					}
				: {}),
		...(s.phase === "BIG_WORD_RESULT" && s.solved
			? { answer: bigWords(this.config)[s.bigIndex] }
				: {}),
			...(s.phase === "WORD_STEAL" || s.phase.startsWith("BIG_WORD")
				? { eligibleTeams: eligible }
				: {}),
			...(s.phase === "BALL_DRAW" ||
			(drawHistory.length &&
				(s.phase === "WORD_RESULT" || s.phase === "ROUND_RESULT" || s.phase.startsWith("BIG_WORD")))
				? {
						drawHistory,
						latestDraw: drawHistory.at(-1) ?? null,
						remainingDraws:
							s.phase === "BALL_DRAW" ? this.config.maxDraws - s.draws : 0,
					}
				: {}),
			timerStatus:
				s.deadline !== null
					? s.deadline > now
						? "running"
						: "expired"
					: s.remaining > 0
						? "paused"
						: "stopped",
			deadline: s.deadline,
			remainingMs:
				s.deadline === null
					? s.remaining
					: Math.max(0, s.deadline - this.clock()),
			...(normal ? { hint: s.hint, guesses: s.guesses } : {}),
			...(s.phase === "WORD_RESULT" || s.phase === "TIEBREAK_RESULT"
				? { answer: target(this.config, s) }
				: {}),
			...(big
				? {
						anagram: [...s.arrangement].map((letter, i) => ({
							letter,
								color:
									letter === bigWords(this.config)[s.bigIndex][i]
									? "RED"
									: "YELLOW",
						})),
					}
				: {}),
			bigIndex: s.bigIndex,
			bigTotal: bigWords(this.config).length,
			bigSolvedCount: Math.min(s.bigIndex + (s.solved ? 1 : 0), bigWords(this.config).length),
			bigRemaining: Math.max(0, bigWords(this.config).length - s.bigIndex - (s.solved ? 1 : 0)),
			...(s.phase.startsWith("TIEBREAK")
				? {
						tieRound: s.tieRound,
						participantNumber: s.tieSlot + 1,
						participants: s.tied,
						tieScores: s.tieScores,
						shortage: s.shortage,
					}
				: {}),
		};
	}
	privateView() {
		const privateBig = bigWords(this.config)[this.state.bigIndex];
		return {
			...this.publicView(),
			state: this.state,
			currentAnswer: this.state.phase.startsWith("BIG_WORD") ? privateBig : target(this.config, this.state),
			bigAnswer: privateBig,
			events: this.events,
		};
	}
}
