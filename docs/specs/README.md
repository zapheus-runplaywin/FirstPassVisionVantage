# Specifications

These specifications are the source of truth for what FirstPass Vantage, FirstPass Vision, the shared packages and the public site do, and why (Matt, 3 December 2026: "These specs will become the source of truth"). They record the intent behind each part and every rule Matt has decided, with who decided it, when and where, and they point at the code that carries each rule out and the tests that hold it in place.

They exist so this repository can be worked on safely by someone who was not there when the decisions were made. Nothing a decision depends on should live only in a chat, a project note or someone's memory: if it matters, it is here.

<!-- known-gaps: 2 -->

## Rules that live in FirstPass HQ

Vantage and Vision read and write the club's own FirstPass HQ database. Rules that cross products are written once, in the FirstPassHQ repository, and not repeated here:

- **Who may record a game, who may see one, statisticians' checks, stand-downs, the helper statistician and shadow streams:** HQ's [`docs/specs/game-day.md`](https://github.com/zapheus-runplaywin/FirstPassHQ/blob/main/docs/specs/game-day.md) (GAME-1 to GAME-8). The database refuses what those rules refuse; these apps only show the refusal.
- **Signing in, finding the club, a club per Supabase project:** HQ's [`docs/specs/sign-in-and-clubs.md`](https://github.com/zapheus-runplaywin/FirstPassHQ/blob/main/docs/specs/sign-in-and-clubs.md), and the conventions every FirstPass app follows, [`docs/new-app-conventions.md`](https://github.com/zapheus-runplaywin/FirstPassHQ/blob/main/docs/new-app-conventions.md).
- **Children's data and what may be shown about a child:** HQ's [`docs/specs/child-safety.md`](https://github.com/zapheus-runplaywin/FirstPassHQ/blob/main/docs/specs/child-safety.md).
- **The user guide and the public pages' words:** HQ's [`docs/specs/docs-and-pdfs.md`](https://github.com/zapheus-runplaywin/FirstPassHQ/blob/main/docs/specs/docs-and-pdfs.md). Section 14 of HQ's user guide, "Game day", tells members how to use Vantage and Vision, and a change members see here updates it in an HQ pull request.
- **Priorities:** HQ's [`docs/specs/product.md`](https://github.com/zapheus-runplaywin/FirstPassHQ/blob/main/docs/specs/product.md), PRD-4: HQ first, then Vantage, then Vision.

Rule ids are unique within a repository. A rule in another repository is named with it, such as "HQ's GAME-5".

## How to use them

1. **Before changing a part, read its spec.** The index below lists them. A change to who may record or see a game reads HQ's game-day spec first: it is HQ's rule, and the database enforces it.
2. **If the change keeps every rule, build it** and add the new rule, code and tests to the spec in the same pull request.
3. **If the change would break or alter a rule, stop.** Changing a rule is a decision, not a refactor. It needs Matt's yes first. Then the pull request changes the rule, updates its `Decided` line with the new decision (who, when, where), keeps the old one as a `Superseded` line, and describes the change under a **Spec changes** heading in the pull request. A pull request that changes behaviour a spec describes, without a Spec changes section, is drifting and should not merge.
4. **If code and a spec disagree,** the spec wins: the code is either a bug or an undeclared change. Fix the code, or ask Matt whether the spec should change. Never quietly edit the spec to match the code.

## What a spec looks like

Each spec is one Markdown file with a `**Rule prefix:** XXX` line, an `## Intent` section (what the part is for, who it serves, the principles behind it) and a `## Rules` section of numbered rules. Each rule is a `### XXX-n Title` heading and a short statement, followed by these lines:

| Line | Required | What it holds |
|---|---|---|
| `- Decided:` | yes | Who decided it, when, and where (a pull request, a design document, a dated decision of Matt's). |
| `- Code:` | no | Where the rule is carried out: a file, or `file::text` it contains. |
| `- Tests:` | yes | The tests that hold the rule in place; a test file with `::text` names the test. `none` marks a known gap; `not testable:` with a reason marks a rule no test can hold, such as how a change is released. |
| `- Guide:` | no | The section of HQ's user guide that tells members. |
| `- Superseded:` | no | An earlier decision this rule replaced, and when. |
| `- Why:` | no | The reason, where it isn't obvious. |
| `- Not built:` | no | A part that was decided but isn't in the apps yet. |

Rule numbers are never reused. A rule that no longer applies is kept with a `Superseded` line saying what replaced it.

## How specs, code and tests fit together

`scripts/check-specs.py` keeps them joined, and CI runs it on every pull request. It fails when a file or test name a spec points at no longer exists, when a test file is cited by no spec (so a feature can't arrive without a rule), when a rule lacks its `Decided` or `Tests` line or repeats an id, when a spec is missing from the index below, or when the number of rules marked `Tests: none` differs from the count at the top of this file. Gaps are listed, never hidden: when a gap is closed, lower the count in the same pull request. `scripts/test-check-specs.py` tests the check itself.

The pull request still follows every other project rule: tests in CI, HQ's user guide updated for anything a member can see, and a note on how the change reaches people (a new build, Deploy web, or Publish packages; [engineering-and-releases.md](engineering-and-releases.md), ENG-5).

## Index

| Spec | Prefix | Covers |
|---|---|---|
| [engineering-and-releases.md](engineering-and-releases.md) | ENG | CI, the database's home, Expo and packages, secrets, how each change ships |
| [events-and-engine.md](events-and-engine.md) | EVT | The game's event log, streams, the shared engine, Net Points, the clock, exports |
| [vantage.md](vantage.md) | VAN | The statistician's tablet app: recording offline, sending to the club, the helper |
| [stream-deck-and-keyboard.md](stream-deck-and-keyboard.md) | DECK | Stream Deck keys and keyboard shortcuts for Vantage |
| [vision.md](vision.md) | VIS | The coach's live view, alert cards, reports, the season view, Vision on the web |
| [sign-in-and-clubs.md](sign-in-and-clubs.md) | AUTH | The club list, Google and Apple sign-in, signing out |
| [venue-link.md](venue-link.md) | VEN | A game's events over the venue's own network, through FirstPass Studio |
| [packages.md](packages.md) | PKG | `@firstpass/schema` and `@firstpass/engine` on npm, and where the PlayHQ client lives |
| [public-site.md](public-site.md) | SITE | FirstPass HQ's public pages for the app stores |
| [parked-and-not-built.md](parked-and-not-built.md) | PARK | Ideas decided against, waiting for Matt, or decided and not built yet |

## Where the decisions came from

The rules were gathered on 3 December 2026 from the merged pull requests (#1 to #55), the build plan, the design documents in `docs/`, the cross-product review of 15 November 2026 and Matt's decisions in the project threads. Each `Decided` line names its source. From now on, a decision is recorded here when it is made.
