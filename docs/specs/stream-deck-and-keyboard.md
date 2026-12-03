# Stream Deck keys and keyboard shortcuts

**Rule prefix:** DECK

## Intent

A statistician at a Mac can record faster with keys than with taps: a 32-key Stream Deck XL beside the screen, or the keyboard laid out the same way. The court is still tapped or clicked for where it happened; the keys do who, what and the detail. Matt's constraint is that there are no pages or folders to find a key in: every key keeps its place for the whole game. Both are extras, off until someone turns them on, and the plugin is a dumb display that knows nothing about netball, so Vantage alone decides what a key means.

## Rules

### DECK-1 One layout, four rows, no pages
The deck is 8 keys by 4 rows: row 1 our seven positions named from the lineup, and "who?"; row 2 the eight actions; row 3 the optional detail for the action just pressed (how the ball was lost or won, or who got the rebound), dark otherwise; row 4 the other team, Skip detail, Mark moment, Undo, the score, the ball, the clock and End quarter. Only row 3 relabels itself. A press counts only while its key is showing, and End quarter takes two presses within three seconds. Substitutions, corrections, setting the clock and the break review stay on the screen.
- Decided: Matt, 17 November 2026 ("a winning idea"; no pages or folders; locked in), built 18 November 2026 (#45)
- Code: `apps/vantage/src/game/deck.ts`
- Tests: `apps/vantage/src/game/deck.test.ts::is always 32 keys, whatever is being entered`, `apps/vantage/src/game/deck.test.ts::keeps every action in its place on row 2, in the same order as the screen`, `apps/vantage/src/game/deck.test.ts::relabels row 3 with how the ball was lost: all eight causes, no second page`, `apps/vantage/src/game/deck.test.ts::ignores a press of a key that is no longer showing`, `apps/vantage/src/game/deck.test.ts::asks for a second press before ending the quarter`, `apps/vantage/src/game/deck.test.ts::every key on the deck that can be pressed means something`
- Guide: [Stream Deck keys](https://github.com/zapheus-runplaywin/FirstPassHQ/blob/main/docs/user-guide.md#stream-deck-keys)

### DECK-2 The plugin listens on this computer only, and knows nothing about netball
The Stream Deck plugin has one action placed on all 32 keys; each key works out which one it is from where it sits. It listens on `127.0.0.1` only, refuses web pages from other sites, draws the labels Vantage sends and reports presses back. It accepts exactly 32 well-formed keys and refuses anything else or anything far larger, keeps names from breaking a key's picture, gives the deck to the newest Vantage, and goes dark when Vantage closes.
- Decided: built 18 November 2026 with DECK-1 (#45), on Elgato's SDK as Studio's plugin is
- Code: `plugins/vantage-deck/src/hub.ts::export const HOST = "127.0.0.1"`, `plugins/vantage-deck/src/board.ts`, `apps/vantage/src/lib/deck.ts`
- Tests: `plugins/vantage-deck/test/hub.test.ts::listens on this computer only`, `plugins/vantage-deck/test/hub.test.ts::refuses web pages from anywhere else`, `plugins/vantage-deck/test/hub.test.ts::refuses a message far larger than 32 labels`, `plugins/vantage-deck/test/hub.test.ts::gives the deck to the newest Vantage and closes the older one`, `plugins/vantage-deck/test/board.test.ts::refuses the wrong number of keys, the wrong shapes, unknown looks and oversized text`, `plugins/vantage-deck/test/face.test.ts::keeps names from breaking the picture`, `plugins/vantage-deck/test/plugin.e2e.test.ts::draws, presses and goes dark again`, `apps/vantage/src/lib/deck.test.ts::connects to this computer only`, `apps/vantage/src/lib/deck.test.ts::reconnects after the Stream Deck app quits, and sends the keys again`

### DECK-3 Keyboard shortcuts are the deck on four keyboard rows
The keyboard's four rows, eight keys from the left, are the deck's four rows, and each key means what the deck key in its place means at that moment, so there is one layout to learn. Backspace also undoes. A held key counts once (the same key counts again after 0.6 seconds of quiet), so a held Undo can't take back event after event. The keys rest while a sheet with its own text boxes is open. On an iPad or a Mac, a hidden text box that never shows the on-screen keyboard hears the keys.
- Decided: Matt picked keyboard shortcuts from the "what's next" list, 22 November 2026 (#49); the cheaper alternative to the Stream Deck named on 17 November 2026
- Code: `apps/vantage/src/game/keyboard.ts`, `apps/vantage/src/components/KeyCatcher.tsx`
- Tests: `apps/vantage/src/game/keyboard.test.ts::maps each row of the keyboard, eight keys from the left, to the same row of the deck`, `apps/vantage/src/game/keyboard.test.ts::makes Backspace undo`, `apps/vantage/src/game/keyboard.test.ts::counts a held key once, however long it is held`, `apps/vantage/src/game/keyboard.test.ts::never holds back a different key`, `apps/vantage/src/game/keyboard.test.ts::ignores keys that are not shortcuts, and keys whose deck key does nothing now`
- Guide: [Keyboard shortcuts](https://github.com/zapheus-runplaywin/FirstPassHQ/blob/main/docs/user-guide.md#keyboard-shortcuts)

### DECK-4 Both are off until someone turns them on
"Use Stream Deck keys" and "Use keyboard shortcuts" on Vantage's Home are off by default, and each device remembers its own choice.
- Decided: Matt, 17 and 22 November 2026 (#45, #49)
- Code: `apps/vantage/src/lib/keyboard.ts::Off unless someone turned it on`, `apps/vantage/src/lib/deck.ts`
- Tests: `apps/vantage/src/lib/deck.test.ts::is off until someone turns it on`
