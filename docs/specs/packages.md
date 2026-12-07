# Shared packages

**Rule prefix:** PKG

## Intent

The event model and the stats engine are shared by every FirstPass product that shows a game. Vantage and Vision use them from source in this repository; FirstPass Studio, in its own repository, installs them from npm, so it folds HQ's game events exactly as Vision does. Publishing must never break Studio by surprise, so each version is deliberate, tested the way Studio will use it, and published by a workflow rather than by hand.

## Rules

### PKG-1 Schema and engine are on npm for Studio, all rights reserved
`@firstpass/schema` and `@firstpass/engine` are published to the public npm registry as CommonJS with type definitions, marked `UNLICENSED`, each with a LICENSE saying they are for FirstPass's own apps only. The apps here keep using the source. Before a release they are packed as the workflow packs them, installed into an empty project and run with plain Node through `require()` and `import`, and type-checked as a strict TypeScript user would. Studio folds the whole main stream with `deriveGame` and uses a break snapshot only as a first view, because a correction can change an event from before a snapshot.
- Decided: Matt chose "All rights reserved", 13 November 2026 (#34); PIVT Media Pty Ltd named, 22 November 2026 (#52)
- Code: `scripts/build-package.mjs`, `packages/engine/LICENSE`, `packages/schema/LICENSE`, `packages/engine/README.md`
- Tests: `scripts/test-packages.sh`, `scripts/package-tests/require.test.cjs::the packages load with require()`, `scripts/package-tests/import.test.mjs::the packages load with import, named exports included`

### PKG-2 A change is a new version, and the workflow publishes it
A pull request that changes a package bumps its version and adds a line to its CHANGELOG; the engine's `ENGINE_VERSION` equals its package version, so a snapshot says which engine made it. The engine depends on the exact schema version, so a schema bump also bumps the engine. A patch release leaves a game's folded state unchanged, so Studio on the version before still reads break snapshots made by the new one; a change to the state is a minor release at least. After the merge, Publish packages publishes every version npm doesn't have, schema first, with npm trusted publishing (no token stored anywhere) and without a provenance statement, which npm accepts only from a public repository. A new package's first version is published by hand once.
- Decided: 13 November 2026 (#34); no provenance, 18 November 2026 (#46); the patch rule, 22 November 2026 (#49, engine 0.2.1)
- Code: `.github/workflows/publish-packages.yml`, `packages/engine/src/version.ts`, `packages/engine/CHANGELOG.md`, `packages/schema/CHANGELOG.md`
- Tests: `packages/engine/src/version.test.ts::ENGINE_VERSION matches the package version`, `scripts/test-packages.sh`

### PKG-3 The PlayHQ client lives in Studio
The shared PlayHQ client, `@firstpass/playhq`, lives in the FirstPassStudio repository and is published to npm from there; an app here that needs it adds it from npm. The copy once kept here was removed.
- Decided: 13 November 2026 (#29, after Studio #560 and #561)
- Superseded: `packages/playhq` was built here and published to GitHub Packages on 13 November 2026 (#25), and removed the same day (#29)
- Tests: not testable: where a package's source lives
