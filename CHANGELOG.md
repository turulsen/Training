# Changelog

## 2026-12-18
### Added
- Barsel: 15-week plan (Jan–Apr 2027) – GO sessions, VO2max intervals, Z2, small sessions, tests in week 1 and 15
- Barsel: intervals.icu sync – readiness from HRV/RHR/sleep, run km, HR zones, HRV and VO2max trends
- Barsel: per-exercise ticks, 7-day muscle balance, catch-up sets focused on the most-skipped exercise
- Barsel: bonus training logger with 240+ exercise library and search
- Barsel: soreness meter – trims or swaps sore groups, blocks catch-ups for them
- Move: her app – run-to-5K (30 sessions), 4 strength levels, office snacks, weekly rings, streak, badges
- Move: Danish, brown + neon pink/green theme, "Se hvordan" how-to links
- Icons for both apps
- Protocol, roadmap, issue templates, CI with smoke tests

### Fixed
- Barsel: intervals.icu API key lost after reload – key now stored separately and synced data slimmed so storage can't fill up
- Barsel: daily progress not saved when storage was full – logs are now kept and the synced cache is dropped instead
- Barsel: typing reps and then tapping another field redrew the page and lost the second entry – fields now save while typing, no redraw
