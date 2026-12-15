# Public beamer

The `/beamer` route is a public, read-only projector screen. It uses `GET
/api/game` for the initial snapshot and public Socket.IO `game:update` events
as revision-aware refresh triggers. It never requests the authenticated
controller snapshot and never sends gameplay commands.

The display keeps all three configured teams and scores visible, uses team
indexes for the active-team marker, and renders Dutch phase-specific content.
Big-word letters are rendered only when supplied by the public DTO during
`BIG_WORD_PLAYING` or `BIG_WORD_ANSWERING`; they are not generated or
reshuffled by the browser. The public backend remains authoritative for timer
deadlines and visibility boundaries.

The display is designed for 16:9 projectors, with fluid typography for 1920×1080
and 1280×720. The fullscreen button is optional; browser fullscreen permission
is respected. Connection loss retains the latest safe scoreboard and shows a
discreet Dutch status message. Reduced-motion preferences disable transitions.

## Operation and limits

Use the public route on a separate projector browser; no PIN is needed. It follows the backend rather than advancing independently. Local deadline checks hide expired anagram letters while awaiting the server. Ball-result presentation and tiebreaker views are phase-aware. Do not expose private operator screens on the projector. A venue rehearsal remains necessary to verify actual readability, all phase layouts and network recovery; see [rehearsal checklist](rehearsal-checklist.md).
