// 15-week barsel plan. All programming lives here; app.js only renders it.
// Zones (calibrated): Z1 <113, Z2 113–132, Z3 133–150 (avoid), Z4 151–169, Z5 >169. Max 193, LTHR ~167.

const PLAN = {
  weeks: 15,
  zones: { z2: [113, 132], z4: [151, 169], z5: 170, recovery: 120, max: 193 },
};

// ---- Week parameters -------------------------------------------------------
function weekParams(w) {
  // Running volume ramps from the real 2026 baseline (~8 km/week, median 5.7) instead of jumping straight to full volume:
  // roughly +10–15 % per week, deloads in weeks 5 and 10. Interval sessions start in week 2.
  const base = { rounds: 3, mainRounds: 3, tempo: "3 s down", finisher: true, test: false, deload: false };
  const Z2 = { 1: 20, 2: 25, 3: 25, 4: 30, 5: 25, 6: 30, 7: 35, 8: 35, 9: 40, 10: 30, 11: 40, 12: 45, 13: 45, 14: 45, 15: 30 };
  const LONG = { 1: 35, 2: 40, 3: 45, 4: 50, 5: 40, 6: 55, 7: 60, 8: 65, 9: 70, 10: 55, 11: 75, 12: 80, 13: 85, 14: 90, 15: 60 };
  // Wednesday = threshold intervals with the stroller from week 4 (steady 155–165 bpm suits a stroller; the 2026 5K showed
  // threshold endurance, not VO2max, is the limiter). Saturday stays VO2max, solo.
  const WED = { 4: "3 × 6 min", 5: "2 × 6 min", 6: "3 × 8 min", 7: "3 × 8 min", 8: "3 × 10 min", 9: "3 × 10 min",
    10: "2 × 8 min", 11: "4 × 8 min", 12: "3 × 12 min", 13: "2 × 15 min", 14: "2 × 15 min" };
  const run = { z2: Z2[w] ?? 30, long: LONG[w] ?? 60, wed: WED[w] ?? null };
  // Weeks 1–2 back from a low-activity autumn: clusters 2 reps short of max, one interval session a week (Saturday) until week 4.
  if (w === 1) return { ...base, ...run, phase: "Test + intro", rounds: 2, mainRounds: 2, test: true, finisher: false, rir: true,
    sat: "5 km time trial", pull: 4, push: 20 };
  if (w <= 4) return { ...base, ...run, phase: "Build", rir: w === 2, sat: "4 × 4 min", pull: 5, push: 25 };
  if (w === 5 || w === 10) return { ...base, ...run, phase: "Deload", rounds: 2, mainRounds: 2, finisher: false, deload: true,
    sat: "3 × 4 min", pull: 4, push: 20 };
  // Progress by tempo, pauses and intensity – not more cluster rounds (GO must fit a 30-min nap).
  if (w <= 9) return { ...base, ...run, phase: "Load", tempo: "4 s down, 1 s pause",
    sat: "5 × 4 min", pull: 6, push: 30 };
  if (w <= 14) return { ...base, ...run, phase: "Peak", tempo: "4 s down, 2 s pause",
    sat: "5 × 4 min, faster", pull: 7, push: 30 };
  return { ...base, ...run, phase: "Retest", rounds: 2, mainRounds: 2, finisher: false, test: true,
    sat: "5 km time trial", pull: 4, push: 20 };
}

// ---- Equipment-aware exercise picker ---------------------------------------
// eq = { rings: bool, kb16: bool (2×16 kg), vest: bool }
function ex(eq) {
  return {
    squat: eq.kb16 ? "Double KB front squat 2×16 kg" : "Goblet squat 24 kg",
    split: eq.kb16 ? "Bulgarian split squat, 2×16 kg suitcase" : "Bulgarian split squat, 24 kg goblet",
    push: eq.rings ? "Ring push-up (rings low, feet elevated)" : "Decline KB push-up (feet on chair, hands on KBs)",
    dip: eq.rings ? "Ring dip" : "Pseudo-planche push-up",
    row: eq.rings ? "Ring row (feet elevated)" : "KB 1½ bent-over row 24 kg, 2 s hold at the top",
    press: eq.kb16 ? "Double KB press 2×16 kg" : "KB press 24 kg (single arm)",
    pull: eq.vest ? "Pull-up (vest from week 6)" : "Pull-up",
  };
}

const GROUPS = { push: "Push", pull: "Pull", legs: "Legs", hinge: "Hinge", core: "Core" };
function muscleGroup(name) {
  if (/deadlift|RDL|swing|leg curl|nordic/i.test(name)) return "hinge";
  if (/pull-up|row|pull-down|face pull|curl/i.test(name)) return "pull";
  if (/squat|split|pistol|cossack|calf/i.test(name)) return "legs";
  if (/push-up|press|dip|lateral|planche/i.test(name)) return "push";
  if (/ab wheel|hollow|dragon|knee raise/i.test(name)) return "core";
  return null;
}

// Catch-up item for a group that fell behind in the last 7 days. Focused on the most-skipped exercise. Never to failure.
const CATCH_DEFAULT = { pull: "Pull-ups", push: "Push-ups", legs: "Goblet squat 24 kg (slow)", hinge: "KB swing 24 kg × 20", core: "Ab wheel × 8 + hollow hold 30 s" };
function catchUp(group, w, focus) {
  if (!GROUPS[group]) return null;
  const what = focus || CATCH_DEFAULT[group];
  return { key: "catch_" + group, mg: [group], title: `Catch-up ${GROUPS[group].toLowerCase()} · 2 sets`,
    rx: `Focus: ${what}. About 70% of your max, stop well short of failure.${group === "hinge" ? " Baby on the floor, not on you." : ""}`, target: 2, step: 1 };
}

const CLUSTER ="max / 30 s / ½ / 15 s / ¼ / 90 s";

// ---- GO sessions (30 min, during cot nap) ----------------------------------
function goSession(type, w, eq) {
  const p = weekParams(w), e = ex(eq);
  const R = p.rounds, M = p.mainRounds;
  const CL = p.rir ? `${CLUSTER} · start at max − 2 (2 reps in reserve) – back from a quiet autumn` : CLUSTER;
  const warm = { name: "Warm-up · 3 min", items: [{ ex: "Speed rope 90 s, then 10 slow reps of the first exercise", rx: "", log: "none" }] };
  const S = {
    lowerA: {
      title: "Lower A – squat", blocks: [warm,
        { name: `A · cluster superset × ${M}`, items: [
          { ex: e.squat, rx: `${CL} · ${p.tempo}`, log: "rounds", n: M, key: "squat" },
          { ex: "Ab wheel rollout", rx: "6–10, between squat rounds", log: "none" }] },
        { name: `B · superset × ${R}`, items: [
          { ex: e.split, rx: "max − 2 reps / leg", log: "sets", n: R, key: "split" },
          { ex: "Banded deadlift (35 + 45 kg anchored to 24 kg KB)", rx: "15–20", log: "sets", n: R, key: "banddl" }] },
        p.finisher && { name: "Finisher · 5 min · only if the nap allows", items: [{ ex: "KB swing 24 kg EMOM", rx: w >= 11 ? "20 / min" : "15 / min", log: "none" }] },
      ].filter(Boolean)
    },
    lowerB: {
      title: "Lower B – hinge + single leg", blocks: [warm,
        { name: `A · cluster superset × ${M}`, items: [
          { ex: "Banded deadlift (35 + 45 kg on 24 kg KB)", rx: `${CL} · pause at lockout`, log: "rounds", n: M, key: "banddl_cl" },
          { ex: "Hollow body hold", rx: "30 s", log: "none" }] },
        { name: `B · superset × ${R}`, items: [
          { ex: "KB single-leg RDL 24 kg", rx: "8–10 / leg, 3 s down", log: "sets", n: R, key: "slrdl" },
          { ex: w >= 6 ? "Pistol squat (to box if needed)" : "Cossack squat 10 kg", rx: "max − 2 / side", log: "sets", n: R, key: "pistol" }] },
        p.finisher && { name: "Finisher · 4 min · only if the nap allows", items: [
          { ex: "Sissy squat", rx: "2 × max", log: "none" },
          { ex: "Sliding leg curl (towel or socks on the floor)", rx: "2 × max, hips up, slow return. Hamstrings at the knee.", log: "sets", n: 2, key: "legcurl" }] },
      ].filter(Boolean)
    },
    upperA: {
      title: "Upper A – push", blocks: [warm,
        { name: `A · cluster superset × ${M}`, items: [
          { ex: e.push, rx: `${CL} · opens ~40`, log: "rounds", n: M, key: "pushup" },
          { ex: "Band row 45 kg", rx: "15", log: "none" }] },
        { name: `B · superset × ${R}`, items: [
          { ex: e.press, rx: "6–8 / arm", log: "sets", n: R, key: "press" },
          { ex: "Band face pull 15 kg", rx: "20", log: "none" }] },
        p.finisher && { name: "C · 2 rounds · only if the nap allows", items: [
          { ex: "Lateral raise 2×5 kg – mechanical drop", rx: "20 strict + 10 cheat + 10 partials", log: "none" },
          { ex: e.dip, rx: "max − 2", log: "sets", n: 2, key: "dip" }] },
      ].filter(Boolean)
    },
    upperB: {
      title: "Upper B – pull", blocks: [warm,
        { name: `A · cluster superset × ${M}`, items: [
          { ex: e.pull, rx: `${CL} · opens ~10`, log: "rounds", n: M, key: "pullup" },
          { ex: "Push-up", rx: "15, between rounds", log: "none" }] },
        { name: `B · superset × ${R}`, items: [
          { ex: e.row, rx: "8–10 / arm, 1½ reps (rings: max − 2)", log: "sets", n: R, key: "row" },
          { ex: "Band pull-down 35 kg", rx: "15–20", log: "none" }] },
        p.finisher && { name: "C · 2 rounds · only if the nap allows", items: [
          { ex: "Band curl 15 kg + 5 kg hammer curl", rx: "20 + max", log: "none" },
          { ex: w >= 6 ? "Dragon flag (negatives ok)" : "Hanging knee raise", rx: "5–8", log: "none" }] },
      ].filter(Boolean)
    },
  };
  const s = S[type];
  if (p.test) {
    const t = { lowerA: ["goblet", "Goblet squat 24 kg – max reps, test"],
      upperA: ["pushups", "Push-ups – max reps, test (do first, fresh)"],
      upperB: ["pullups", "Strict pull-ups – max reps, test (do first, fresh)"] }[type];
    if (t) s.blocks.splice(1, 0, { name: "Test", items: [{ ex: t[1], rx: "one all-out set", log: "test", key: t[0] }] });
  }
  // Tag every item with a muscle group, a planned set count and a stable id (for skip tracking)
  s.blocks.forEach((b, bi) => {
    const m = b.name.match(/× (\d+)/) || b.name.match(/(\d+) rounds/);
    const blockSets = m ? +m[1] : 1;
    b.items.forEach((it, ii) => {
      it.id = `${type}:${bi}:${ii}`;
      it.mg = bi === 0 && /warm-up/i.test(b.name) ? null : muscleGroup(it.ex);
      it.sets = it.log === "test" ? 1 : (it.n || blockSets);
    });
  });
  return s;
}

// ---- Cardio ---------------------------------------------------------------
function cardio(kind, w) {
  const p = weekParams(w), z = PLAN.zones;
  const gate = `Easy jog or walk until HR ≤ ${z.recovery} before the next rep. Free-run mode, no structured workout.`;
  switch (kind) {
    case "z2": return { title: `Z2 stroller run · ${p.z2} min`, rx: `HR ${z.z2[0]}–${z.z2[1]}. Expect 6:30–7:00/km or slower with the stroller – judge by HR, never by pace. Save it as a non-"Run" activity so Garmin VO2max isn't dragged down.` };
    case "walk": return { title: "Walk · 45–90 min", rx: `Stroller or carrier, Z1–Z2 (<${z.z2[1]}). Carrier = walking only, no running or bouncing. Most of the daily kcal comes from this.` };
    case "wedIntervals": return p.wed
      ? { title: `Threshold intervals, stroller · ${p.wed}`, rx: `10 min Z2 warm-up on a flat loop (Brabrand Sø) → ${p.wed} at HR 155–165: comfortably hard, a few words possible, steady pace. 2 min easy jog between – not HR-gated, this isn't VO2max work. Don't chase the HR above 165. Wrist strap on, switch pushing hand every few minutes. 5–10 min cool-down. Save as a non-"Run" activity. Icy paths → move it or run it solo.` }
      : { title: `Easy Z2 · ${p.z2} min`, rx: `${w === 1 ? "Test week – keep the legs fresh for Saturday's 5 km." : w <= 3 ? "One quality session a week until week 4 (Saturday) – back from a quiet autumn." : "Retest week – keep the legs fresh for Saturday's 5 km."} HR ${z.z2[0]}–${z.z2[1]}.` };
    case "satIntervals": return p.sat.includes("trial")
      ? { title: `Solo ${p.sat}`, rx: "No stroller. 10 min easy + 3 strides → all-out 5 km, last 400 m flat out (checks max HR). Log time on the Tests tab. Save as Run – this one feeds Garmin VO2max." }
      : { title: `VO2max intervals, solo · ${p.sat}`, rx: `No stroller, wife at home. 10–15 min Z2 → ${p.sat} at HR > ${z.z5} (${w >= 11 ? "reach it within 90 s and hold it – more time above 169 per rep is the progression, not more reps" : "aim to reach it by minute 2"}). ${gate} Save as Run – this is the run Garmin should estimate VO2max from.` };
    case "long": if (w === 1) return { title: "Aerobic threshold test · 45 min", rx: "Solo, no stroller, flat route. 10 min easy, then 35 min at a steady 135–138 bpm. Save as Run. Claude checks the heart-rate drift in intervals.icu: under 5 % → Z2 ceiling goes up to ~138." };
      return { title: `${p.long >= 60 ? "Long Z2 run" : "Sunday Z2 run"} · ${p.long} min`, rx: `HR ${z.z2[0]}–${z.z2[1]}, stroller or solo. Counts for the km competition. If HR drifts above ${z.z2[1]}, walk 1 min.` };
  }
}

// ---- Small sessions (baby awake) ------------------------------------------
// Rotates daily so small sessions complement the day's GO session instead of repeating it:
// no push on the push GO day, no pull on the pull GO day, no extra legs on lower days or before the Sunday run.
// Reps per tier: [build/deload/test, load (wk 6–9), peak (wk 11–14)]. Straight sets, stop 2–3 reps short of failure.
const ROT = {
  chin:     { t: "Chin-ups", rx: "Underhand grip, full hang at the bottom.", r: [4, 5, 6], sets: 5 },
  neutral:  { t: "Neutral-grip pull-ups", rx: "Palms facing, chest to the bar.", r: [4, 5, 6], sets: 5 },
  invrow:   { t: "Inverted rows under the table", rx: "Body straight, chest to the table edge, 1 s squeeze.", r: [8, 10, 12], sets: 5 },
  pullup:   { t: "Pull-ups", rx: "Overhand, full range.", r: [4, 5, 6], sets: 5 },
  negative: { t: "Pull-up negatives", rx: "Jump up, 5 s down. Quality over count.", r: [2, 3, 3], sets: 4 },
  hang:     { t: "Dead hang + scap pull-ups", rx: "30–45 s hang, then 8 scap pull-ups. One tap per round.", r: [1, 1, 1], sets: 3, perRound: true },
  pike:     { t: "Pike push-ups", rx: "Hips high, head to a spot in front of the hands.", r: [8, 10, 12], sets: 5 },
  deficit:  { t: "Deficit push-ups", rx: "Hands on the KBs or books, chest below hand level.", r: [15, 18, 20], sets: 5 },
  archer:   { t: "Archer push-ups", rx: "Reps per side. Slow on the bent arm.", r: [5, 6, 8], sets: 4 },
  planche:  { t: "Pseudo-planche push-ups", rx: "Hands by the hips, lean forward.", r: [8, 10, 12], sets: 5 },
  diamond:  { t: "Diamond push-ups", rx: "Hands together under the chest, elbows close.", r: [12, 15, 18], sets: 5 },
  decline:  { t: "Decline push-ups", rx: "Feet on the sofa.", r: [12, 15, 18], sets: 4 },
  pistol:   { t: "Pistol squat to box", rx: "Per leg, slow down. Lower the box as it gets easy.", r: [5, 6, 8], sets: 3 },
  cossack:  { t: "Cossack squats", rx: "Per side, heel down, deep.", r: [6, 8, 8], sets: 3 },
  splitB:   { t: "1½ split squat holding him", rx: "Per leg: 4 s down, half up, down, up. He's only ~9 kg, so tempo makes it count – stop 2 reps short of failure. No jumping while holding him.", r: [8, 10, 12], sets: 3 },
  calf:     { t: "Single-leg calf raises", rx: "Per leg, on a step, full stretch. Running durability.", r: [15, 20, 20], sets: 3 },
  thrustB:  { t: "Hip thrust with him on your hips", rx: "Shoulders on the sofa, 3 s hold at the top, slow down. Go to ~2 short of failure – add reps if it's easy.", r: [20, 25, 30], sets: 3 },
  slbridge: { t: "Single-leg glute bridge", rx: "Per leg, shoulders on the floor.", r: [10, 12, 12], sets: 3 },
  candle:   { t: "Candlesticks", rx: "Lying, legs and hips up to a shoulder stand, lower in 3 s.", r: [8, 10, 12], sets: 3 },
  crunch:   { t: "Crunches, 2 s squeeze", rx: "Slow. Hold the 10 kg KB on the chest once 25 is easy.", r: [15, 20, 25], sets: 3 },
  accordion:{ t: "Accordions (seated tucks)", rx: "Lean back on the hands, knees in and out, feet off the floor.", r: [15, 18, 20], sets: 3 },
  sidecph:  { t: "Side plank + Copenhagen plank", rx: "30 s side plank, then 20 s Copenhagen, each side. One tap per round.", r: [1, 1, 1], sets: 2, perRound: true },
  revcrunch:{ t: "Reverse crunches + dead bug", rx: "Reverse crunches, then 8 dead bugs per side.", r: [12, 15, 18], sets: 3 },
  hanging:  { t: "Hanging knee → leg raises", rx: "Knees to chest; straight legs once 10 is easy. No swinging.", r: [8, 10, 12], sets: 3 },
  nordic:   { t: "Nordic curl negatives", rx: "After the Sunday run. Feet under the sofa, 4–5 s down, push back up.", r: [3, 4, 5], sets: 3 },
};
// JS getDay(): 0 Sun … 6 Sat
const SMALL_ROTATION = {
  0: { pull: "hang",     push: "decline", legs: "calf",    hinge: "nordic", core: null },
  1: { pull: "chin",     push: "pike",    legs: null,      hinge: null, core: "candle" },
  2: { pull: "neutral",  push: null,      legs: "pistol",  hinge: "thrustB", core: "crunch" },
  3: { pull: "invrow",   push: "deficit", legs: "cossack", hinge: "slbridge", core: "accordion" },
  4: { pull: "pullup",   push: "archer",  legs: null,      hinge: null, core: "sidecph" },
  5: { pull: null,       push: "planche", legs: "splitB",  hinge: "thrustB", core: "revcrunch" },
  6: { pull: "negative", push: "diamond", legs: null,      hinge: null, core: "hanging" },
};
function smallSessions(dayType, w, weekday) {
  const p = weekParams(w), lower = dayType === "lowerA" || dayType === "lowerB";
  const tier = p.deload || p.test || w <= 5 ? 0 : w <= 9 ? 1 : 2;
  const rot = SMALL_ROTATION[weekday ?? 1];
  const item = (key, mg, id, group) => {
    const x = ROT[id], reps = x.r[tier];
    const sets = w === 1 && ["pistol", "nordic", "splitB", "negative", "archer"].includes(id) ? Math.ceil(x.sets / 2) : x.sets;
    return { key, mg: [mg], group, title: x.perRound ? `${x.t} · ${sets} rounds` : `${x.t} · ${sets} × ${reps}`,
      rx: x.rx + (x.perRound ? "" : " Each + is one set.") + (sets < x.sets ? " Half volume in week 1 – new eccentric load." : ""), target: sets * reps, step: reps };
  };
  const out = [];
  if (rot.pull) out.push(item("pullReps", "pull", rot.pull));
  if (rot.push) out.push(item("pushReps", "push", rot.push));
  if (lower) out.push({ key: "mobility", mg: [], title: "Mobility instead of legs", rx: "Couch stretch, 90/90 hips, deep squat hold – 5 min. Legs got their work in GO.", target: 1, step: 1 });
  else {
    const g = weekday === 0 ? "After the Sunday run" : "Legs + glutes · superset, 3 rounds";
    if (rot.legs) out.push(item("legSplit", "legs", rot.legs, g));
    if (rot.hinge) out.push(item("legThrust", "hinge", rot.hinge, g));
  }
  if (rot.core) out.push({ ...item("coreSets", "core", rot.core), title: `Evening core · ${ROT[rot.core].t}${ROT[rot.core].perRound ? ` · ${ROT[rot.core].sets} rounds` : ` · ${ROT[rot.core].sets} × ${ROT[rot.core].r[tier]}`}` });
  return out;
}

// ---- Weekly template --------------------------------------------------------
// JS getDay(): 0 Sun … 6 Sat
const WEEK_TEMPLATE = {
  1: { go: "lowerA", cardio: ["z2", "walk"] },
  2: { go: "upperA", cardio: ["walk"] },
  3: { go: null,     cardio: ["wedIntervals", "walk"] },
  4: { go: "lowerB", cardio: ["z2", "walk"] },
  5: { go: "upperB", cardio: ["walk"] },
  6: { go: null,     cardio: ["satIntervals", "walk"] },
  0: { go: null,     cardio: ["long"] },
};

function dayPlan(date, startDate, eq) {
  const ms = 86400000;
  const d0 = new Date(startDate + "T00:00:00");
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diff = Math.round((d - d0) / ms); // round, not floor: DST days are 23/25 h
  const preStart = diff < 0;
  const week = preStart ? 1 : Math.min(PLAN.weeks, Math.floor(diff / 7) + 1);
  const done = diff >= PLAN.weeks * 7;
  const t = WEEK_TEMPLATE[d.getDay()];
  const p = weekParams(week);
  return {
    week, preStart, done, phase: p.phase, deload: p.deload, test: p.test,
    goType: t.go,
    go: t.go ? goSession(t.go, week, eq) : null,
    cardio: t.cardio.map(c => ({ ...cardio(c, week), kind: c === "walk" ? "walk" : "run" })),
    small: smallSessions(t.go, week, d.getDay()),
  };
}

const TESTS = [
  { key: "run5k", label: "5 km time (mm:ss)", type: "text" },
  { key: "pushups", label: "Push-ups max", type: "number" },
  { key: "pullups", label: "Pull-ups max", type: "number" },
  { key: "goblet", label: "Goblet squat 24 kg max", type: "number" },
  { key: "waist", label: "Waist (cm)", type: "number" },
  { key: "weight", label: "Weight (kg)", type: "number" },
  { key: "vo2", label: "Garmin VO2max", type: "number" },
  { key: "maxhr", label: "Max HR seen", type: "number" },
];
