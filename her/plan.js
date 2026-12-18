// Her plan: run 5K without stopping, glutes + quads + thighs, stronger core, arms if time.
// Progress is by sessions completed, never by calendar – a missed day never means "behind".

// ---- Run journey: 30 sessions to 5K ----------------------------------------
// run = total running minutes, cont = longest continuous run in the session
const RUNS = [
  ["8 × (1 min run + 1½ min walk)", 8, 1], ["8 × (1 min run + 1½ min walk)", 8, 1], ["8 × (1 min run + 1½ min walk)", 8, 1],
  ["6 × (1½ min run + 2 min walk)", 9, 1.5], ["6 × (1½ min run + 2 min walk)", 9, 1.5], ["6 × (1½ min run + 2 min walk)", 9, 1.5],
  ["2 × (1½ run + 1½ walk + 3 run + 3 walk)", 9, 3], ["2 × (1½ run + 1½ walk + 3 run + 3 walk)", 9, 3], ["2 × (1½ run + 1½ walk + 3 run + 3 walk)", 9, 3],
  ["3 run, 1½ walk, 5 run, 2½ walk, 3 run, 1½ walk, 5 run", 16, 5], ["3 run, 1½ walk, 5 run, 2½ walk, 3 run, 1½ walk, 5 run", 16, 5], ["3 run, 1½ walk, 5 run, 2½ walk, 3 run, 1½ walk, 5 run", 16, 5],
  ["3 × (5 min run + 3 min walk)", 15, 5], ["2 × (8 min run + 3 min walk)", 16, 8], ["2 × (10 min run + 2 min walk)", 20, 10],
  ["5 run, 3 walk, 8 run, 3 walk, 5 run", 18, 8], ["2 × (12 min run + 2 min walk)", 24, 12], ["18 min run, no walking", 18, 18],
  ["20 min run, no walking", 20, 20], ["2 × (12 min run + 1 min walk)", 24, 12], ["22 min run", 22, 22],
  ["24 min run", 24, 24], ["25 min run", 25, 25], ["2 × (15 min run + 1 min walk)", 30, 15],
  ["27 min run", 27, 27], ["28 min run", 28, 28], ["30 min run", 30, 30],
  ["30 min run", 30, 30], ["32 min run", 32, 32], ["5K – the whole way, as slowly as you like", 35, 35],
].map(([d, run, cont], i) => ({ n: i + 1, d, run, cont }));
const RUN_MILESTONES = [[1, "First run"], [10, "5 minutes non-stop"], [15, "10 minutes non-stop"], [19, "20 minutes non-stop"], [30, "5K"]];
const RUN_TIPS = [
  "5 min brisk walk before, 5 min walk after. Always.",
  "Slow enough to talk in full sentences. If you can't, slow down – slower than feels right is right.",
  "Too hard? Tap 'too hard' and you repeat it next time. Repeating is part of the plan, not failing it.",
  "Garmin: set Run/Walk alerts on the watch for the interval sessions, or just follow the app.",
  "In barefoot shoes, let calves and feet adapt – if calves or Achilles stay sore the next day, repeat the session.",
];

// ---- Strength: 4 levels, level up after 6 home sessions ---------------------
// Each slot offers 3 options; her favourites come first. Swap freely – all options train the same thing.
const LEVEL_NAMES = ["Bodyweight", "Bodyweight+", "Light load", "Load"];
const SESSIONS_PER_LEVEL = 6;
const SLOTS = {
  squat: { title: "Squat", focus: "quads + glutes", L: [
    ["Air squat, 3 s down|3 × 15", "Sumo squat + 3 pulses at the bottom|3 × 12", "Squat hold 20 s + 10 squats|3 rounds"],
    ["1½ squat (down, half up, down, up)|3 × 12", "Sumo squat pulses|3 × 20", "Narrow squat, 3 s down|3 × 15"],
    ["Goblet squat 10 kg|3 × 12", "Sumo goblet squat 10 kg|3 × 12", "1½ goblet squat 10 kg|3 × 10"],
    ["Goblet squat 10 kg, 3 s down + 1 s pause|4 × 12", "Heels-raised goblet squat 10 kg (quads!)|4 × 12", "Sumo squat holding 24 kg KB by the horns|4 × 10"]] },
  hip: { title: "Hip raise", focus: "glutes", L: [
    ["Glute bridge, 2 s squeeze at top|3 × 15", "Frog pump (soles together)|3 × 20", "Bridge march|3 × 10 / side"],
    ["Single-leg glute bridge|3 × 10 / side", "Glute bridge, feet on sofa|3 × 15", "Bridge hold 30 s + 15 pulses|3 rounds"],
    ["Hip thrust, shoulders on sofa|3 × 15", "Hip thrust with 10 kg KB on hips|3 × 15", "Single-leg hip thrust on sofa|3 × 8 / side"],
    ["Hip thrust with 24 kg KB on hips (towel under it)|4 × 12", "Single-leg hip thrust holding 10 kg|3 × 10 / side", "1½ hip thrust with 10 kg|3 × 10"]] },
  fours: { title: "All fours", focus: "glutes", L: [
    ["Kickback on all fours|3 × 15 / side", "Leg raise on all fours, straight leg|3 × 15 / side", "Fire hydrant|3 × 12 / side"],
    ["Kickback + 2 s hold at the top|3 × 15 / side", "Straight-leg raise on all fours + 10 pulses|3 × 12 / side", "Fire hydrant into kickback|3 × 10 / side"],
    ["Kickback with mini band|3 × 15 / side", "Straight-leg raise with mini band|3 × 15 / side", "Banded fire hydrant|3 × 12 / side"],
    ["Kickback with mini band, 3 s down|4 × 15 / side", "Elbows-down banded kickback|4 × 15 / side", "Banded 'rainbow' (leg sweeps over)|3 × 10 / side"]] },
  core: { title: "Pilates core", focus: "deep core", L: [
    ["Dead bug, head down|3 × 8 / side", "Toe taps, head down|3 × 10 / side", "Bird dog|3 × 8 / side"],
    ["Dead bug, straight legs|3 × 8 / side", "Single-leg stretch, head DOWN on the mat|3 × 10 / side", "Forearm plank|3 × 30 s"],
    ["Leg lowers, head down|3 × 10", "Side plank on knee|3 × 30 s / side", "Plank with shoulder taps|3 × 16"],
    ["Hollow hold, head down|3 × 20 s", "Side plank + hip dips|3 × 10 / side", "Plank to downward dog|3 × 10"]] },
  lunge: { title: "Lunge", focus: "quads + glutes", L: [
    ["Reverse lunge|3 × 10 / side", "Curtsy lunge|3 × 8 / side", "Split squat, hand on chair|3 × 10 / side"],
    ["Reverse lunge + knee drive|3 × 10 / side", "Split squat, 3 s down|3 × 10 / side", "Lateral lunge|3 × 8 / side"],
    ["Bulgarian split squat (back foot on sofa)|3 × 8 / side", "Reverse lunge holding 10 kg|3 × 10 / side", "Step-up on a sturdy chair|3 × 10 / side"],
    ["Bulgarian split squat holding 10 kg|3 × 10 / side", "Curtsy lunge holding 10 kg|3 × 10 / side", "Step-up holding 10 kg|3 × 10 / side"]] },
  hinge: { title: "Hinge", focus: "glutes + hamstrings", L: [
    ["Frog pump|3 × 25", "Single-leg reach (balance RDL)|3 × 8 / side", "Good morning, hands on hips|3 × 15"],
    ["KB deadlift 10 kg|3 × 15", "Single-leg RDL, bodyweight|3 × 10 / side", "Glute bridge pulses|3 × 30"],
    ["KB deadlift 24 kg|3 × 12", "KB Romanian deadlift 10 kg, slow|3 × 12", "Single-leg RDL holding 10 kg|3 × 8 / side"],
    ["KB Romanian deadlift 24 kg|4 × 10", "Single-leg RDL holding 10 kg|3 × 10 / side", "Sumo KB deadlift 24 kg|4 × 12"]] },
  side: { title: "Side-lying Pilates", focus: "outer glutes + thighs", L: [
    ["Side-lying leg lift|3 × 15 / side", "Clamshell|3 × 15 / side", "Side-lying leg circles|2 × 10 each way"],
    ["Clamshell + 2 s hold|3 × 20 / side", "Side-lying leg lift + 10 pulses|3 × 12 / side", "Inner-thigh lift (bottom leg)|3 × 15 / side"],
    ["Banded clamshell|3 × 20 / side", "Banded side-lying leg lift|3 × 15 / side", "Banded lateral walk|3 × 12 steps each way"],
    ["Side plank on knee + top leg lift|3 × 10 / side", "Banded lateral walk in half squat|3 × 15 steps", "Banded clamshell, 3 s hold|4 × 15 / side"]] },
  core2: { title: "Pilates core", focus: "deep core + back", L: [
    ["Bird dog|3 × 8 / side", "Heel slides, back flat|3 × 10 / side", "Pelvic tilt into bridge roll-up|3 × 10"],
    ["Bird dog, knee to elbow|3 × 8 / side", "Bear hold (knees hover)|3 × 20 s", "Swimming on stomach, small|3 × 20"],
    ["Bear hold + shoulder taps|3 × 16", "Side plank on knee|3 × 30 s / side", "Dead bug pressing into a band|3 × 8 / side"],
    ["Bear crawl forward/back|3 × 20 s", "Side plank + reach under|3 × 8 / side", "Dead bug, 3 s hold each rep|3 × 8 / side"]] },
};
const ARMS = [
  ["Incline push-up (hands on table)|10", "Band row|15", "Band pull-apart (good for the neck)|15"],
  ["Incline push-up, lower table|12", "Band row|15", "Band pull-apart|20"],
  ["Knee push-up|10", "One-arm KB row 10 kg|12 / side", "Band pull-apart|20"],
  ["Push-up (knees if needed for the last reps)|10", "One-arm KB row 10 kg|15 / side", "KB press 10 kg, shoulders down|8 / side"],
];
const HOME = {
  A: { title: "Booty + quads", slots: ["squat", "hip", "fours", "core"] },
  B: { title: "Legs + thighs", slots: ["lunge", "hinge", "side", "core2"] },
};
const WARMUP = "2 min: shoulder rolls × 10, chin tucks × 8 (easy on the neck), cat-cow × 8, 10 slow air squats.";
const NECK_NOTE = "Neck: head stays on the mat in every core exercise. If your neck tightens, put a folded towel under your head and keep going with the legs.";

// ---- Office snacks (toilet squats) – one per break, ~1–2 min -------------------
const SNACKS = [
  "20 air squats, 3 s down",
  "15 sumo squats + 10 pulses",
  "30 s squat hold + 10 squats",
  "10 squats + 15 calf raises (good for running)",
  "12 narrow squats + 12 sumo squats",
  "10 × 1½ squats",
  "8 reverse lunges / side",
  "20 squats with a 2 s pause at the bottom",
];
const MINI = {
  office: "2-minute version: 25 air squats + 15 calf raises.",
  home: "2-minute version: 15 squats + 15 hip raises + 30 s dead bug.",
};

// ---- Badges --------------------------------------------------------------------
const BADGES = [
  { id: "first", label: "First move", test: s => s.totalActs >= 1 },
  { id: "run1", label: "First run done", test: s => s.runIdx >= 1 },
  { id: "run5", label: "5 min non-stop", test: s => s.bestCont >= 5 },
  { id: "run10", label: "10 min non-stop", test: s => s.bestCont >= 10 },
  { id: "run20", label: "20 min non-stop", test: s => s.bestCont >= 20 },
  { id: "5k", label: "5K!", test: s => s.runIdx >= 30 },
  { id: "lvl2", label: "Strength level 2", test: s => s.level >= 2 },
  { id: "lvl3", label: "Strength level 3", test: s => s.level >= 3 },
  { id: "lvl4", label: "Strength level 4", test: s => s.level >= 4 },
  { id: "sq100", label: "100 office squats in a week", test: s => s.weekSnacks >= 6 },
  { id: "streak7", label: "7-day streak", test: s => s.streak >= 7 },
  { id: "streak21", label: "21-day streak", test: s => s.streak >= 21 },
  { id: "rings1", label: "All rings closed in a week", test: s => s.ringsWeeks >= 1 },
  { id: "rings4", label: "4 weeks of closed rings", test: s => s.ringsWeeks >= 4 },
];
const XP = { snack: 5, mini: 5, home: 25, run: 30, arms: 5 };
