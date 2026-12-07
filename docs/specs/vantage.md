# FirstPass Vantage

**Rule prefix:** VAN

## Intent

Vantage is the statistician's app for recording a netball game as it happens: Android tablets first, then an iPad or a Mac. A game must never be lost to a flat battery, a crash or a venue with no signal, so every event is saved on the tablet first and sent to the club's HQ database when it can be. HQ decides who may record (HQ's GAME-2 and GAME-3); Vantage asks, tells a refusal from a dropped connection, and shows HQ's own words when HQ says no. Entry is built for speed: where on the court, who, what, with fixes one tap away.

## Rules

### VAN-1 Every event is saved on the tablet first
Vantage records a whole game with no signal. Each event is written to the tablet's own database as it happens, and only ever inserted (corrections are events too, EVT-1), so a game survives the app closing or the battery going flat and picks up where it left off, clock included. Without a club, or with no clubs listed, the app still records fully offline.
- Decided: the build plan Matt approved, built 14 October 2026 (#6)
- Code: `apps/vantage/src/lib/db.ts::Events are only ever`
- Tests: `apps/vantage/src/lib/sync.test.ts::keeps unconfirmed events and retries after a failure`, `apps/vantage/src/lib/helper.test.ts::does nothing for a local game or one not on the device`
- Guide: [Recording a game in Vantage](https://github.com/zapheus-runplaywin/FirstPassHQ/blob/main/docs/user-guide.md#recording-a-game-in-vantage)

### VAN-2 An outbox sends the game to the club in order
Once the statistician has signed in and chosen the team and fixture, an outbox creates the game in HQ once, takes the recorder lease, and sends unconfirmed events in order, 200 at a time, clearing them up to the number HQ confirms. It runs one send at a time per game, backs off from half a second to 8 seconds after a failure, tries again when the app comes back to the front, and stops when another device holds the recorder lease. The game screen shows Synced, the number queued, Offline, or that another device has taken over.
- Decided: the build plan (Phase 3), 13 November 2026 (#8; HQ #120 adds the functions it calls)
- Code: `apps/vantage/src/lib/sync.ts::const BATCH = 200`
- Tests: `apps/vantage/src/lib/sync.test.ts::creates the game once, then sends events in batches of 200`, `apps/vantage/src/lib/sync.test.ts::keeps unconfirmed events and retries after a failure`, `apps/vantage/src/lib/sync.test.ts::stops when another device holds the recorder lease`

### VAN-3 A refusal from HQ is shown in HQ's words, and is never mistaken for no signal
An error with one of HQ's refusal codes (class 42 or 28, `P0002`, `55000`) is a refusal: sending stops, and the game shows "Not sent:" with HQ's own reason; the next event or a return to the app asks once more, so sending carries on if the role is given back. An error with no database code, or a retryable one, means the club couldn't be reached, and is retried as offline. At setup, "not given you the Statistician role" shows only when HQ answers no; no answer shows "Couldn't reach your club" with Try again.
- Decided: Matt, 15 November 2026, cross-product review fixes 3 and 12 (#39); HQ's side is HQ #212 (GAME-3)
- Code: `apps/vantage/src/lib/errors.ts`, `apps/vantage/src/lib/auth.ts`
- Tests: `apps/vantage/src/lib/errors.test.ts::treats HQ refusing (%s) as a refusal, with HQ's words`, `apps/vantage/src/lib/errors.test.ts::treats %s as unreachable, so it is retried`, `apps/vantage/src/lib/auth.test.ts::says "no role" only when HQ answers false`, `apps/vantage/src/lib/auth.test.ts::says "unreachable" when the check gets no answer`, `apps/vantage/src/lib/sync.test.ts::stops retrying when HQ refuses, and shows HQ's reason`, `apps/vantage/src/lib/sync.test.ts::refuses a new game when the member has no Statistician role, without retrying`, `apps/vantage/src/lib/sync.test.ts::asks again on the next try after a refusal, and recovers once the role is back`, `apps/vantage/src/lib/sync.test.ts::keeps retrying, as offline, when the club cannot be reached`
- Guide: [Statisticians](https://github.com/zapheus-runplaywin/FirstPassHQ/blob/main/docs/user-guide.md#statisticians)

### VAN-4 Setup comes from HQ: the team, the fixture and the lineup
A statistician picks one of their club's squads or teams and one of its upcoming PlayHQ fixtures, and the lineup fills from that team's athletes in HQ. Someone HQ says isn't a statistician is told so, and their game stays on the tablet.
- Decided: 13 November 2026 (#8)
- Code: `apps/vantage/src/lib/auth.ts`, `apps/vantage/src/app/setup.tsx`
- Tests: `apps/vantage/src/lib/auth.test.ts::gives a statistician their teams`, `apps/vantage/src/lib/auth.test.ts::says "unreachable" when the role check worked but the teams did not load`, `apps/vantage/src/lib/auth.test.ts::keeps the missing-role message for a missing role only`

### VAN-5 A helper statistician works from their own tablet
The recorder turns the helper on for a game (Off or Helper, off by default) and the game shows its code and what the helper has changed; an orange strip names each new change for 12 seconds, and the recorder's tablet asks the club for the helper's events every 3 seconds while the helper is on. The helper joins with the code from "Help with a game", sees the recorded events (to edit or delete), substitutions and stats with the clock and score read-only, and writes only to their own stream, so two tablets never fight over one numbering; the helper never creates the game and still works offline. Undo on the recorder's tablet only undoes the recorder's own events. When HQ refuses (the helper is off, or the member isn't a statistician), the tablet says why and keeps nothing.
- Decided: Matt, 17 November 2026 ("Off or Helper only"; cross-check mode dropped); built 18 November 2026 (#45; HQ #223, GAME-6)
- Code: `apps/vantage/src/lib/helper.ts::PULL_MS = 3_000`, `apps/vantage/src/game/helperNotes.ts`, `apps/vantage/src/game/helperEvents.ts`
- Tests: `apps/vantage/src/lib/helper.test.ts::joins by code and brings the game so far onto the device`, `apps/vantage/src/lib/helper.test.ts::gives HQ's reason when the helper is off, or the member is not a statistician`, `apps/vantage/src/lib/helper.test.ts::never takes the club's copy of this tablet's own stream`, `apps/vantage/src/lib/helper.test.ts::the recorder reads the helper's events only, and only the new ones`, `apps/vantage/src/lib/sync.test.ts::a helper sends their own stream and never creates the game`, `apps/vantage/src/lib/sync.test.ts::the recorder sends only the primary stream, not the copies of a helper's changes`, `apps/vantage/src/lib/sync.test.ts::stops and says why when HQ says this tablet is no longer the game's helper`, `apps/vantage/src/game/helperNotes.test.ts::names the player who was in the position at the time, not after a later sub`, `apps/vantage/src/game/helperNotes.test.ts::never reports the recorder's own corrections`, `apps/vantage/src/game/helperNotes.test.ts::numbers each stream on its own`
- Guide: [Helping with a game](https://github.com/zapheus-runplaywin/FirstPassHQ/blob/main/docs/user-guide.md#helping-with-a-game)

### VAN-6 The Export sheet gets the game off the tablet
Export offers the whole game as a file to save or send (EVT-11), the timing table to paste into a spreadsheet, and video markers (EVT-12). A game file is the way to get a game off a tablet that never reached the club.
- Decided: the timing table, 22 October 2026 (#14); the game file, 13 November 2026 (#28); video markers, Matt, 22 November 2026 (#49)
- Code: `apps/vantage/src/components/Sheets.tsx`, `apps/vantage/src/components/MarkersSection.tsx`
- Tests: `packages/engine/src/gameFile.test.ts::holds the whole log, corrections included, and reads back the same`, `packages/engine/src/timing.test.ts::writes a header and one line per row`, `packages/engine/src/markers.test.ts::lines the game up from where the first clock start is in the video`
- Guide: [Video markers](https://github.com/zapheus-runplaywin/FirstPassHQ/blob/main/docs/user-guide.md#video-markers)

### VAN-7 Vantage runs on an iPad or a Mac too
An iOS build of Vantage installs on an iPad and on an Apple silicon Mac from TestFlight, and asks to stay in landscape on an iPad (`ios.requireFullScreen`). The Mac is how a Stream Deck is used beside it (DECK-1).
- Decided: Matt picked iPad and Mac builds from the "what's next" list, 22 November 2026 (#49)
- Code: `apps/vantage/app.json::requireFullScreen`, `docs/testflight.md`
- Tests: not testable: what an installed build does on an iPad or a Mac is checked on that device, on the first TestFlight build
