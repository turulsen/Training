# Changelog

Format: [Keep a Changelog](https://keepachangelog.com), versions: [SemVer](https://semver.org).
Add new entries under **[Unreleased]**; `npm run release` moves them to the new version.

## [Unreleased]
### Changed
- Barsel: week 1 Sunday is a normal Sunday Z2 run (the Z2 ceiling test was done on 27 Dec – Z2 stays ≤ 132); Z2 run texts now say jog/walk is expected and name the progress metric (pace at ~130 bpm)
### Changed
- Barsel: Wednesday stroller sessions are threshold intervals from week 4 (155–165 bpm, 3 × 6 → 2 × 15 min) instead of VO2max intervals – the 5K test showed threshold endurance is the limiter, and a steady effort suits the stroller
### Added
- Barsel: shoe test for numb feet on run days – window lacing + heel lock → elastic laces → thinner socks → gaiter; one-tap result after each run, escalates after 2 numb runs, solved after 2 numb-free runs
### Changed
- Barsel: intervals.icu export also runs when a new activity appears (not only once a day) and includes 10-s heart-rate/distance traces and intervals for runs from the last 7 days
### Added
- PLAN-GUIDE.md: how both plans are built, key numbers, review rules, and how to update after barsel
### Changed
- Barsel (plan review, back from a quiet autumn): clusters at max − 2 in weeks 1–2; new eccentric movements at half volume in week 1; one interval session a week until week 4; Saturday capped at 5 × 4 (progress by time above 169, not reps); 3 cluster rounds throughout so GO fits a 30-min nap; finishers only if the nap allows; KB rows as 1½ reps
- Barsel: week 1 Sunday is an aerobic-threshold test (35 min at 135–138 bpm) to check the Z2 ceiling
- Move: “Alt for let?” skips one run ahead; calf raises in the warm-up for barefoot-shoe running
### Changed
- Barsel: evening core rotates (candlesticks, crunches, accordions, side/Copenhagen plank, reverse crunch + dead bug, hanging raises; Sunday off) with sets × reps
- Barsel: baby-loaded leg work made hard enough to count (1½ split squats with tempo, hip thrusts to ~2 short of failure); Lower B finisher gets sliding leg curls for hamstring knee flexion
### Changed
- Barsel: Sunday run is called "Sunday Z2 run" until it reaches 60 min (week 6); only then "Long Z2 run"
### Changed
- Barsel: small sessions rotate daily and complement the day's GO session (no push on the push day, no pull on the pull day, no extra legs on lower days or before the long run); reps progress by phase
- Both: notifications switched on (public VAPID key added)
### Added
- Both: notification settings – switch each message on/off and pick its time (30-min steps)
### Added
- keygen.html: generates the notification key pair in the browser (nothing sent or stored), for setup without a computer
### Added
- Both: push notifications – 07:00 plan, 12:30 nudge if nothing is logged, 18:30 nudge if the minimum day / streak is at risk; sent by a scheduled job in the private data repo (switch on in Setup / Indstillinger)
### Fixed
- Both: phones kept running old app files after an update – every push now gets a unique build stamp, and the apps reload onto a newer build by themselves
### Changed
- Barsel: “Legs with the baby” is now a superset with two counters (split squat → legs, hip thrust → hinge); old combined logs are migrated
### Fixed
- Barsel: muscle balance ignored every day before the plan start date, and capped small-session sets at the plan – both now count
### Added
- Barsel: “Minimum day” card (2 small-session sets + 20 min walk, or any run, or GO) and a streak with one forgiven day per week; synced Garmin walks and runs count automatically
### Changed
- Barsel: running volume now ramps from the real 2026 baseline (~8 km/week) – Z2 20→45 min and long run 35→90 min over the block, no intervals in test week, deloads in weeks 5 and 10
### Added
- Barsel: daily export of the last 12 months of intervals.icu data (activities, HR, load, HRV, sleep, VO2max, fitness/fatigue) to the private repo as intervals.json, for training reviews
- Both: install manifests (proper app icon and full-screen app on Android), and the browser is asked to keep stored data persistent
- Both: automatic backup to the private repo turulsen/training-data (barsel.json, move.json) ~30 s after changes and when leaving the app; a new or wiped phone restores itself once the token is pasted
- Barsel: auto-sync from intervals.icu on open and when returning to the app (if data is older than 30 min)

### Changed
- Move: lighter brown background (her feedback)

### Fixed
- Barsel: app left open overnight kept showing yesterday – it now jumps to the new day when you return to it

## [1.0.0] – 2026-12-18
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
- Versioning and releases: version shown in Setup/Indstillinger, tagged GitHub releases, cache-busted assets

### Fixed
- Barsel: intervals.icu API key lost after reload – key now stored separately and synced data slimmed so storage can't fill up
- Barsel: daily progress not saved when storage was full – logs are now kept and the synced cache is dropped instead
- Barsel: typing reps and then tapping another field redrew the page and lost the second entry – fields now save while typing, no redraw
