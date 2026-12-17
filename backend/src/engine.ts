import { z } from "zod";
import type { Config } from "./settings.js";

export class RuleError extends Error {}
function requireRule(value: unknown, message = "Command not allowed"): asserts value { if (!value) throw new RuleError(message); }
const team = z.number().int().min(0).max(2);
const simple = z.enum(["advance", "pause", "resume", "stop", "expire", "undo"]);
export const action = z.union([
 z.strictObject({ type: simple }),
 z.strictObject({ type: z.literal("reset"), confirm: z.literal(true) }),
 z.strictObject({ type: z.literal("start"), seconds: z.union([z.literal(30), z.literal(60)]).optional() }),
 z.strictObject({ type: z.literal("guess"), word: z.string().max(64) }),
 z.strictObject({ type: z.literal("buzz"), team }),
 z.strictObject({ type: z.literal("assess"), correct: z.boolean() }),
 z.strictObject({ type: z.literal("draw"), color: z.enum(["green", "red", "gold"]) }),
 z.strictObject({ type: z.literal("adjust"), team, points: z.number().int().min(-10000).max(10000), reason: z.string().trim().min(1).max(256) }),
 z.strictObject({ type: z.literal("resolve"), team }),
]);
export type Action = z.infer<typeof action>;

export function feedback(answer: string, guess: string) {
 const rest = [...answer];
 const result: string[] = [...guess].map((letter, i) => { if (letter !== rest[i]) return "NEUTRAL"; rest[i] = ""; return "RED"; });
 for (let i = 0; i < guess.length; i++) { if (result[i] === "RED") continue; const j = rest.indexOf(guess[i]); if (j >= 0) { result[i] = "YELLOW"; rest[j] = ""; } }
 return result;
}
export function green(answer: string, arrangement: string) {
 const letters = [...arrangement]; const i = letters.findIndex((v, index) => v !== answer[index]); if (i < 0) return arrangement;
 const j = letters.findIndex((v, index) => v === answer[i] && v !== answer[index]); if (j < 0) return arrangement;
 [letters[i], letters[j]] = [letters[j], letters[i]]; return letters.join("");
}
export function shuffle(word: string) { const a = [...word]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } const result = a.join(""); return result === word ? word.slice(1) + word[0] : result; }
export type Phase = "LOBBY" | "WORD_READY" | "WORD_PLAYING" | "WORD_STEAL" | "WORD_RESULT" | "BALL_DRAW" | "BIG_WORD_READY" | "BIG_WORD_PLAYING" | "BIG_WORD_ANSWERING" | "BIG_WORD_RESULT" | "ROUND_RESULT" | "TIEBREAK_READY" | "TIEBREAK_PLAYING" | "TIEBREAK_RESULT" | "GAME_FINISHED";
export type Guess = { word: string; colors: string[] };
export function bigWords(c: Config): string[] { return c.bigWords ?? c.rounds.map((round) => round.big); }
export function initial(c: Config) {
 return { phase: "LOBBY" as Phase, round: 0, slot: 0, active: 0, scores: [0, 0, 0], winner: null as number | null, transactions: [] as { team: number; points: number; reason: string }[], guesses: [] as Guess[], hint: "", usedSteals: [] as number[], buzz: null as number | null, successful: null as number | null, deadline: null as number | null, remaining: 0, bigIndex: 0, arrangement: "", excluded: [] as number[], solved: false, bigWinner: null as number | null, resultPoints: 0, tieRound: 0, tied: [] as number[], tieSlot: 0, reserve: 0, tieScores: [0, 0, 0], shortage: false, bag: { ...c.inventory } as Record<"red" | "green" | "gold", number>, draws: 0, history: [] as { round: number; slot: number; team: number; color: string; effect: string }[] };
}
export type State = ReturnType<typeof initial>;
export function target(c: Config, s: State) { return s.phase.startsWith("TIEBREAK") ? c.reserves[s.reserve + s.tieSlot] : c.rounds[s.round].words[s.slot]; }
function leaders(teams: number[], scores: number[]) { return teams.filter((index) => scores[index] === Math.max(...teams.map((i) => scores[i]))); }

export function transition(c: Config, s: State, a: Action, now: number, layouts: string[]) {
 const phase = s.phase, words = bigWords(c), activeBig = () => words[s.bigIndex];
 const playing = phase === "WORD_PLAYING" || phase === "BIG_WORD_PLAYING" || phase === "TIEBREAK_PLAYING";
 const halt = () => { s.deadline = null; s.remaining = 0; };
 const award = (index: number, points: number, reason: string) => { s.scores[index] += points; s.transactions.push({ team: index, points, reason }); };
 const scheduledTeam = (round: number, slot: number) => c.teamOrder === "fixed" ? slot % 3 : (round + slot) % 3;
 const ready = (tie = false) => { s.phase = tie ? "TIEBREAK_READY" : "WORD_READY"; s.active = tie ? s.tied[s.tieSlot] : scheduledTeam(s.round, s.slot); s.guesses = []; s.hint = target(c, s)?.replace(/(?<=.)./g, "_") ?? ""; s.buzz = null; s.usedSteals = []; s.successful = null; s.draws = 0; s.resultPoints = 0; };
 const nextNormal = () => { if (s.slot < 2) { s.slot++; ready(); } else s.phase = "ROUND_RESULT"; };
 const persistedLayout = (index: number) => {
  const word = words[index];
  requireRule(word !== undefined, "Big Lingo words are exhausted");
  const layout = layouts[index];
  requireRule(layout !== undefined && layout.length === word.length, "Missing persisted Big Lingo layout");
  return layout;
 };
 const advanceBigAfterResult = () => {
  if (s.solved) {
   s.bigIndex++;
   s.solved = false;
   s.arrangement = s.bigIndex < words.length ? persistedLayout(s.bigIndex) : "";
  }
  s.bigWinner = null;
  nextNormal();
 };
 const prepareBig = () => {
  if (s.bigIndex >= words.length) { nextNormal(); return; }
  if (!s.arrangement) s.arrangement = persistedLayout(s.bigIndex);
  s.phase = "BIG_WORD_READY"; s.excluded = []; s.buzz = null; s.bigWinner = null; s.resultPoints = 0; halt();
 };
 const round = () => { s.slot = 0; s.bag = { ...c.inventory }; s.excluded = []; ready(); if (!s.arrangement && s.bigIndex < words.length) s.arrangement = persistedLayout(s.bigIndex); };
 const decide = (teams: number[]) => { if (teams.length === 1) { s.winner = teams[0]; s.phase = "GAME_FINISHED"; return; } s.tieRound++; s.tied = teams; s.tieSlot = 0; s.tieScores = [0, 0, 0]; s.shortage = c.reserves.length - s.reserve < teams.length; ready(true); };
 const afterWordResult = () => { if (s.successful !== null && s.bigIndex < words.length) s.phase = "BALL_DRAW"; else prepareBig(); };
 switch (a.type) {
  case "advance":
   switch (phase) {
    case "LOBBY": round(); return;
    case "WORD_STEAL": s.buzz = null; s.phase = "WORD_RESULT"; return;
    case "WORD_RESULT": afterWordResult(); return;
    case "BALL_DRAW": prepareBig(); return;
    case "BIG_WORD_RESULT": advanceBigAfterResult(); return;
    case "ROUND_RESULT": if (s.round < c.rounds.length - 1) { s.round++; round(); } else decide(leaders([0, 1, 2], s.scores)); return;
    case "TIEBREAK_RESULT": if (s.tieSlot + 1 < s.tied.length) { s.tieSlot++; ready(true); } else { s.reserve += s.tied.length; decide(leaders(s.tied, s.tieScores)); } return;
    default: throw new RuleError("Cannot advance");
   }
  case "start":
   requireRule(["WORD_READY", "TIEBREAK_READY", "BIG_WORD_READY"].includes(phase) && !s.shortage); requireRule(a.seconds === undefined || phase === "BIG_WORD_READY");
   s.phase = phase === "WORD_READY" ? "WORD_PLAYING" : phase === "TIEBREAK_READY" ? "TIEBREAK_PLAYING" : "BIG_WORD_PLAYING"; s.deadline = now + 1000 * (phase === "BIG_WORD_READY" ? (a.seconds ?? c.bigSeconds) : c.normalSeconds); return;
  case "pause": requireRule(playing && s.deadline !== null && s.deadline > now); s.remaining = s.deadline - now; s.deadline = null; return;
  case "resume": requireRule(playing && s.deadline === null && s.remaining > 0); s.deadline = now + s.remaining; s.remaining = 0; return;
  case "expire": requireRule(playing && s.deadline !== null && s.deadline <= now); halt(); s.phase = phase === "BIG_WORD_PLAYING" ? "BIG_WORD_RESULT" : phase === "TIEBREAK_PLAYING" ? "TIEBREAK_RESULT" : "WORD_STEAL"; return;
  case "stop": requireRule(playing); halt(); s.phase = phase === "BIG_WORD_PLAYING" ? "BIG_WORD_RESULT" : phase === "TIEBREAK_PLAYING" ? "TIEBREAK_RESULT" : "WORD_STEAL"; return;
  case "buzz":
   requireRule(s.buzz === null);
   if (phase === "WORD_STEAL") requireRule(a.team !== s.active && !s.usedSteals.includes(a.team));
   else { requireRule(phase === "BIG_WORD_PLAYING" && s.deadline !== null && s.deadline > now && !s.excluded.includes(a.team)); s.remaining = s.deadline - now; s.deadline = null; s.phase = "BIG_WORD_ANSWERING"; }
   s.buzz = a.team; return;
  case "assess":
   requireRule(phase === "BIG_WORD_ANSWERING" && s.buzz !== null);
   if (a.correct) { award(s.buzz, c.bigPoints, "big"); s.solved = true; s.bigWinner = s.buzz; s.resultPoints = c.bigPoints; s.phase = "BIG_WORD_RESULT"; halt(); }
   else { s.excluded.push(s.buzz); s.buzz = null; if (s.excluded.length >= 3) { s.phase = "BIG_WORD_RESULT"; halt(); } else { s.phase = "BIG_WORD_PLAYING"; s.deadline = now + s.remaining; s.remaining = 0; } }
   return;
  case "guess": {
   const steal = phase === "WORD_STEAL", tie = phase === "TIEBREAK_PLAYING"; requireRule(steal ? s.buzz !== null : (phase === "WORD_PLAYING" || tie) && s.deadline !== null && s.deadline > now);
   const answer = target(c, s), word = a.word.trim().toUpperCase(); requireRule(/^[a-z]+$/i.test(a.word.trim()) && word.length === answer.length && word[0] === answer[0] && !s.guesses.some((guess) => guess.word === word), "Invalid guess");
   const colors = feedback(answer, word); s.guesses.push({ word, colors }); s.hint = [...s.hint].map((value, index) => colors[index] === "RED" ? word[index] : value).join(""); if (s.buzz !== null) s.usedSteals.push(s.buzz);
   if (word === answer) { const index = s.buzz ?? s.active; s.successful = index; s.resultPoints = steal ? c.stealPoints : c.points[s.guesses.length - 1]; if (tie) s.tieScores[index] = c.points[s.guesses.length - 1]; else award(index, s.resultPoints, steal ? "steal" : "normal"); halt(); s.phase = tie ? "TIEBREAK_RESULT" : "WORD_RESULT"; }
   else if (steal) { if (s.usedSteals.length >= 2) { s.phase = "WORD_RESULT"; halt(); } }
   else if (s.guesses.length >= c.attempts) { halt(); s.phase = tie ? "TIEBREAK_RESULT" : "WORD_STEAL"; }
   s.buzz = null; return;
  }
  case "draw": {
   requireRule(phase === "BALL_DRAW" && s.bag[a.color] > 0 && s.successful !== null && s.draws < c.maxDraws);
   const currentBig = activeBig();
   requireRule(currentBig !== undefined, "Big Lingo words are exhausted");
   s.history.push({ round: s.round, slot: s.slot, team: s.successful, color: a.color, effect: a.color === "green" ? (green(currentBig, s.arrangement) === s.arrangement ? "already_aligned" : "letters_corrected") : a.color === "red" ? "stop" : "none" }); s.draws++;
   if (a.color === "green") { s.bag.green--; s.arrangement = green(currentBig, s.arrangement); prepareBig(); }
   else if (a.color === "red" || s.draws >= c.maxDraws) prepareBig(); return;
  }
  case "adjust": requireRule(phase !== "GAME_FINISHED" && !phase.startsWith("TIEBREAK")); award(a.team, a.points, a.reason); return;
  case "resolve": requireRule(phase === "TIEBREAK_READY" && s.shortage && s.tied.includes(a.team)); s.winner = a.team; s.phase = "GAME_FINISHED"; return;
  default: throw new RuleError();
 }
}
