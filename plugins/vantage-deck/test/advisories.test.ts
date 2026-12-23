// Dependabot triage, 17 December 2026: packages with known advisories, held at fixed versions in pnpm-lock.yaml.
// The plugin ships @elgato/streamdeck; 3.0.6 brought zod 3, which can exhaust memory on oversized input
// (GHSA-mrhx-c7xc-m3w5). Expo CLI's cross-spawn 7.1.0 can run an injected command on Windows (GHSA-w3gc-668g-rf8f),
// and vitest's vite 8.3.4 has the dev server advisory GHSA-p4f5-76q4-ffq7. pnpm-workspace.yaml overrides the last two.
// 22 December 2026: plist below 5.0.1 (GHSA-rwwr-mcmf-whxp) came in through xcode's simple-plist, which Expo's iOS
// config plugins use at build time; pnpm-workspace.yaml overrides it to 5.2.2, an ES module that simple-plist require()s.
// 23 December 2026: react-native-svg's css-select 5 brought domutils 3 (GHSA-42h4-gpjh-8xhf, GHSA-67qx-9g9r-35qr) and
// css-what 6; pnpm-workspace.yaml overrides css-select to 7, which brings fixed releases of both.
import { execFileSync } from "node:child_process";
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

	it("locks plist 5.0.1 or later", () => {
		expect(versions("plist").length).toBeGreaterThan(0);
		for (const v of versions("plist")) expect(atLeast(v, "5.0.1"), `plist ${v}`).toBe(true);
	});

	it("locks domutils 4.1.0 or later and css-what 8.1.0 or later", () => {
		expect(versions("domutils").length).toBeGreaterThan(0);
		for (const v of versions("domutils")) expect(atLeast(v, "4.1.0"), `domutils ${v}`).toBe(true);
		expect(versions("css-what").length).toBeGreaterThan(0);
		for (const v of versions("css-what")) expect(atLeast(v, "8.1.0"), `css-what ${v}`).toBe(true);
	});

	it("still gives react-native-svg the css-select default export it calls", () => {
		const script = [
			'const { createRequire } = require("node:module");',
			'const svg = createRequire(require.resolve("react-native-svg/package.json", { paths: [process.argv[1]] }));',
			"process.stdout.write(typeof svg(\"css-select\").default);",
		].join("\n");
		const out = execFileSync(process.execPath, ["-e", script, join(import.meta.dirname, "../../../apps/vantage")], {
			encoding: "utf8",
		});
		expect(out).toBe("function");
	});

	it("still lets Expo's iOS build tools read and write plists with plist 5", () => {
		// Runs in plain Node, as prebuild does: Expo's config plugins > xcode > simple-plist > plist.
		const script = [
			'const { createRequire } = require("node:module");',
			'const app = createRequire(require.resolve("@expo/config-plugins/package.json", { paths: [process.argv[1]] }));',
			'const sp = createRequire(app.resolve("xcode/package.json"))("simple-plist");',
			'const value = { UIRequiresFullScreen: false, CFBundleName: "Vantage" };',
			"process.stdout.write(JSON.stringify(sp.parse(sp.stringify(value))));",
		].join("\n");
		const out = execFileSync(process.execPath, ["-e", script, join(import.meta.dirname, "../../../apps/vantage")], {
			encoding: "utf8",
		});
		expect(JSON.parse(out)).toEqual({ UIRequiresFullScreen: false, CFBundleName: "Vantage" });
	});
});
