import { createHash, randomUUID } from "node:crypto";
import { readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import {
	action,
	initial,
	RuleError,
	shuffle,
	target,
	transition,
} from "./engine.js";
import type { State } from "./engine.js";
import type { Config } from "./settings.js";
export const command = z.strictObject({
	id: z.uuid(),
	revision: z.number().int().nonnegative(),
	action,
});
const event = command.extend({ at: z.number().int().nonnegative() });
type Entry = z.infer<typeof event>;
const journal = z.strictObject({
	version: z.literal(1),
	config: z.string(),
	layouts: z.array(z.string()).length(3),
	events: z.array(event),
});
export class Store {
	state: State;
	private past: { state: State; at: number }[] = [];
	private events: Entry[] = [];
	private layouts: string[] = [];
	private chain = Promise.resolve();
	onUpdate = () => {};
	private constructor(
		readonly config: Config,
		private path: string,
		private clock: () => number,
	) {
		this.state = initial(config);
	}
	get revision() {
		return this.events.length;
	}
	private get fingerprint() {
		return createHash("sha256")
			.update(JSON.stringify(this.config))
			.digest("hex");
	}
	static async open(c: Config, dir: string, clock = Date.now) {
		const store = new Store(c, join(dir, "game-state.json"), clock);
		let raw: string;
		try {
			raw = await readFile(store.path, "utf8");
		} catch (e) {
			if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
			store.layouts = c.rounds.map((r) => shuffle(r.big));
			await store.save([]);
			return store;
		}
		const data = journal.parse(JSON.parse(raw));
		if (data.config !== store.fingerprint)
			throw Error("Game configuration changed");
		store.layouts = data.layouts;
		data.layouts.forEach((v, i) => {
			const w = c.rounds[i].big;
			if (v === w || [...v].sort().join("") !== [...w].sort().join(""))
				throw Error("Invalid anagram");
		});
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
	private apply(e: Entry) {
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
		const tmp = this.path + ".tmp";
		await writeFile(
			tmp,
			JSON.stringify({
				version: 1,
				config: this.fingerprint,
				layouts: this.layouts,
				events,
			}),
			{ mode: 0o600, flush: true },
		);
		await rename(tmp, this.path);
	}
	private commit(e: Entry, next: State) {
		if (e.action.type === "undo") this.past.pop();
		else this.past.push({ state: this.state, at: e.at });
		this.events.push(e);
		this.state = next;
	}
	private async append(e: Entry) {
		const next = this.apply(e);
		await this.save([...this.events, e]);
		this.commit(e, next);
		this.onUpdate();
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
			await this.append({ ...cmd, at: now });
			return this.privateView();
		});
	}
	publicView() {
		const s = this.state;
		const big = s.phase.startsWith("BIG_WORD");
		const normal =
			s.phase.startsWith("WORD_") || s.phase.startsWith("TIEBREAK");
		return {
			revision: this.revision,
			phase: s.phase,
			round: s.round + 1,
			wordNumber: s.slot + 1,
			teams: this.config.teams.map((t, i) => ({ ...t, score: s.scores[i] })),
			active: s.active,
			winner: s.winner,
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
								letter === this.config.rounds[s.round].big[i]
									? "RED"
									: "YELLOW",
						})),
					}
				: {}),
			...(s.phase.startsWith("TIEBREAK")
				? { participants: s.tied, tieScores: s.tieScores, shortage: s.shortage }
				: {}),
		};
	}
	privateView() {
		return {
			...this.publicView(),
			state: this.state,
			currentAnswer: target(this.config, this.state),
			bigAnswer: this.config.rounds[this.state.round].big,
			events: this.events,
		};
	}
}
