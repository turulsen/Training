# Barsel training

Phone-first training site for a 15-week parental-leave block (Jan–Apr 2027): daily GO session (30 min, cot nap), small sessions while the baby is awake, stroller/carrier cardio, VO2max intervals, and tests in week 1 and 15.

- `plan.js` – all programming (phases, sessions, intervals, equipment swaps)
- `app.js` – UI, logging (localStorage only), intervals.icu sync
- `worker/proxy.js` – optional Cloudflare Worker if the browser blocks direct intervals.icu calls

## Docs
- [PLAN-GUIDE.md](PLAN-GUIDE.md) – how both plans are built, key numbers, how to review them, and how to update after barsel
- [PROTOCOL.md](PROTOCOL.md) – features, bugs, CI, versions and releases
- [ROADMAP.md](ROADMAP.md) · [CHANGELOG.md](CHANGELOG.md)

## Setup
1. GitHub: Settings → Pages → Deploy from branch `main`, folder `/`. Site: https://turulsen.github.io/training/
2. On the phone: open the site → Share → Add to Home Screen.
3. Setup tab: paste the intervals.icu API key (stays on the phone), athlete ID `0`, tap Test sync.

No health data is stored in this repo. Export a JSON backup from Setup now and then.
