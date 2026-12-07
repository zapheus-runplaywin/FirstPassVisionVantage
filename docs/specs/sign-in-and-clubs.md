# Signing in and the club list

**Rule prefix:** AUTH

## Intent

Members sign in to Vantage and Vision with the same account they use in FirstPass HQ, against their own club's HQ database: each club is its own Supabase project, found by its club code (HQ's sign-in spec, `docs/specs/sign-in-and-clubs.md` in FirstPassHQ). The apps carry only the public parts of each club's address, and signing out of one app never signs a member out of another.

## Rules

### AUTH-1 Vantage and Vision share one club list, with the same clubs as HQ
Both apps read their clubs from one list, `packages/clubs/clubs.json` (the workspace package `@firstpass/clubs`: code, name, Supabase address and public anon key), and neither app keeps a list of its own, so a statistician and a coach always reach the same database for a club code. The list holds the same clubs as HQ. A club code is found whatever its case and spacing, an entry missing anything is skipped, codes are capitals and digits and used once, each club has its own Supabase address, and every key is that club's own public anon key, never a service key: the anon key is public by design, and each club's row level security is what protects its data. HQ and Studio keep their own lists until the club directory is built (HQ's PARK-2).
- Decided: the club list, 13 November 2026 (#8); West Coast Thunder listed in Vision, 13 November 2026 (#37), and in Vantage, 15 November 2026, cross-product review fix 2 (#38); one list for both apps, Matt, 5 December 2026 ("safely fix" flaw 3 of HQ's `docs/architecture/review-2026-12-05.md`, #60); HQ and Studio wait for the club directory, Matt, 5 December 2026
- Superseded: each app listed its clubs in `expo.extra.clubs` in its own `app.json`, with a test holding the two copies together, 13 November to 7 December 2026 (#8, replaced by #60)
- Code: `packages/clubs/clubs.json`, `packages/clubs/src/index.ts`, `apps/vantage/src/lib/clubs.ts::@firstpass/clubs`, `apps/vision/src/lib/clubs.ts::@firstpass/clubs`
- Tests: `packages/clubs/src/clubs.test.ts::finds a club whatever the case and spacing typed`, `packages/clubs/src/clubs.test.ts::skips entries missing anything an app needs`, `packages/clubs/src/clubs.test.ts::normalises the codes in a list`, `packages/clubs/src/clubs.test.ts::list at least one club, all complete, including West Coast Thunder`, `packages/clubs/src/clubs.test.ts::have codes of capitals and digits only, each used once`, `packages/clubs/src/clubs.test.ts::each have their own database: a Supabase address used by no other club`, `packages/clubs/src/clubs.test.ts::hold only public anon keys, never a service key`, `packages/clubs/src/clubs.test.ts::hold the key of the club’s own project, not another club’s`, `apps/vantage/src/lib/clubs.test.ts::are the one shared list`, `apps/vantage/src/lib/clubs.test.ts::are not listed in app.json any more`, `apps/vision/src/lib/__tests__/clubs.test.ts::are the one shared list`, `apps/vision/src/lib/__tests__/clubs.test.ts::are not listed in app.json any more`

### AUTH-2 Google everywhere, Apple on Apple's own devices
Google sign-in works on every device. Sign in with Apple uses Apple's own sheet, the same flow as HQ, and shows only on an iPhone, iPad or Mac where Apple offers it: the one-time value goes to Apple hashed and to the club unhashed, closing the sheet is a change of mind, not an error, and nobody is signed in without a token from Apple. Android and the web stay Google only, as in HQ, so a coach who joined HQ with Apple can't yet use Vision in a browser (PARK-1).
- Decided: Matt picked Sign in with Apple from the "what's next" list, 22 November 2026 (#49), the same flow as HQ #219
- Code: `apps/vantage/src/lib/apple.ts`, `apps/vision/src/lib/apple.ts`
- Tests: `apps/vantage/src/lib/apple.test.ts::is never offered on %s, and Apple is not asked`, `apps/vantage/src/lib/apple.test.ts::sends Apple the hashed one-time value and the club the token with the unhashed one`, `apps/vantage/src/lib/apple.test.ts::signs nobody in without a token from Apple`, `apps/vantage/src/lib/apple.test.ts::treats closing Apple's sheet as a change of mind, not an error`, `apps/vision/src/lib/__tests__/apple.test.ts::is never offered on %s, and Apple is not asked`, `apps/vision/src/lib/__tests__/apple.test.ts::sends Apple the hashed one-time value and the club the token with the unhashed one`, `apps/vision/src/lib/__tests__/apple.test.ts::passes on the club's refusal and saves no name`

### AUTH-3 Signing out ends this device's session only
Signing out of Vantage or Vision ends the session on this device only (`scope: 'local'`), never the member's sessions in HQ, the other app or on other devices.
- Decided: the conventions guideline, cross-product review 15 November 2026 (HQ `docs/new-app-conventions.md`); Vision, 17 November 2026 (#43); Vantage, 22 November 2026 (#49)
- Superseded: Vantage signed a member out everywhere until 22 November 2026 (#49)
- Code: `apps/vantage/src/lib/auth.ts::scope: 'local'`, `apps/vision/src/lib/webAuth.ts::SIGN_OUT_OPTIONS`
- Tests: `apps/vantage/src/lib/auth.test.ts::signs out on this device only, never out of HQ or Vision`, `apps/vision/src/lib/__tests__/webAuth.test.ts::signs out on this device only, never everywhere`
