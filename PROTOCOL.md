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
- All logs live in the browser (`localStorage`): `barsel:v1`, `barsel:apikey`, `move:v1`. **Never rename these keys or remove fields.**
- Changing a stored shape → add a migration in `load()` and bump the key suffix only with a migration from the old key.
- No health data in the repo, ever. API keys only on the phone.
- Before a risky release: export a backup from Setup / Indstillinger.

## 5. CI
`.github/workflows/ci.yml` runs on every push and PR:
1. `node --check` on every JS file
2. `tests/smoke.mjs` – loads both apps in a phone-sized headless browser with a fixed date, clicks through the core flows, reloads, and fails on any JS error or lost data.

Run locally: `npm install && npm test` (use `CHROME_PATH=/path/to/chrome` to skip Playwright's browser download).

## 6. Versions
Date-based: the CHANGELOG heading is the version (`2026-12-18`). No tags needed.
