# Notes for Claude

Read PROTOCOL.md first and follow it: roadmap → branch → `npm test` → CHANGELOG.

- `/` Barsel (his): `plan.js` holds all programming, `app.js` renders it, `exercises.js` is the bonus library.
- `/her/` Move (hers): Danish UI. Exercise options are `"Danish name|sets × reps|English YouTube search term"`.
- Programming rules for him: no barbell/EZ bar, no Turkish get-ups, cluster sets at true max, HR zones Z2 113–132, Z5 >169, max HR 193, intervals HR-gated to ≤120.
- For her: favourites first, head-down core (neck), progress by sessions completed, never by date; never guilt-trip copy.
- Never rename localStorage keys (`barsel:v1`, `barsel:apikey`, `move:v1`) or drop stored fields without a migration in `load()`.
- Every change gets a CHANGELOG line under [Unreleased]; releases via `npm run release -- patch|minor|major` (see PROTOCOL.md §6).
- Before pushing: `CHROME_PATH=/usr/bin/google-chrome npm test` must pass.
