import { z } from "zod";
export const environment = z.object({
	PORT: z.coerce.number().int().min(1).max(65535).default(3000),
	DATA_DIR: z.string().min(1).default("/data"),
	GAME_CONFIG: z.string().min(1).default("/config/game.json"),
	PRESENTER_PIN: z.string().regex(/^\d{4,12}$/).optional(),
	SESSION_SECRET: z.string().min(32).optional(),
	COOKIE_SECURE: z.enum(["true", "false"]).default("false").transform(v => v === "true"),
  AUTH_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).max(86_400_000).default(900_000),
  SESSION_TTL_MS: z.coerce.number().int().min(1000).max(86_400_000).default(28_800_000),
});

const word = z.string().regex(/^[A-Z]+$/);
const team = z.strictObject({
	name: z.string().trim().min(1),
	color: z.string().regex(/^#[0-9a-f]{6}$/i),
});
const round = z.strictObject({
	words: z.array(word).length(3),
	big: word
		.min(12)
		.max(20)
		.refine((w) => new Set(w).size > 1),
});
export const game = z
	.strictObject({
		schemaVersion: z.literal(2),
		teams: z.array(team).length(3),
		rounds: z.array(round).min(3).max(10),
		teamOrder: z.enum(["fixed", "rotating"]).default("rotating"),
		// Independent Big Lingo pool. Legacy files may omit this and use rounds[].big.
		bigWords: z.array(word.min(12).max(20)).min(1).optional(),
	reserves: z.array(word.min(4).max(7)),
		normalSeconds: z.literal(180),
		attempts: z.literal(5),
		bigSeconds: z.union([z.literal(30), z.literal(60)]),
		points: z.tuple([
			z.literal(5),
			z.literal(4),
			z.literal(3),
			z.literal(2),
			z.literal(1),
		]),
		stealPoints: z.literal(1),
		bigPoints: z.literal(10),
		maxDraws: z.literal(2),
		inventory: z.strictObject({
			green: z.literal(6),
			red: z.literal(6),
			gold: z.literal(6),
		}),
	})
	.refine(
		(c) => c.rounds.every((r) => r.words.every((w) => w.length >= 4 && w.length <= 7)),
		"Normal words must contain 4 to 7 letters",
	)
	.refine(
		(c) => new Set(c.teams.map((t) => t.name)).size === 3,
		"Duplicate team",
	)
	.refine(
		(c) => new Set(c.reserves.map((w) => w.length)).size <= 1,
		"Reserve words must have equal length",
	)
	.refine((c) => {
		const words = [...c.rounds.flatMap((r) => r.words), ...(c.bigWords ?? c.rounds.map((r) => r.big)), ...c.reserves];
		return words.length === new Set(words).size;
	}, "Repeated word")
	.refine((c) => {
		// With an independent pool, the legacy per-round `big` field is only a
		// compatibility fallback and may repeat when the editable pool is short.
		const values = c.bigWords ?? c.rounds.map((r) => r.big);
		return new Set(values).size === values.length;
	}, "Duplicate Big Lingo word")
	.refine((c) => (c.bigWords ?? c.rounds.map((r) => r.big)).length >= 1, "At least one Big Lingo word is required");
export type Config = z.infer<typeof game>;
