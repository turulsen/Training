# Notes for Claude

Read PLAN-GUIDE.md (how the plans work, key numbers, review rules) and PROTOCOL.md first and follow it: roadmap → branch → `npm test` → CHANGELOG.

- `/` Barsel (his): `plan.js` holds all programming, `app.js` renders it, `exercises.js` is the bonus library.
- `/her/` Move (hers): Danish UI. Exercise options are `"Danish name|sets × reps|English YouTube search term"`.
- Programming rules for him: no barbell/EZ bar, no Turkish get-ups, cluster sets at true max, HR zones Z2 113–132, Z5 >169, max HR 193, intervals HR-gated to ≤120.
- For her: favourites first, head-down core (neck), progress by sessions completed, never by date; never guilt-trip copy.
- Logs are backed up to the private repo `turulsen/training-data` (`barsel.json`, `move.json`) – read them there to review training. Never copy them into this public repo.
- Never rename localStorage keys (`barsel:v1`, `barsel:apikey`, `barsel:ghtoken`, `move:v1`, `move:ghtoken`) or drop stored fields without a migration in `load()`.
- Every change gets a CHANGELOG line under [Unreleased]; releases via `npm run release -- patch|minor|major` (see PROTOCOL.md §6).
- Before pushing: `CHROME_PATH=/usr/bin/google-chrome npm test` must pass.
