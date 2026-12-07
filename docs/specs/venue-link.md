# The venue link

**Rule prefix:** VEN

## Intent

At a venue that streams with FirstPass Studio, a game's events can also travel over the venue's own network, so the stream's figures and the coach's phone keep up when the internet is slow. The club's HQ database stays the record: Vantage sends every event to HQ exactly as before and never waits for Studio, and whatever HQ has wins. A game's events are about athletes, many under 18, so they cross the venue's Wi-Fi only encrypted, only to a Studio a person there has allowed, and only as ids. Studio's side is in the FirstPassStudio repository (Studio #600).

## Rules

### VEN-1 HQ stays the record; the venue link only adds a faster path
Vantage hands each event to the Studio Mac as well as sending it to the club; the outbox to HQ is untouched and never waits for Studio. The Vision phone app reads the game's events from Studio as well as from the club: an event from Studio shows at once, and the club's own copy replaces it if it turns out different. Vision in a browser can't ask Studio, so it stays on the internet. Vantage gives Studio nothing for a game kept on the tablet, or once HQ says another tablet records the game.
- Decided: Matt, 22 November 2026: Studio is the relay, and the Vision phone app listens too (#50; Studio #600)
- Code: `apps/vantage/src/lib/venue.ts`, `apps/vision/src/live/venue.ts`, `docs/venue-link.md`
- Tests: `apps/vision/src/live/__tests__/venue.test.ts::show at once, and the club’s copy replaces one that turns out different`, `apps/vision/src/live/__tests__/venue.test.ts::reach the screen through the feed, and a hole is still filled from the club`, `apps/vision/src/live/__tests__/venue.test.ts::keep the coach in touch while the internet is down`, `apps/vision/src/lib/__tests__/venue.test.ts::is not there in a browser, even with a link saved`, `apps/vantage/src/lib/venue.test.ts::does nothing until this tablet is connected to a Studio, or for a game kept on the tablet`, `apps/vantage/src/lib/venue.test.ts::gives Studio nothing once HQ says this tablet no longer records the game`, `apps/vantage/src/lib/venue.test.ts::a helper sends its own stream from the start, whatever Studio has of the primary one`
- Guide: [The venue link](https://github.com/zapheus-runplaywin/FirstPassHQ/blob/main/docs/user-guide.md#the-venue-link)

### VEN-2 Only over https, only once a person allows it, and only two routes
The apps refuse any Studio address that isn't https, so nothing is sent in the clear. A device asks Studio to be allowed, and someone at the Mac presses Allow; the device then collects a key, which opens Studio's two venue routes and nothing else, so it can't change Studio's scoreboard or scenes. Events carry ids only: names and the game's setup still come from HQ, which checks who is asking.
- Decided: Matt, 22 November 2026 (#50), from Studio's security review
- Code: `packages/ui/src/venue.ts`
- Tests: `packages/ui/src/venue.test.ts::refuses plain http and anything that is not a name, so nothing is sent in the clear`, `packages/ui/src/venue.test.ts::never asks anything of an address that is not https, and gives up when nobody answers`, `packages/ui/src/venue.test.ts::asks as a FirstPass app, and collects the key once someone presses Allow`, `packages/ui/src/venue.test.ts::sends with the key in its header and learns how far Studio has the game`, `packages/ui/src/venue.test.ts::tells apart every way Studio says no`, `apps/vantage/src/lib/venue.test.ts::keeps the link once someone at the Mac presses Allow, and says why when it is not`, `apps/vision/src/lib/__tests__/venue.test.ts::says why when it is not allowed, and keeps nothing`

### VEN-3 Never a tight loop, and stop for good when removed
Vantage retries every 5 or 15 seconds when Studio isn't reached or isn't on this game, and stops for good when Studio removes the tablet. Vision waits up to 20 seconds for Studio's answer, pauses after an answer with nothing new, and gives up once Studio removes the phone; closing the game screen cancels the waiting request.
- Decided: 22 November 2026 (#50)
- Code: `apps/vantage/src/lib/venue.ts`, `apps/vision/src/live/venue.ts`
- Tests: `apps/vision/src/live/__tests__/venue.test.ts::pauses after an answer with nothing new, so a hole Studio can’t fill is never asked for in a loop`, `apps/vision/src/live/__tests__/venue.test.ts::keeps trying when Studio is not reached or is on another game, and gives up once this phone is removed there`, `apps/vision/src/live/__tests__/venue.test.ts::stops when the game screen closes, cancelling the request waiting at Studio`, `apps/vantage/src/lib/venue.test.ts::waits and tries again when it is not the game on Studio’s scoreboard, or Studio is not reached`, `apps/vantage/src/lib/venue.test.ts::stops for good when Studio has removed this tablet or HQ has the game from another one`, `apps/vantage/src/lib/venue.test.ts::runs one at a time: an event recorded while sending goes straight after`
