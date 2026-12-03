This is the FirstPass monorepo (pnpm workspaces + Turborepo): two Expo apps in `apps/` and shared TypeScript packages in `packages/`. See README.md for the layout. Run `pnpm check` from the root before declaring any task done.

The apps are Expo/React Native. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

Building a new FirstPass app, or changing how sign-in, club lookup or access works across products? Follow the conventions guideline in the FirstPassHQ repo: [`docs/new-app-conventions.md`](https://github.com/zapheus-runplaywin/FirstPassHQ/blob/main/docs/new-app-conventions.md).

## Specifications: the source of truth

RULE (Matt, 3 December 2026): the specifications in `docs/specs/` are the source of truth for what Vantage, Vision, the shared packages and the public site do and why. They record every rule Matt has decided, who decided it and when, the code that carries it out and the tests that hold it. Nothing a decision depends on lives only in a chat or a project note.

- **Before changing a part, read its spec** (`docs/specs/README.md` lists them). Rules that cross products (who may record or see a game, sign-in, children's data) live once in FirstPassHQ's `docs/specs/`, and the database enforces them; read those first for anything about access.
- **A change that keeps every rule** adds its new rule, code and tests to the spec in the same pull request.
- **A change that would break or alter a rule is a decision, not a refactor.** Stop and get Matt's yes first. Then update the rule with the new `Decided` line, keep the old one as `Superseded`, and list it under a **Spec changes** heading in the pull request.
- **When the code and a spec disagree, the spec wins:** the code is a bug or an undeclared change. Fix the code or ask Matt; never quietly edit the spec to match the code.
- `scripts/check-specs.py` (run by CI) fails a branch when a spec points at a file or test that no longer exists, when a test file is cited by no spec, or when the count of known gaps changes.
- Every pull request says how it reaches people: a new build, Deploy web, or Publish packages (`docs/specs/engineering-and-releases.md`, ENG-5).

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands


```bash
pnpm exec expo install <package>  # run inside the app folder; ALWAYS use instead of pnpm add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": false` in the root `turbo.json` or `turbo.jsonc` to opt out; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->

## Database migrations (Supabase)

Since 30 October 2026 Supabase gives new tables in `public` no access at all, so a table nobody grants can't be reached from the apps (PostgREST answers 42501).

- Every new table in `public` turns on row level security and grants its own access in the migration that creates it: `authenticated` what the apps need (usually `select, insert, update, delete`; never `truncate`), `service_role` `all`, and never `anon`. A table the apps reach only through functions gets `revoke all ... from public, anon, authenticated` instead; a partial revoke doesn't count.
- Grant `usage` on the sequence of any `serial` column to the same roles, or use `generated always as identity`, which needs no sequence grant.
- Revoke every new function from `public` and `anon`, and give `security definer` functions `set search_path`.
- CI runs `scripts/check-migration-security.py` over every migration and fails on any of the above. It's copied from FirstPass HQ; keep the two in step.
