// Dependabot triage, 17 December 2026: packages with known advisories, held at fixed versions in pnpm-lock.yaml.
// The plugin ships @elgato/streamdeck; 3.0.6 brought zod 3, which can exhaust memory on oversized input
// (GHSA-mrhx-c7xc-m3w5). Expo CLI's cross-spawn 7.1.0 can run an injected command on Windows (GHSA-w3gc-668g-rf8f),
// and vitest's vite 8.3.4 has the dev server advisory GHSA-p4f5-76q4-ffq7. pnpm-workspace.yaml overrides the last two.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const lock = readFileSync(join(import.meta.dirname, "../../../pnpm-lock.yaml"), "utf8");
const versions = (name: string) =>
	[...new Set([...lock.matchAll(new RegExp(`^  '?${name.replace("/", "\\/")}@(\\d+\\.\\d+\\.\\d+)`, "gm"))].map((m) => m[1] ?? ""))];
const atLeast = (version: string, floor: string) => {
	const a = version.split(".").map(Number);
	const b = floor.split(".").map(Number);
	for (let i = 0; i < 3; i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
	return true;
};

describe("packages with known advisories", () => {
	it("ships @elgato/streamdeck 3.0.8 or later, with no zod 3", () => {
		const pkg = JSON.parse(readFileSync(join(import.meta.dirname, "../package.json"), "utf8"));
		expect(atLeast(pkg.dependencies["@elgato/streamdeck"].replace(/^[\^~]/, ""), "3.0.8")).toBe(true);
		for (const v of versions("@elgato/streamdeck")) expect(atLeast(v, "3.0.8"), `@elgato/streamdeck ${v}`).toBe(true);
		for (const v of versions("zod")) expect(atLeast(v, "4.6.6"), `zod ${v}`).toBe(true);
	});

	it("locks cross-spawn 7.1.1 or later and vite 8.3.7 or later", () => {
		expect(versions("cross-spawn").length).toBeGreaterThan(0);
		for (const v of versions("cross-spawn")) expect(atLeast(v, "7.1.1"), `cross-spawn ${v}`).toBe(true);
		expect(versions("vite").length).toBeGreaterThan(0);
		for (const v of versions("vite")) expect(atLeast(v, "8.3.7"), `vite ${v}`).toBe(true);
	});
});
