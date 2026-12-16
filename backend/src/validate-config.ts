import { readFile } from "node:fs/promises";
import { bigWords } from "./engine.js";
import { game } from "./settings.js";

const filename = process.argv[2] ?? process.env.GAME_CONFIG ?? "/config/game.json";
const parsed = game.parse(JSON.parse(await readFile(filename, "utf8")));
const normalLengths = parsed.rounds.flatMap((round) => round.words.map((word) => word.length));
console.log(`Valid schema-v2 configuration: ${filename}`);
console.log(`Teams: ${parsed.teams.map((team) => team.name).join(", ")}`);
console.log(`Rounds: ${parsed.rounds.length} (${parsed.teamOrder ?? "rotating"} team order)`);
console.log(`Normal word lengths: ${normalLengths.join(", ")}`);
const configuredBigWords = bigWords(parsed);
console.log(`Big-word pool: ${configuredBigWords.length} words`);
console.log(`Big-word lengths: ${configuredBigWords.map((word) => word.length).join(", ")}`);
console.log(`Big-word uniqueness: ${new Set(configuredBigWords).size === configuredBigWords.length ? "ok" : "invalid"}`);
console.log(`Reserve words: ${parsed.reserves.length} (${parsed.reserves[0]?.length ?? 0} letters each)`);
