import { z } from "zod";
export const environment = z.object({
	PORT: z.coerce.number().int().min(1).max(65535).default(3000),
	DATA_DIR: z.string().min(1).default("/data"),
	GAME_CONFIG: z.string().min(1).default("/config/game.json"),
});
export const game = z.object({
	schemaVersion: z.literal(1),
	rounds: z.array(z.unknown()),
});
