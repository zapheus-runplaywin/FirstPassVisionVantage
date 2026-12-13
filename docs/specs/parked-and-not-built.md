# Parked, not decided and decided against

**Rule prefix:** PARK

## Intent

Some ideas for Vantage and Vision were decided and not built yet, some wait for Matt's decision, and some were decided against. They are kept here so nobody builds one by accident, rebuilds something Matt turned down, or loses a design that was already agreed. Nothing here is built until Matt says so; when he does, the idea moves into the spec for its part with his decision. HQ's own list is its `docs/specs/parked-and-not-built.md`.

## Rules

### PARK-1 Decided, not built yet
- From issue #12 (the Pathway Passport idea), after the season view (VIS-7): selectors across clubs, an export for selectors, training load, and a season view for the athlete themselves.
- One shared copy of the sign-in code for both apps: Vision copied Vantage's, and the two merge after the pilot (#30). The club list is already shared (`packages/clubs`, AUTH-1).
- An admin app (`apps/hq`) and shared settings such as Net Points values and thresholds (`packages/config`), later phases of the build plan.
- The Net Points actions Vantage doesn't record yet (EVT-8).
- Decided: the build plan; Matt, 22 November 2026 (#49, issue #12); #30 (13 November 2026)
- Superseded: until 7 December 2026 the club list was also waiting to be shared; it was built as `packages/clubs` (#60, AUTH-1)
- Tests: not testable: not built
- Not built: everything in this rule.

### PARK-2 Waiting for Matt's decision
- Whether admins may record games without the Statistician role (open since the cross-product review, 15 November 2026).
- A "Delete my account" link inside Vantage and Vision (the same review).
- Sign in with Apple in a browser and on Android: Vision on the web is Google only, so a coach who joined HQ with Apple can't use it there. It needs Apple's web flow (a Services ID and a key renewed every six months) (#49; HQ's PARK-1).
- Hiding the pair code from Vantage's top bar now coaches no longer use it; it still serves helper and shadow statisticians (#40).
- Decided: open questions raised 15 November 2026 (cross-product review) and 22 November 2026 (#49)
- Tests: not testable: nothing decided yet

### PARK-3 Decided against
These were considered and turned down; bringing one back is a new decision for Matt.
- A cross-check mode for the helper statistician, where both record and differences are shown at breaks: too hard (EVT-3).
- A pair code for coaches to open a game in Vision (VIS-1; HQ's GAME-5).
- Pages or folders on the Stream Deck (DECK-1).
- Decided: Matt, 17 November 2026 (cross-check mode dropped; no pages or folders); 15 November 2026 (no pair code for coaches)
- Tests: `apps/vision/src/lib/__tests__/games.test.ts::never calls pair_game, so taps never count as failed pairing tries`, `apps/vantage/src/game/deck.test.ts::relabels row 3 with how the ball was lost: all eight causes, no second page`, `packages/engine/src/streams.test.ts::is the primary stream in seq order when nobody helps`
