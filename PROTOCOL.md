# How we work on this repo

Two apps, one repo: **Barsel** (`/`, his) and **Move** (`/her/`, hers, Danish). Static files, no build step. GitHub Pages serves `main`.

## 1. Ideas and features
1. Open an issue with the **Feature** template. Describe the need, not the solution.
2. Triage once a week: give it a place in `ROADMAP.md` – **Now** (max 3), **Next**, **Later** or **No** (with one line on why).
3. Only items in **Now** get built. Training-plan changes need a reason grounded in data or evidence, not just "looks cool".

## 2. Bugs
1. Open an issue with the **Bug** template. Severity decides speed:
   - **P1** – data lost, can't log, app won't load → fix the same day, before anything else
   - **P2** – wrong numbers, wrong plan, sync problems → fix within the week
   - **P3** – cosmetic → batch with the next feature
2. Reproduce first. If it can be tested, add a check to `tests/smoke.mjs` that fails before the fix and passes after.

## 3. Making a change
1. Branch from `main`: `feat/short-name` or `fix/short-name`.
2. Small commits, present tense: `Add soreness meter`, `Fix API key lost on reload`.
3. Open a PR (template has the checklist). CI must be green.
4. Squash-merge into `main`. Pages deploys in 1–2 minutes.
5. Add a line to `CHANGELOG.md` under today's date: **Added / Changed / Fixed**.

Small P3 fixes and doc edits can go straight to `main` if `npm test` passes locally.

## 4. Data rules – the one thing that must never break
- All logs live in the browser (`localStorage`): `barsel:v1`, `barsel:apikey`, `barsel:ghtoken`, `move:v1`, `move:ghtoken`. **Never rename these keys or remove fields.**
- Changing a stored shape → add a migration in `load()` and bump the key suffix only with a migration from the old key.
- No health data in this repo, ever. Backups go only to the **private** repo `turulsen/training-data` (one JSON file per app, written by `backup.js`). API keys and GitHub tokens stay on the phones and are never part of a backup.
- Restoring an older state: open the file's history in `training-data`, copy that version, and import it via Setup → Import.

## 5. CI
`.github/workflows/ci.yml` runs on every push and PR:
1. `node --check` on every JS file
2. `tests/smoke.mjs` – loads both apps in a phone-sized headless browser with a fixed date, clicks through the core flows, reloads, and fails on any JS error or lost data.

Run locally: `npm install && npm test` (use `CHROME_PATH=/path/to/chrome` to skip Playwright's browser download).

## 6. Versions and releases
One version for the whole repo, shown at the bottom of Setup / Indstillinger in both apps. [SemVer](https://semver.org):

| Bump | When | Example |
|---|---|---|
| **major** `2.0.0` | Stored data changes shape (needs a migration in `load()`), or a new training block replaces the plan | New 12-week block after barsel |
| **minor** `1.1.0` | New feature or visible plan change | Garmin sync in Move |
| **patch** `1.0.1` | Bug fix, text, styling | API key lost on reload |

**Day to day:** every change adds a line under `## [Unreleased]` in CHANGELOG.md (Added / Changed / Fixed). Merges to `main` deploy immediately – a release is a named, tested checkpoint, not a gate.

**Cutting a release** (after a batch of changes, or right after a P1 fix):
```
npm run release -- patch      # or minor / major
git push origin main --follow-tags
```
The script refuses to run with uncommitted changes or an empty [Unreleased] section. It bumps `version.js`, moves [Unreleased] into the new version with today's date, runs `npm test`, commits `Release vX.Y.Z` and tags it.

**Cache busting is automatic, not part of releases:** on every push to `main`, `.github/workflows/bust.yml` stamps the commit id into `version.js` (`APP_BUILD`) and into every script/stylesheet URL (`?v=<sha>`). Both apps check `version.js` when opened or brought back to the screen and reload onto a newer build by themselves.

No local git (phone, web, or a session that can't push tags)? Create the release on GitHub instead – Releases → Draft a new release → new tag `vX.Y.Z` on `main` – after bumping `version.js` and the CHANGELOG in a normal commit.

Pushing the tag, or publishing a release on GitHub, triggers `.github/workflows/release.yml`: it runs the tests again and publishes a GitHub Release with that version's changelog section as notes.

**Rolling back:** check out the previous tag's files onto a `fix/` branch (`git checkout vX.Y.Z -- .`), release it as a patch. Never move or delete published tags.

**Check what a phone runs:** open Setup / Indstillinger and read the version at the bottom. If it's old, close the app fully and reopen it.
