# Plan guide – how the plans work, and how to review and update them

Read this before changing either plan. For *how* to ship a change (branch, tests, changelog, release) see [PROTOCOL.md](PROTOCOL.md).

---

## 1. Context

| | Barsel (his, `/`) | Move (hers, `/her/`, Danish) |
|---|---|---|
| Period | 15 weeks from Mon 4 Jan 2027 (parental leave) | open-ended, started Jan 2027 (back at work) |
| Goals | recomp (keep/build muscle, lose fat), VO2max up from ~48, km competition | run 5 km without stopping, glutes/quads/thighs, stronger core, arms if time |
| Constraint | home with a 9-month-old: 30-min cot naps, stroller/carrier, often both kids | short bursts: office "toilet squats", short home sessions; history of dropping out when timing is off |
| Equipment | KB 10 + 24 kg, 2×5 kg DB, bands 15/35/45 kg, pull-up bar, ab wheel, rope | bodyweight, mini bands (level 3+), the 10/24 kg KBs |
| Never | barbell / EZ bar, Turkish get-ups | head-lifted core work (neck), guilt-trip copy, date-based "behind" |

Personal logs never go in this repo – they are backed up automatically to the private repo `turulsen/training-data` (`barsel.json`, `move.json`, daily `intervals.json`).

---

## 2. Key numbers (Barsel) – update these when they change

| | Value | Source / date |
|---|---|---|
| Max HR | 193 | run, Dec 2026 (sustained climb) |
| Resting HR | 45–49 | Garmin |
| Threshold HR (LTHR) | ~167 | 66-min run avg 162, Dec 2026 – recheck at week 1 test |
| Zones | Z1 <113 · Z2 113–132 · Z3 133–150 (avoid) · Z4 151–169 · Z5 >169 | calibrated; **confirmed 27 Dec 2026**: steady 137 bpm needed walk breaks and still drifted 9 % (pace 8:15 → 8:58 at the same HR) → 137 is above the aerobic threshold, Z2 stays ≤ 132 |
| Aerobic base | Weak relative to the engine: across 2026, 5:30–5:50/km averaged ~147 bpm (150–160 on runs > 25 min); true Z2 is currently a ~8:00–9:00/km jog with walk breaks. **Progress metric: pace at ~130 bpm on the Sunday run** (target: towards 7:00/km by April) | intervals.icu export |
| Interval recovery | walk/jog until HR ≤ 120 | rule – never timed recoveries |
| VO2max | Garmin 48 (≈80th percentile, men 30–39); HR/pace estimate ~50–54 | Dec 2026 |
| Running baseline | 403 km in 2026, ~8 km/week, 22 weeks with no run; easy pace ~5:30–5:50 at ~140 bpm, flat all year | intervals.icu export |
| 5 km | 24:36 (19 Dec 2026, Garmin; laps 4:35 · 4:51 · 5:06 · 5:14 · 4:51, max HR 178) – retest 9 Jan with even pacing | Tests tab |
| Cluster openers | decline KB push-up ~40 · pull-up ~10–12 · goblet 24 kg ~15–20 · push-ups ~60 | pre-barsel; replace with week-1 test results |

Tests (Tests tab): week 1 and week 15 – 5 km time trial, max push-ups, max pull-ups, goblet 24 kg max, waist, weight, Garmin VO2max, max HR seen. Same warm-up both times (10–15 min easy, 4 × 20 s strides, 2–3 min easy).

---

## 3. How the Barsel plan is built (`plan.js`)

**Phases** (`weekParams`): 1 Test + intro → 2–4 Build → 5 Deload → 6–9 Load → 10 Deload → 11–14 Peak → 15 Retest.

**Week template** (`WEEK_TEMPLATE`):

| Mon | Tue | Wed | Thu | Fri | Sat | Sun |
|---|---|---|---|---|---|---|
| GO Lower A + Z2 | GO Upper A (push) | threshold (stroller, from wk 4) | GO Lower B + Z2 | GO Upper B (pull) | intervals solo / 5 km test | Sunday Z2 → long run |

Lower days sit two days before interval days. Walks fill the rest (most of the daily active kcal).

**GO session** (30-min cot nap, `goSession`): warm-up 3 min → A: cluster superset (`max / 30 s / ½ / 15 s / ¼ / 90 s`) → B: straight-set superset → finisher *only if the nap allows*. Always 3 cluster rounds (2 in test/deload weeks) – progression comes from tempo (3 s → 4 s down, 1 → 2 s pause), load and reps, **not** more rounds, so it fits 30 min.

**Small sessions** (baby awake, `SMALL_ROTATION` + `ROT`): rotate daily and complement the day's GO – no push on the push day, no pull on the pull day, no extra legs on lower days or the day before the Sunday run. Reps use three **tiers**: build/deload/test → load (wk 6–9) → peak (wk 11–14). Evening core rotates too (Sunday off). Baby-loaded leg work must be taken to ~2 reps short of failure, or it's only movement practice.

**Running** (`Z2`, `LONG` tables): ramps from the real baseline, ≈22 km/week in week 1 to ≈38 km at peak, +5–10 %/week, deloads in weeks 5 and 10. Intervals: Saturday VO2max, solo – 4 × 4 → 5 × 4 (peak: same reps, more time above 169). Wednesday threshold with the stroller from week 4 – 155–165 bpm, 2 min easy jog between: 3 × 6 → 3 × 8 → 3 × 10 min (deloads 2 × 6 / 2 × 8), peak 4 × 8 → 3 × 12 → 2 × 15 min. Why threshold: the Dec 2026 5K (24:36, 4:35 → 5:14/km fade, HR 164–166 in km 2–4) showed threshold endurance, not VO2max, is the limiter – race fitness ≈ VDOT 39 vs Garmin VO2max 48. Garmin VO2max is only fed by solo runs saved as "Run" – stroller runs go under another activity type.

**Back-from-a-break rules** (weeks 1–2): clusters at max − 2; new eccentric-heavy moves (pistols, Nordics, 1½ split squats, negatives, archers) at half volume in week 1; one interval session a week until week 4.

**Safety valves:** minimum day (2 small sets + 20-min walk, or any run, or GO) and a streak that forgives one missed day per week; soreness meter (2 = trim that group, 3 = swap to easy sets); readiness from resting HR and sleep (the Fenix 6 has no overnight HRV); catch-ups add back only part of what was missed.

---

## 4. How Move is built (`her/plan.js`)

- **Running:** 30 sessions from 8 × (1 min run / 1½ min walk) to 5 km non-stop. Progress is by *completed sessions*, never dates. "For hårdt" repeats the session, "Alt for let?" skips one ahead.
- **Strength:** two home sessions (A booty + quads, B legs + thighs), 4 slots each, 3 options per slot with her favourites first; ♡ makes a favourite the default, 🔀 swaps. **Levels** 1–4 (bodyweight → bodyweight+ → light load → load) step up after every 6 home sessions – same movements, more load, which is what keeps glutes growing.
- **Office snacks** (1–2 min squat variations) and a "2-minutes" fallback that still keeps the streak.
- **Engagement:** weekly rings (3 runs / 2 home / 8 snacks, adjustable), streak with one rest day a week, points, badges, gentle notifications.

---

## 5. Reviewing the plan

**Weekly (5 min, Sunday evening)** – look at, don't change:
- Week tab: muscle balance – any group under 70 % two weeks running?
- Minimum days met, streak, soreness marks.
- Data tab: share of time in Z3 (target: under ~20 % of running time).

**Every deload week (weeks 5 and 10) – the real review.** Ask Claude to "review my training" – it reads `training-data` directly. Decide using these rules:

| Signal | Rule |
|---|---|
| Cluster round-1 reps up ≥ 2 on two sessions in a row | progress (harder variation, slower tempo, or more load) |
| Cluster reps falling for 2+ weeks, feel ≤ 2, resting HR up ≥ 5 | too much – cut small sessions to the minimum for a week before touching GO |
| Same group under 70 % for 2+ weeks | the slot doesn't fit real life – move or replace it, don't just add catch-ups |
| Z3 share > 20 % of run time | easy runs too fast – slow down, check the watch zones |
| Interval reps never reach > 169 | longer recoveries or flatter route before adding reps |
| Pain (not soreness) > 3 days in one spot | remove the movement, replace it, note it in the plan |
| GO sessions regularly > 30 min | cut the finisher first, then a B-block set |
| Weekly run km up > 15 % | hold volume the next week |

**Change one or two things at a time**, so you can see what worked. Every plan change gets a line in CHANGELOG.md with the reason.

**Week 15:** repeat the tests, compare in the Tests tab, ask Claude for a full before/after review against the intervals.icu data.

For Move: review every ~4 weeks. Repeated "For hårdt" on the same run → stay there, it's fine. Streak breaks two weeks running → lower her weekly goals rather than adding motivation. After the 5 km: next goal is a faster 5 km or 10 km – new run list in `her/plan.js`.

---

## 6. After barsel – updating for more time

When the leave ends, the constraint flips: fewer daytime windows, but longer sessions without the baby. Make it a **new block**, not an edit of this one:

1. **New version:** a new block replaces the plan → major version (`npm run release -- major`, e.g. 2.0.0). Keep the old block's tables in the history; don't delete logs.
2. **Sessions:** 3–4 strength sessions of 60–75 min (the pre-barsel standard) instead of daily 30-min GO + small sessions. Merge GO A+B pairs into full sessions: 2–3 exercises per muscle group, clusters at true max, full pump and high density – historically the plan was more likely too easy than too hard.
3. **Small sessions:** keep a reduced rotation as optional "movement snacks" (2–3 a day) – they were the easiest training to fit in, and they keep the minimum day possible on busy days.
4. **Running:** solo runs replace stroller runs → recheck zones and paces (stroller adds HR). Keep 1–2 VO2max sessions a week max, the rest easy; long run can move to a weekend.
5. **Start date and tests:** set the new start in Setup; begin with the same week-1 tests so the blocks compare.
6. **Equipment:** if 2×16 kg kettlebells, rings or a vest arrive, tick them in Setup – exercises swap automatically. With 2×16 kg the banded deadlift (the weakest hinge exercise) should be replaced by double KB RDLs.
7. **Notifications:** adjust times in Setup to the work day (e.g. morning plan earlier, midday off).
8. **Data stays:** backups, intervals.icu export and the review rules above carry over unchanged.

---

## 7. Open items

- [ ] Numb feet after ~5 km (since age 19, any shoe; gone instantly with shoes off, loose laces help → shoe pressure on the top of the foot). Shoe test runs in the app on run days; if every step fails → sports physio.

- [x] Z2 ceiling test (27 Dec 2026): stays at 132.
- [ ] Set intervals.icu and Garmin to the calibrated zones so every tool shows the same Z2.
- [ ] Replace the cluster openers in section 2 with the week-1 test results.
- [ ] 2×16 kg kettlebells / rings / vest – buy or decide not to.
- [ ] Confirm notifications arrive on both phones.
