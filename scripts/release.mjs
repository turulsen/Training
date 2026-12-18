// Usage: npm run release -- patch|minor|major
// Bumps version.js, turns CHANGELOG "Unreleased" into the new version, cache-busts asset URLs, commits and tags.
import { readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
const sh = c => execSync(c, { stdio: "pipe" }).toString().trim();
const kind = process.argv[2];
if (!["patch", "minor", "major"].includes(kind)) { console.error("Usage: npm run release -- patch|minor|major"); process.exit(1); }
if (sh("git status --porcelain")) { console.error("Working tree not clean – commit first."); process.exit(1); }

const cur = readFileSync("version.js", "utf8").match(/"(\d+)\.(\d+)\.(\d+)"/).slice(1).map(Number);
const next = kind === "major" ? [cur[0] + 1, 0, 0] : kind === "minor" ? [cur[0], cur[1] + 1, 0] : [cur[0], cur[1], cur[2] + 1];
const v = next.join("."), date = new Date().toISOString().slice(0, 10);

let log = readFileSync("CHANGELOG.md", "utf8");
const m = log.match(/## \[Unreleased\]\n([\s\S]*?)(?=\n## \[|$)/);
if (!m || !m[1].trim()) { console.error("CHANGELOG has nothing under [Unreleased]."); process.exit(1); }
log = log.replace(/## \[Unreleased\]\n[\s\S]*?(?=\n## \[|$)/, `## [Unreleased]\n\n## [${v}] – ${date}\n${m[1].trimEnd()}\n`);
writeFileSync("CHANGELOG.md", log);
writeFileSync("version.js", `const APP_VERSION = "${v}";\n`);
for (const f of ["index.html", "her/index.html"]) {
  writeFileSync(f, readFileSync(f, "utf8").replace(/\.(js|css)(\?v=[\d.]+)?"/g, `.$1?v=${v}"`));
}
execSync("npm test", { stdio: "inherit" });
sh(`git add -A && git commit -m "Release v${v}" && git tag -a v${v} -m "v${v}"`);
console.log(`\nReleased v${v}. Push with:\n  git push origin main --follow-tags`);
