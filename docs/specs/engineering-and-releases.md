# Engineering and releases

**Rule prefix:** ENG

## Intent

These are the standing rules for every change to this repository. Vantage and Vision handle children's game records through each club's own HQ database, and the shared packages are installed by FirstPass Studio, so a change here can reach other products. The rules keep every change tested on its branch, keep the database's rules in one place (HQ), keep secrets out, and make sure Matt knows how each merged change reaches people. `AGENTS.md` carries the working detail (commands, Expo, Turborepo).

## Rules

### ENG-1 CI checks every pull request, and main after each merge
CI runs on every pull request, again on main after each merge, and by hand: the migration security check, `pnpm check` (typecheck and every package's tests), the npm packages tested as they would be published, the Stream Deck plugin validated and packed, Vantage bundled for Android, Vision bundled for the web, and the spec check (ENG-6). Every change includes tests that cover it, and a test is never skipped, deleted or weakened to get green; when a change alters a rule a test checks, the pull request updates that test and says which expectations changed and why. Run `pnpm check` before calling a change done.
- Decided: CI on every pull request, 12 October 2026 (#1); on main again, Matt, 22 November 2026 (#51); every change ships tests, Matt, 18 October 2026 (HQ's ENG-6)
- Superseded: from 20 to 22 November 2026 CI ran on pull requests only, to save Actions minutes (#48). The repository was private again from 2 December 2026 and is public for now since the account's private Actions minutes ran out (Matt, 14 December 2026); the minute-saving rules stay, and changing when CI runs is Matt's choice (HQ's REL-7).
- Code: `.github/workflows/ci.yml`, `package.json::"check"`
- Tests: none: nothing checks the CI workflow's triggers and steps (HQ has a test for its own workflow's triggers)

### ENG-2 The database belongs to HQ
Vantage and Vision use each club's HQ database through the functions HQ provides; its tables, functions, migrations and deploys live in the FirstPassHQ repository, and `supabase/migrations` and `supabase/functions` here stay empty. If a migration is ever added here, every new table turns on row level security and grants its own access (or is closed with `revoke all`), nothing is granted to signed-out visitors, and new functions are revoked from `public` and `anon` with `search_path` set on security definer ones. The check is a copy of HQ's, kept in step with it.
- Decided: the schema's home, 13 November 2026 (#8; HQ #120); grants, Matt, 21 and 22 October 2026 (#11; HQ's ENG-3)
- Code: `scripts/check-migration-security.py`, `supabase/README.md`
- Tests: `scripts/test-check-migration-security.py`

### ENG-3 Expo, packages and Dependabot
Code that touches Expo, EAS or React Native follows the documentation for the SDK in each app's `package.json` (SDK 58), not memory, and packages are added with `expo install` inside the app. The `ios/` and `android/` folders are generated and never edited. Dependabot proposes updates monthly, grouped: Expo's own packages move only in an SDK upgrade (`expo install --fix`), TypeScript majors wait until Expo supports them, and `vitest` moves with its coverage plugin.
- Decided: Dependabot, 24 October 2026 (#16); vitest and TypeScript 7, 13 November 2026 (#27); SDK 58, 22 November 2026 (#49)
- Code: `AGENTS.md::Expo has changed`, `.github/dependabot.yml`
- Tests: none: nothing checks the Dependabot settings (HQ has a test for its own)

### ENG-4 No secrets or real club data, and all rights reserved
No key, token, password, `.env` file, signing file or real member's data is committed. The shared club list holds only each club's own public anon key (AUTH-1). Screenshots and test games use made-up people only, such as the Hawks v Kestrels sample game. The code belongs to PIVT Media Pty Ltd, all rights reserved: the source may be read for reference only, and the packages are `UNLICENSED`.
- Decided: Matt, 22 November 2026 (#52, after a full secrets scan of every branch)
- Code: `LICENSE`, `package.json::UNLICENSED`
- Tests: `packages/clubs/src/clubs.test.ts::hold only public anon keys, never a service key`

### ENG-5 Every pull request says how it reaches people
Neither app has over-the-air updates, so a change to Vantage or Vision reaches a device only in a new build, started by hand from the EAS build workflow: Android production builds go to Google Play internal testing as a draft, iOS builds to TestFlight once `eas.json` holds the App Store Connect number. Vision on the web and the public site change only when Deploy web is pressed (SITE-3). The shared packages publish themselves after a merge (PKG-2). A pull request says which of these it needs, and which HQ pull request must merge and deploy first when it calls something new in HQ; when Matt merges, he is told straight away.
- Decided: Matt, 1 December 2026 (after every merge, say how it ships; HQ's REL-1); app ids `au.pivt.firstpass.vantage` and `au.pivt.firstpass.vision`, Matt, 12 October 2026 (#3); TestFlight, 22 November 2026 (#49)
- Code: `.github/workflows/eas-build.yml`, `apps/vantage/eas.json`, `docs/play-internal-testing.md`, `docs/testflight.md`
- Tests: not testable: what a pull request says, and what a person presses to release it

### ENG-6 The specs are the source of truth
The specifications in `docs/specs/` record what these apps do and why; a change that would alter a rule needs Matt's yes and a **Spec changes** section in its pull request, and when code and a spec disagree, the spec wins. `scripts/check-specs.py` fails a branch when a spec points at a file or test that no longer exists, when a test file is cited by no spec, or when the count of known gaps changes.
- Decided: Matt, 3 December 2026: "These specs will become the source of truth"
- Code: `scripts/check-specs.py`, `AGENTS.md::docs/specs/`
- Tests: `scripts/test-check-specs.py`

### ENG-7 Packages with known advisories are held at fixed versions
The Stream Deck plugin ships `@elgato/streamdeck` 3.0.8 or later, so no zod 3 goes out with it, and `pnpm-workspace.yaml` overrides cross-spawn (Expo CLI, Windows command injection), plist (Expo's iOS build tools, through xcode's simple-plist) vite (vitest's dev server) and css-select (react-native-svg's CSS part, which no app uses; it brings domutils and css-what) to fixed releases. Drop an override once the package that brings it moves on.
- Decided: Dependabot triage asked by Matt, 17 December 2026; plist, Matt, 22 December 2026 ("Force fixed versions, HQ + Vantage")
- Code: `pnpm-workspace.yaml`, `plugins/vantage-deck/package.json`
- Tests: `plugins/vantage-deck/test/advisories.test.ts`

### ENG-8 A CVE check runs on main after each merge
The Security audit workflow runs `pnpm audit --audit-level high` over the whole of `pnpm-lock.yaml` after every merge to main, every Monday morning and on pull requests that change packages, and fails on any high or critical advisory. It reads the lockfile only, so it installs nothing. A new advisory is fixed with an override (ENG-7), never by weakening the check.
- Decided: Matt, 18 October 2026 (a CVE check on merge to main, HQ's rule); added here 22 December 2026, when Vantage was found to have none ("Force fixed versions, HQ + Vantage")
- Code: `.github/workflows/security-audit.yml`
- Tests: `scripts/test-security-audit-workflow.py`
