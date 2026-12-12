# The game's event log and the shared engine

**Rule prefix:** EVT

## Intent

A game is a log of events, written once and never changed, kept on the statistician's tablet and in the club's HQ database. Every number any FirstPass product shows about a game (the score in Vantage, a coach's tiles in Vision, Studio's graphics, HQ's game goals) is a replay of that log by one shared engine, `@firstpass/engine`, with the event model in `@firstpass/schema`. So the products always agree, a mistake is fixed by adding a correction rather than rewriting history, and a game recorded before a change still loads after it.

The engine is pure TypeScript with no device, network or database code, so it is tested on its own and runs the same in the apps, in Studio and in tests.

## Rules

### EVT-1 A game is an append-only log, and corrections are events
Nothing is edited in place. Undo, Delete and Edit are `correction` events that point at the event they change, and every screen is a replay of the log with the corrections applied. Each event carries its own id (a UUIDv7 made on the device), its game, its stream, its number in that stream and the time the device recorded it.
- Decided: the build plan Matt approved (Phase 1), built 14 October 2026 (#4)
- Code: `packages/schema/src/index.ts::Nothing is edited in place`, `packages/engine/src/corrections.ts`, `packages/engine/src/fold.ts`
- Tests: `packages/engine/src/fold.test.ts::applies events in order`, `packages/engine/src/streams.test.ts::applies a helper's corrections: a delete and an edit`, `apps/vision/src/live/__tests__/summary.test.ts::honours corrections, so an undone goal comes off the score`, `apps/vision/src/stats/__tests__/possessions.test.ts::applies corrections first`

### EVT-2 Only an unbroken run of events counts
Within a stream, events are numbered from 1 with no gaps, so a reader can always tell when it has missed one. Readers use only the unbroken run from 1: a missing event is reported and filled in, and never silently changes a number. When two different events claim one number, the first copy is kept.
- Decided: the build plan (#4, 14 October 2026); Vision's live view, 13 November 2026 (#30)
- Code: `packages/engine/src/seq.ts`, `apps/vision/src/live/log.ts`
- Tests: `packages/engine/src/seq.test.ts::finds a missing start, middle and run`, `packages/engine/src/streams.test.ts::uses only the unbroken run of each stream, so a missing event never changes a stat`, `apps/vision/src/live/__tests__/log.test.ts::stops at a hole and reports it, then fills in when the missing event arrives`, `apps/vision/src/live/__tests__/log.test.ts::keeps the first copy of a seq if a different event claims the same number`

### EVT-3 The recorder's stream counts, a helper's substitutions and corrections count, a shadow never does
Each stream has one writer: the recording statistician (`primary`), a helper statistician (`helper:<id>`) or a shadow statistician (`shadow:<id>`). The game's record is the primary stream with every helper stream merged in by `mergeStreams`: each helper event goes before the first primary event recorded after it, and when the recorder and a helper change the same event, the later change wins. A helper may only record substitutions and corrections; anything else on a helper stream is ignored. A shadow stream is a private second record for practice or comparison and never counts (HQ's GAME-6 and GAME-7).
- Decided: Matt, 17 November 2026 (helper "Off or Helper only"; cross-check mode dropped), built 18 November 2026 (#45 here, HQ #223); shadow streams, the build plan (HQ #120)
- Code: `packages/engine/src/streams.ts`, `packages/schema/src/index.ts::HELPER_EVENT_TYPES`
- Tests: `packages/engine/src/streams.test.ts::leaves a shadow statistician out entirely`, `packages/engine/src/streams.test.ts::puts a helper's substitution before the first play recorded after it`, `packages/engine/src/streams.test.ts::when the recorder and the helper both change one event, the later change wins`, `packages/engine/src/streams.test.ts::ignores anything on a helper stream that is not a substitution or a correction`, `packages/engine/src/streams.test.ts::gives the same record whatever order the events arrived in, and with repeats`, `apps/vision/src/live/__tests__/log.test.ts::ignores a stat, a clock change or a quarter change claimed by a helper stream`
- Guide: [Helping with a game](https://github.com/zapheus-runplaywin/FirstPassHQ/blob/main/docs/user-guide.md#helping-with-a-game)

### EVT-4 The event model only grows, so old games always load
A change to the event model adds an optional field or a new kind of event; it never renames, removes or changes the meaning of what is stored. Games saved on a tablet or in HQ before a change still load and count after it, and a reader fills in anything missing rather than failing.
- Decided: kept since the first changes to the model, 13 November 2026 (#22: "No schema or event changes, so existing games on a device still load"; #36: the rebounder is optional, "so old games still load"; #31: the stored rebound values don't change)
- Code: `packages/schema/src/index.ts`
- Tests: `packages/engine/src/rebounder.test.ts::old games without a rebounder still count team rebounds`, `apps/vision/src/live/__tests__/summary.test.ts::fills in anything missing or odd so the screen still shows`, `apps/vision/src/live/__tests__/log.test.ts::drops rows it cannot use rather than crash the coach screen`

### EVT-5 One engine for every product
Score, possession, the clock, stats, Net Points, the game report and the season figures all come from `@firstpass/engine`: Vantage and Vision use it from source, Studio from npm (PKG-1). The engine agrees with the Vantage prototype it replaced on 300 seeded random games (in everything but whose centre pass is next, EVT-14), and Vision's report and season view use the same functions as Vantage's "Game so far", so the two never disagree.
- Decided: the build plan (#4, 14 October 2026); published for Studio, 13 November 2026 (#34); Vision's report on the same functions, 22 November 2026 (#49)
- Code: `packages/engine/src/index.ts`, `packages/engine/test/reference/prototype.js`
- Tests: `packages/engine/src/prototype.test.ts::engine matches the Vantage prototype`, `packages/engine/src/prototype.test.ts::agrees on zones and legal positions across the court`, `apps/vision/src/stats/__tests__/report.test.ts::shows the same Net Points as the engine, players first and then the teams`, `packages/engine/src/season.test.ts::agrees with Net Points by player`

### EVT-6 Stats stay with the player who made them
Each action is credited to the player the lineup named in that position at that moment (`lineupsAt`), so a substitution never moves earlier stats to the player who came on. A substitution is timed to the game clock at that moment, running or stopped; a change made in a break counts from the start of the next quarter. Time on court is counted by the game clock.
- Decided: 13 November 2026, hardening Vantage for the practice matches (#22)
- Code: `packages/engine/src/players.ts`
- Tests: `packages/engine/src/players.test.ts::keeps each shot with the player who took it, after a sub`, `packages/engine/src/players.test.ts::a sub while the clock is stopped mid-quarter counts from that clock time`, `packages/engine/src/players.test.ts::a change made in the break takes effect from the start of the next quarter`, `packages/engine/src/players.test.ts::a deleted sub is as if it never happened`, `apps/vision/src/stats/__tests__/possessions.test.ts::keeps shots with the player who took them after a sub`

### EVT-7 Rebounds are read from the shooting team's side
After a miss the statistician taps OREB (the shooting team gets its own miss back), DREB (the other team collects it) or Out (a throw in to the other team), the same way for either team's shots. The stored values (`ours`, `theirs`, `out`) never change meaning. When we get the ball, a second, optional tap names our rebounder: GS or GA after an OREB, GD or GK after a DREB. The other team's rebounds stay at team level.
- Decided: Matt, 13 November 2026 (#31, the OREB and DREB labels; #36, "OREB + GS|GA or DREB + GD|GK")
- Code: `packages/engine/src/rebound.ts`, `packages/schema/src/index.ts::from the shooting team's side`
- Tests: `packages/engine/src/rebound.test.ts::OREB on their miss keeps the ball with them`, `packages/engine/src/rebound.test.ts::DREB on their miss gives the ball to us`, `packages/engine/src/rebound.test.ts::a miss that goes out gives the other team a throw in`, `packages/engine/src/rebounder.test.ts::offers our shooters after our OREB and our keepers after our DREB`, `packages/engine/src/rebounder.test.ts::offers nothing when they got the ball, it went out, or the rebound is not set`, `apps/vision/src/stats/__tests__/possessions.test.ts::reads OREB and DREB from the shooting team's side, as the engine does`

### EVT-8 Net Points follow the published table, and a club can change the values
Net Points use the Champion Data Super Netball scoring table Matt shared, and a club can override any value. Where Vantage doesn't record enough to follow the table exactly, the engine says what it does instead (`netPoints.ts`): a gain with no cause yet scores as a deflection with gain until the cause is filled in, a turnover the other team wins is charged to our team rather than a player, a missed goal the other team gets is a missed goal turnover (−8, not −8 and −1), and a feed counts once at its best outcome.
- Decided: Matt, the design document's values, 14 October 2026 (#5); the published table, 13 November 2026 (#36)
- Superseded: until 13 November 2026 a missed goal the other team got scored −9 and rebounds were not scored (#5); #36 brought both into line with the table
- Code: `packages/engine/src/netPoints.ts`
- Tests: `packages/engine/src/netPoints.test.ts::applies corrections and club overrides`, `packages/engine/src/netPoints.test.ts::counts a feed once, at its best outcome, across our own rebound`, `packages/engine/src/rebounder.test.ts::scores a miss the other team gets as a missed goal turnover (-8), not -8 and -1`, `packages/engine/src/rebounder.test.ts::credits our defensive rebound (+6) to the player who took it`, `packages/engine/src/rebounder.test.ts::scores an offensive rebound +3 off a teammate's attempt and +1 off your own`, `packages/engine/src/rebounder.test.ts::scores a feed with no attempt +0.5`
- Not built: Block (no gain) +5, Pickup (opposite deflection) +4, second-phase and throw-in receives +1, free, penalty and throw-in passes +0.5, Turnover (penalty) −8 and the Super Shot goal +3 (Super Shot off by default), because Vantage doesn't record most of them yet (#36).

### EVT-9 The clock follows the official clock
The game starts when the bench official starts the live scoring clock, not at a whistle. The statistician sets the tablet's clock to the official time (a running clock keeps running from the new time, a stopped one stays stopped), and it never runs below zero: at 0:00 it stops and waits for the statistician to end the quarter, so the last events aren't cut off. A quarter ended by mistake can be taken back until the next quarter starts. The clock is rebuilt from the log, so it survives the app closing.
- Decided: Matt, 23 October 2026, the game starts with the live scoring clock (#15); setting the clock and going back to a quarter, 13 November 2026 (#23)
- Superseded: the quarter ended by itself at 0:00 until 13 November 2026 (#23)
- Code: `packages/engine/src/clock.ts`
- Tests: `packages/engine/src/clock.test.ts::a running clock keeps running from the new time`, `packages/engine/src/clock.test.ts::a stopped clock stays stopped at the new time`, `packages/engine/src/clock.test.ts::never runs below zero`, `packages/engine/src/clock.test.ts::offers the quarter end just made, and deleting it puts the clock back where it stopped`, `packages/engine/src/clock.test.ts::offers nothing once the next quarter has started, or before any quarter ended`
- Guide: [Recording a game in Vantage](https://github.com/zapheus-runplaywin/FirstPassHQ/blob/main/docs/user-guide.md#recording-a-game-in-vantage)

### EVT-10 Each break has a review, and full time an audit of the whole game
At each break the engine lists the quarter's flags, actions with no cause (amber), possession chains that don't add up and long gaps; at full time the post-game audit lists them for all four quarters, each with the time into the video counted from the first clock start. A long gap is never counted across a break. The home list shows where each saved game is up to.
- Decided: the break review, 14 October 2026 (#6); the post-game audit, 13 November 2026 (#24)
- Code: `packages/engine/src/review.ts`, `packages/engine/src/status.ts`
- Tests: `packages/engine/src/review.test.ts::lists long gaps in every quarter for the post-game audit, never across a break`, `packages/engine/src/review.test.ts::lists flags and amber actions from every quarter, whatever quarter is asked for`, `packages/engine/src/review.test.ts::follows a game from the first quarter to full time`, `packages/engine/src/review.test.ts::is back in play when the last quarter end is deleted`

### EVT-11 A game leaves the device whole
The game file (`firstpass-game`, version 1) holds the game's setup and every event, corrections included, and is a copy that later events don't change. The timing table has one row for each event that still stands, timed from the first clock start: a deleted event is left out and an edited one keeps its original time, so it lines up with video.
- Decided: the timing table, 22 October 2026, the first step of video review (#14, issue #13); the game file, 13 November 2026 (#28)
- Code: `packages/engine/src/gameFile.ts`, `packages/engine/src/timing.ts`
- Tests: `packages/engine/src/gameFile.test.ts::holds the whole log, corrections included, and reads back the same`, `packages/engine/src/gameFile.test.ts::is a copy: later events do not change a file already made`, `packages/engine/src/gameFile.test.ts::names both teams and when the game was created, safe for any file system`, `packages/engine/src/timing.test.ts::times every event from the first clock start`, `packages/engine/src/timing.test.ts::applies corrections: deleted events go, edited ones keep their original time`, `packages/engine/src/timing.test.ts::quotes commas and quotes in CSV, and flattens tabs and newlines in TSV`, `packages/engine/src/rebounder.test.ts::names the rebounder with their position`

### EVT-12 Video marker files name players for the coaching team only
A video marker file puts a named, coloured marker on every event that stands, at the moment the tablet recorded it, a lead (5 seconds by default) before the tap because the tap follows the play. It comes as a marker EDL for DaVinci Resolve, a Final Cut Pro 7 XML sequence for Premiere Pro and Resolve, or a plain list of times; 29.97 and 59.94 frames a second are counted at their real rate. Names can never be read as markup or as an EDL field. The files name players, many under 18: only people who can already see the game can make one, every file and screen says "For the coaching team. This file names players: keep it within the team and do not post it publicly.", and the engine can leave out anyone HQ says may not be named in public (for Studio's files).
- Decided: Matt, 22 November 2026: "build it, with and without Studio" (#49; issue #13)
- Code: `packages/engine/src/markers.ts`, `apps/vantage/src/components/MarkersSection.tsx`, `apps/vision/src/stats/markers.ts`, `docs/video-markers.md`
- Tests: `packages/engine/src/markers.test.ts::leaves out the names it may not use, and a substitution detail with them`, `packages/engine/src/markers.test.ts::never lets a team or player name be read as markup or as an EDL field`, `packages/engine/src/markers.test.ts::places each marker a lead before the press, and quarter markers on it`, `packages/engine/src/markers.test.ts::counts 29.97 frames by the real rate, not 30`, `packages/engine/src/markers.test.ts::hands over each file with a name, and says on the list that it names players`, `packages/engine/src/markers.test.ts::applies corrections: an edit changes the marker and a deleted event has none`
- Guide: [Video markers](https://github.com/zapheus-runplaywin/FirstPassHQ/blob/main/docs/user-guide.md#video-markers)

### EVT-13 A season adds games up by the player's name
A player's figures for one game are what they did while the lineup named them; a season adds a player's games together, matching the name between games whatever its case and spacing. A game with no lineup recorded adds nothing. Net Points per 10 minutes is shown only from 5 minutes on court, so players with different court time can be compared fairly.
- Decided: Matt, 22 November 2026: "Next build 8 and then 9" (#49; the first step of issue #12)
- Code: `packages/engine/src/season.ts`
- Tests: `packages/engine/src/season.test.ts::gives each player what they did while the lineup named them`, `packages/engine/src/season.test.ts::matches a name between games whatever its case and spacing, and shows the latest spelling`, `packages/engine/src/season.test.ts::gives nobody anything when no lineup was recorded`, `packages/engine/src/season.test.ts::gives Net Points per 10 minutes, but not for under 5 minutes on court`

### EVT-14 Centre passes alternate, whoever scores
The teams take centre passes in turn throughout the game, whoever scored the last goal, as the rules of netball say. The turn moves on when a centre pass is taken: when a team receives it (the team that received it took it, so the order follows what happened on court even when it was not the team expected), when it is won or lost before anyone receives it, or when the next goal is recorded with no receive. So Vantage's Next CP, its lit Receive button, the Stream Deck's Ball key and Vision's score line all name the team whose turn it is. The order carries on across a break: the next quarter is offered to the team whose turn is next, which is the same team when the quarter ended with its centre pass still waiting, and the statistician can still flip it. No stored event changes meaning (EVT-4), so a game recorded before this rule keeps every figure it had.
- Decided: Matt, 12 December 2026: "The pass going to the team that conceded is only in the Fast5/Rapid5 formats."
- Superseded: until 12 December 2026 the next centre pass went to the team that conceded the goal, as the prototype did (#4); that is the Fast5 rule, not netball's
- Code: `packages/engine/src/game.ts::function centrePassTaken`, `packages/engine/src/game.ts::export function nextPeriodDefaults`, `apps/vantage/src/game/entry.ts::state.nextCentrePass === team`, `apps/vantage/src/game/deck.ts::state.nextCentrePass`, `apps/vision/src/live/summary.ts::state.nextCentrePass`
- Tests: `packages/engine/src/centrePass.test.ts::gives the next centre pass to the other team, not to the team that conceded`, `packages/engine/src/centrePass.test.ts::takes turns through a whole run of goals, so each team has had half of them`, `packages/engine/src/centrePass.test.ts::says whose turn is next while the ball is in play`, `packages/engine/src/centrePass.test.ts::still alternates when only the goals are recorded`, `packages/engine/src/centrePass.test.ts::counts a centre pass that was won or lost before anyone received it`, `packages/engine/src/centrePass.test.ts::follows the team that really took it when that is not the team expected`, `packages/engine/src/centrePass.test.ts::carries on across a break: the other team starts the next quarter when play was on`, `packages/engine/src/centrePass.test.ts::keeps a centre pass that was not taken before the quarter ended for the same team`, `packages/engine/src/centrePass.test.ts::starts a quarter with the team the statistician confirmed, and alternates from there`, `packages/engine/src/centrePass.test.ts::puts the order back when a goal is deleted`, `packages/engine/src/centrePass.test.ts::leaves the centre pass figures of a game recorded before the change as they were`, `apps/vantage/src/game/deck.test.ts::lights the centre pass for the team whose turn it is, not the team that conceded`, `apps/vision/src/live/__tests__/summary.test.ts::names the team whose turn the centre pass is, whoever conceded`
- Not built: a Fast5 or Rapid5 game type, where the team that conceded takes the next centre pass. Vantage records seven-a-side netball only.
- Guide: [Recording a game in Vantage](https://github.com/zapheus-runplaywin/FirstPassHQ/blob/main/docs/user-guide.md#recording-a-game-in-vantage)
