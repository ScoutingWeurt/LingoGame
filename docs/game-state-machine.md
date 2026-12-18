# Game phases
Advancement and starts are separate controller commands. No timer starts a new word.
```mermaid
stateDiagram-v2
 LOBBY --> WORD_READY
 WORD_READY --> WORD_PLAYING
 WORD_PLAYING --> WORD_RESULT: correct
 WORD_PLAYING --> WORD_STEAL: failed / stop / expiry
 WORD_STEAL --> WORD_RESULT: success / exhausted / advance
 WORD_RESULT --> BALL_DRAW: eligible winner and pool available
 WORD_RESULT --> BIG_WORD_READY: pool available / no draw
 BALL_DRAW --> BIG_WORD_READY: end draws
 BIG_WORD_READY --> BIG_WORD_PLAYING
 BIG_WORD_PLAYING --> BIG_WORD_ANSWERING: eligible buzz
 BIG_WORD_ANSWERING --> BIG_WORD_PLAYING: wrong
 BIG_WORD_ANSWERING --> BIG_WORD_RESULT: correct
 BIG_WORD_PLAYING --> BIG_WORD_RESULT: stop / expiry
 BIG_WORD_RESULT --> WORD_READY: next scheduled word
 BIG_WORD_RESULT --> ROUND_RESULT: third word
 WORD_RESULT --> WORD_READY: pool exhausted / next normal word
 WORD_RESULT --> ROUND_RESULT: pool exhausted / third word
 BIG_WORD_ANSWERING --> BIG_WORD_RESULT: all teams excluded
 ROUND_RESULT --> WORD_READY: next round
 ROUND_RESULT --> GAME_FINISHED: sole leader
 ROUND_RESULT --> TIEBREAK_READY: tied leaders
 TIEBREAK_READY --> TIEBREAK_PLAYING
 TIEBREAK_PLAYING --> TIEBREAK_RESULT: correct / failed / expiry / stop
 TIEBREAK_RESULT --> TIEBREAK_READY: next participant or repeat
 TIEBREAK_RESULT --> GAME_FINISHED: sole tiebreak leader
 TIEBREAK_READY --> GAME_FINISHED: controller resolves reserve shortage
```
Pause/resume change the timer, not the phase. Steal buzz selection stays in WORD_STEAL until a correct guess, exhaustion or explicit completion. A big-word buzz suspends its timer until assessment. A wrong answer excludes only that team from the current Big Lingo opportunity; all teams are eligible again at the next opportunity. No separate answer timer. Draws end on a green or red first ball, a second ball after gold, or explicit advance. An unsolved independent Big Lingo word is never replaced at a round boundary. Once every configured word is solved, remaining Big Lingo and grab-bag opportunities are skipped safely.

Every completed normal word, including the third word and unsuccessful words, may lead to its scheduled Big Lingo opportunity. A successful normal word can draw first; the next active pool word is prepared before any subsequent green draw. If the pool is exhausted, later draws and Big Lingo displays are skipped safely. A confirmed reset returns any phase to LOBBY, preserves saved settings and does not select a new game plan; it is an undo boundary. Advancing from LOBBY validates the saved configuration, selects the normal words without replacement and persists the new plan and permutations. Each configured round contains three scheduled turns; after the last of 3–10 rounds the engine resolves the winner or tiebreak. See [game engine](game-engine.md).
