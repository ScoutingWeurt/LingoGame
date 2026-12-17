import { randomInt } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import type { Config } from "./settings.js";

const normalWord = z.string().regex(/^[A-Z]{4,7}$/);
const bigWord = z.string().regex(/^[A-Z]{12,20}$/).refine((value) => new Set(value).size > 1, "Big Lingo words need two different letters");
const reserveWord = z.string().regex(/^[A-Z]{4,7}$/);
const pools = z.record(z.string(), z.array(normalWord)).default({});
export const editableConfig = z.strictObject({
	schemaVersion: z.literal(1),
	teams: z.array(z.strictObject({ name: z.string().trim().min(1).max(40), color: z.string().regex(/^#[0-9a-f]{6}$/i) })).length(3),
	teamOrder: z.enum(["fixed", "rotating"]),
	rounds: z.array(z.strictObject({ length: z.number().int().min(4).max(7) })).min(3).max(10),
	normalWords: pools,
	bigWords: z.array(bigWord).min(1),
	reserves: z.array(reserveWord),
});
export type EditableConfig = z.infer<typeof editableConfig>;
export type ValidationIssue = { path: string; message: string; blocking: boolean };
export type ValidationSummary = { valid: boolean; issues: ValidationIssue[]; required: Record<string, number>; available: Record<string, number>; recommendedBig: number };

function normalized(value: string) { return value.trim().toUpperCase(); }
function unique(values: string[]) { return new Set(values).size === values.length; }
export function normalizeEditable(value: unknown): EditableConfig {
	const candidate = value as Partial<EditableConfig>;
	const normalWords = Object.fromEntries(Object.entries(candidate.normalWords ?? {}).map(([length, words]) => [length, (words ?? []).map(normalized)]));
	const teams = (candidate.teams ?? []).map((team) => ({ ...team, name: team.name.trim(), color: team.color.toUpperCase() }));
	const rounds = (candidate.rounds ?? []).map((round) => ({ length: Number(round.length) }));
	return editableConfig.parse({
		...candidate,
		teams,
		rounds,
		normalWords,
		bigWords: (candidate.bigWords ?? []).map(normalized),
		reserves: (candidate.reserves ?? []).map(normalized),
	});
}
export function fromBootstrap(config: Config): EditableConfig {
	const words: Record<string, string[]> = {};
	for (const round of config.rounds) {
		for (const word of round.words) {
			const pool = words[word.length] ?? [];
			pool.push(word);
			words[word.length] = pool;
		}
	}
	return editableConfig.parse({
		schemaVersion: 1,
		teams: config.teams,
		teamOrder: config.teamOrder ?? "rotating",
		rounds: config.rounds.map((round) => ({ length: round.words[0].length })),
		normalWords: words,
		bigWords: config.bigWords ?? config.rounds.map((round) => round.big),
		reserves: config.reserves,
	});
}
export function validateEditable(config: EditableConfig): ValidationSummary {
	const issues: ValidationIssue[] = [];
	const required: Record<string, number> = {};
	const available: Record<string, number> = {};
	for (const round of config.rounds) required[round.length] = (required[round.length] ?? 0) + 3;
	for (const [length, words] of Object.entries(config.normalWords)) {
		if (!/^[4567]$/.test(length)) { issues.push({ path: `normalWords.${length}`, message: "Ondersteunde woordlengtes zijn 4 t/m 7.", blocking: true }); continue; }
		available[length] = words.length;
		if (words.some((word) => word.length !== Number(length))) issues.push({ path: `normalWords.${length}`, message: "Een woord heeft niet de gekozen lengte.", blocking: true });
		if (!unique(words)) issues.push({ path: `normalWords.${length}`, message: "Dubbele woorden zijn niet toegestaan.", blocking: true });
	}
	for (const [length, count] of Object.entries(required)) {
		if ((available[length] ?? 0) < count) issues.push({ path: `normalWords.${length}`, message: `Voeg nog minimaal ${count - (available[length] ?? 0)} woorden van ${length} letters toe.`, blocking: true });
	}
	if (!unique(config.bigWords)) issues.push({ path: "bigWords", message: "Big Lingo-woorden moeten uniek zijn.", blocking: true });
	if (config.bigWords.length < config.rounds.length * 3) issues.push({ path: "bigWords", message: `Er zijn ${config.bigWords.length} van de ${config.rounds.length * 3} aanbevolen Groot Lingo-woorden.`, blocking: false });
	if (config.reserves.length && new Set(config.reserves.map((word) => word.length)).size > 1) issues.push({ path: "reserves", message: "Reservewoorden moeten dezelfde lengte hebben.", blocking: true });
	if (!unique(config.reserves)) issues.push({ path: "reserves", message: "Reservewoorden moeten uniek zijn.", blocking: true });
	if (config.reserves.length < 2) issues.push({ path: "reserves", message: "Er zijn minder dan twee reservewoorden beschikbaar; een tiebreaker kan onvoldoende woorden hebben.", blocking: false });
	const all = [...Object.values(config.normalWords).flat(), ...config.bigWords, ...config.reserves];
	if (!unique(all)) issues.push({ path: "words", message: "Een woord komt in meerdere pools voor.", blocking: true });
	return { valid: !issues.some((issue) => issue.blocking), issues, required, available, recommendedBig: config.rounds.length * 3 };
}

function shuffled<T>(values: T[]) {
	const result = [...values];
	for (let index = result.length - 1; index > 0; index--) {
		const swap = randomInt(index + 1);
		[result[index], result[swap]] = [result[swap], result[index]];
	}
	return result;
}
export function toEngineConfig(editable: EditableConfig, base: Config): Config {
	const validation = validateEditable(editable);
	if (!validation.valid) throw new Error(validation.issues.filter((issue) => issue.blocking).map((issue) => issue.message).join(" "));
	const remaining = new Map(Object.entries(editable.normalWords).map(([length, words]) => [Number(length), shuffled(words)]));
	const rounds = editable.rounds.map(({ length }, index) => {
		const pool = remaining.get(length) ?? [];
		if (pool.length < 3) throw new Error(`Onvoldoende woorden van ${length} letters`);
		remaining.set(length, pool.slice(3));
		return { words: pool.slice(0, 3), big: editable.bigWords[index % editable.bigWords.length] };
	});
	return {
		...base,
		schemaVersion: 2,
		teams: editable.teams,
		teamOrder: editable.teamOrder,
		rounds,
		bigWords: editable.bigWords,
		reserves: editable.reserves,
	};
}

type Saved = { revision: number; config: EditableConfig };
export class ConfigurationRepository {
	private saved!: Saved;
	private readonly path: string;
	private updateChain = Promise.resolve();
	constructor(private readonly directory: string, private readonly bootstrap: Config) { this.path = join(directory, "game-config.json"); }
	async load() {
		await mkdir(this.directory, { recursive: true });
		try { this.saved = JSON.parse(await readFile(this.path, "utf8")) as Saved; this.saved.config = normalizeEditable(this.saved.config); }
		catch (error) {
			if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
			this.saved = { revision: 0, config: fromBootstrap(this.bootstrap) };
			await this.persist();
		}
		return this.snapshot();
	}
	snapshot() { return { revision: this.saved.revision, config: this.saved.config, validation: validateEditable(this.saved.config) }; }
	async update(revision: number, input: unknown) {
		const operation = this.updateChain.then(async () => {
			if (revision !== this.saved.revision) throw new Error("Configuration revision is stale");
			const config = normalizeEditable(input);
			const previous = this.saved;
			this.saved = { revision: revision + 1, config };
			try {
				await this.persist();
			} catch (error) {
				this.saved = previous;
				throw error;
			}
			return this.snapshot();
		});
		this.updateChain = operation.then(() => undefined, () => undefined);
		return operation;
	}
	engineConfig() { return toEngineConfig(this.saved.config, this.bootstrap); }
	async selectEngineConfig() { await this.updateChain; return this.engineConfig(); }
	private async persist() {
		const temporary = `${this.path}.tmp`;
		await writeFile(temporary, JSON.stringify(this.saved), { mode: 0o600, flush: true });
		await rename(temporary, this.path);
	}
}
