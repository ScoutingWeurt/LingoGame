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

The display uses a dedicated full-viewport shell (`100dvh`) rather than the
bounded application content shell. It is designed for 16:9 projectors, with
fluid typography and compact horizontal score cards at 1920×1080, 1366×768 and
1280×720. The fullscreen button toggles browser fullscreen when permission is
available; the layout remains usable without it. Connection loss retains the
latest safe scoreboard and shows a discreet Dutch status message. Reduced-motion
preferences disable transitions.

Normal Lingo renders five fixed rows and four- to seven-column tiles using
the server-provided feedback. The stage is constrained to the remaining
viewport height so headings, timers and grids do not create document scrolling.

## Operation and limits

Use the public route on a separate projector browser; no PIN is needed. It follows the backend rather than advancing independently. Local deadline checks hide expired anagram letters while awaiting the server. Ball-result presentation and tiebreaker views are phase-aware. Do not expose private operator screens on the projector. A venue rehearsal remains necessary to verify actual readability, all phase layouts and network recovery; see [rehearsal checklist](rehearsal-checklist.md).

## Historical layout regression evidence

The Docker Playwright run uses the locked Microsoft Playwright 1.66.0 image.
The viewport suite covers 1920×1080, 1280×720 and 1366×768, checks both axes
for overflow, verifies the beamer bounds and compact equal-height scoreboard,
and checks five rows of four-letter tiles. In the earlier full-viewport fix, the browser suite completed with
**20 passed, 0 failed**; frontend Vitest completed with **1 passed** and backend
Vitest with **15 passed**. Viewport screenshots are written to
`frontend/test-results/beamer-*.png` and `beamer-normal-1366.png`.
For that historical review, `beamer-before-1920.png` was captured from the previous
implementation and compared with the new full-viewport `beamer-1920.png`.


Current configurable-game coverage is recorded in the [release checklist](release-checklist.md). The four-round acceptance scenario exercises seven-letter normal words on the presenter; verify seven-letter projector layouts during the venue rehearsal rather than treating older four-letter viewport checks as proof of all layouts.
