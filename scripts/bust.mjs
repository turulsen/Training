// Stamps a unique build id into both apps so phones always load the newest files.
// Run by .github/workflows/bust.yml on every push to main: node scripts/bust.mjs <build-id>
import { readFileSync, writeFileSync } from "node:fs";
const build = process.argv[2];
if (!build) { console.error("usage: node scripts/bust.mjs <build-id>"); process.exit(1); }
for (const f of ["index.html", "her/index.html"]) {
  writeFileSync(f, readFileSync(f, "utf8").replace(/\.(js|css)(\?v=[\w.-]+)?"/g, `.$1?v=${build}"`));
}
const v = readFileSync("version.js", "utf8");
const ver = v.match(/APP_VERSION = "([^"]+)"/)[1];
writeFileSync("version.js", `const APP_VERSION = "${ver}";\nconst APP_BUILD = "${build}";\n`);
console.log("build", build);
