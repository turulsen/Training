// Her plan: run 5K without stopping, glutes + quads + thighs, stronger core, arms if time.
// Progress is by sessions completed, never by calendar – a missed day never means "behind".

// ---- Run journey: 30 sessions to 5K ----------------------------------------
// run = total running minutes, cont = longest continuous run in the session
const RUNS = [
  ["8 × (1 min løb + 1½ min gang)", 8, 1], ["8 × (1 min løb + 1½ min gang)", 8, 1], ["8 × (1 min løb + 1½ min gang)", 8, 1],
  ["6 × (1½ min løb + 2 min gang)", 9, 1.5], ["6 × (1½ min løb + 2 min gang)", 9, 1.5], ["6 × (1½ min løb + 2 min gang)", 9, 1.5],
  ["2 × (1½ løb + 1½ gang + 3 løb + 3 gang)", 9, 3], ["2 × (1½ løb + 1½ gang + 3 løb + 3 gang)", 9, 3], ["2 × (1½ løb + 1½ gang + 3 løb + 3 gang)", 9, 3],
  ["3 løb, 1½ gang, 5 løb, 2½ gang, 3 løb, 1½ gang, 5 løb", 16, 5], ["3 løb, 1½ gang, 5 løb, 2½ gang, 3 løb, 1½ gang, 5 løb", 16, 5], ["3 løb, 1½ gang, 5 løb, 2½ gang, 3 løb, 1½ gang, 5 løb", 16, 5],
  ["3 × (5 min løb + 3 min gang)", 15, 5], ["2 × (8 min løb + 3 min gang)", 16, 8], ["2 × (10 min løb + 2 min gang)", 20, 10],
  ["5 løb, 3 gang, 8 løb, 3 gang, 5 løb", 18, 8], ["2 × (12 min løb + 2 min gang)", 24, 12], ["18 min løb uden pause", 18, 18],
  ["20 min løb uden pause", 20, 20], ["2 × (12 min løb + 1 min gang)", 24, 12], ["22 min løb", 22, 22],
  ["24 min løb", 24, 24], ["25 min løb", 25, 25], ["2 × (15 min løb + 1 min gang)", 30, 15],
  ["27 min løb", 27, 27], ["28 min løb", 28, 28], ["30 min løb", 30, 30],
  ["30 min løb", 30, 30], ["32 min løb", 32, 32], ["5 km – hele vejen, så langsomt du vil", 35, 35],
].map(([d, run, cont], i) => ({ n: i + 1, d, run, cont }));
const RUN_MILESTONES = [[1, "Første løbetur"], [10, "5 min uden stop"], [15, "10 min uden stop"], [19, "20 min uden stop"], [30, "5 km"]];
const RUN_TIPS = [
  "5 min rask gang før og 5 min gang efter. Altid.",
  "Så langsomt at du kan tale i hele sætninger. Kan du ikke det, så sæt tempoet ned – langsommere end det føles rigtigt, er rigtigt.",
  "For hårdt? Tryk ‘For hårdt’, så gentager du turen næste gang. Gentagelser er en del af planen, ikke et nederlag.",
  "Garmin: sæt løb/gå-alarmer på uret til intervalturene, eller følg bare appen.",
  "I barfodssko skal lægge og fødder have tid til at vænne sig – er læggen eller akillessenen stadig øm dagen efter, så gentag turen.",
];

// ---- Strength: 4 levels, level up after 6 home sessions ---------------------
// Each slot offers 3 options; her favourites come first. Swap freely – all options train the same thing.
const LEVEL_NAMES = ["Kropsvægt", "Kropsvægt+", "Let vægt", "Vægt"];
const SESSIONS_PER_LEVEL = 6;
// Option format: "Danish name|sets × reps|English search term for the how-to link"
const SLOTS = {
  squat: { title: "Squat", focus: "forlår + baller", L: [
    ["Squat, 3 sek. ned|3 × 15|air squat slow tempo", "Sumo-squat + 3 pulser i bunden|3 × 12|sumo squat pulse", "Squat-hold 20 sek. + 10 squats|3 runder|squat hold"],
    ["1½ squat (ned, halvt op, ned, op)|3 × 12|1.5 rep squat", "Sumo-squat pulser|3 × 20|sumo squat pulses", "Smal squat, 3 sek. ned|3 × 15|narrow stance squat"],
    ["Goblet squat 10 kg|3 × 12|kettlebell goblet squat", "Sumo goblet squat 10 kg|3 × 12|sumo goblet squat", "1½ goblet squat 10 kg|3 × 10|1.5 rep goblet squat"],
    ["Goblet squat 10 kg, 3 sek. ned + 1 sek. pause|4 × 12|pause goblet squat", "Goblet squat med hævede hæle 10 kg (forlår!)|4 × 12|heels elevated goblet squat", "Sumo-squat med 24 kg kettlebell i hornene|4 × 10|kettlebell sumo squat"]] },
  hip: { title: "Hofteløft", focus: "baller", L: [
    ["Hofteløft, 2 sek. klem i toppen|3 × 15|glute bridge", "Frog pump (fodsåler mod hinanden)|3 × 20|frog pump glutes", "Hofteløft med march|3 × 10 pr. side|glute bridge march"],
    ["Hofteløft på ét ben|3 × 10 pr. side|single leg glute bridge", "Hofteløft med fødderne på sofaen|3 × 15|feet elevated glute bridge", "Hofteløft-hold 30 sek. + 15 pulser|3 runder|glute bridge hold pulses"],
    ["Hip thrust med skuldrene på sofaen|3 × 15|bodyweight hip thrust couch", "Hip thrust med 10 kg kettlebell på hoften|3 × 15|kettlebell hip thrust", "Hip thrust på ét ben på sofaen|3 × 8 pr. side|single leg hip thrust"],
    ["Hip thrust med 24 kg kettlebell (håndklæde under)|4 × 12|kettlebell hip thrust", "Hip thrust på ét ben med 10 kg|3 × 10 pr. side|weighted single leg hip thrust", "1½ hip thrust med 10 kg|3 × 10|1.5 rep hip thrust"]] },
  fours: { title: "På alle fire", focus: "baller", L: [
    ["Kickback på alle fire|3 × 15 pr. side|quadruped glute kickback", "Benløft på alle fire, strakt ben|3 × 15 pr. side|quadruped straight leg raise glutes", "Fire hydrant|3 × 12 pr. side|fire hydrant exercise"],
    ["Kickback + 2 sek. hold i toppen|3 × 15 pr. side|glute kickback hold", "Strakt benløft på alle fire + 10 pulser|3 × 12 pr. side|quadruped leg lift pulses", "Fire hydrant til kickback|3 × 10 pr. side|fire hydrant kickback combo"],
    ["Kickback med minibånd|3 × 15 pr. side|banded glute kickback mini band", "Strakt benløft med minibånd|3 × 15 pr. side|banded quadruped leg lift", "Fire hydrant med minibånd|3 × 12 pr. side|banded fire hydrant"],
    ["Kickback med minibånd, 3 sek. ned|4 × 15 pr. side|banded kickback slow", "Kickback på albuerne med minibånd|4 × 15 pr. side|elbow kickback banded", "‘Regnbue’ med minibånd (benet fejer over)|3 × 10 pr. side|banded rainbow glute exercise"]] },
  core: { title: "Pilates-core", focus: "dyb core", L: [
    ["Dead bug, hovedet i måtten|3 × 8 pr. side|dead bug exercise", "Toe taps, hovedet i måtten|3 × 10 pr. side|pilates toe taps", "Bird dog|3 × 8 pr. side|bird dog exercise"],
    ["Dead bug med strakte ben|3 × 8 pr. side|straight leg dead bug", "Single leg stretch, hovedet i måtten|3 × 10 pr. side|pilates single leg stretch head down", "Planke på underarmene|3 × 30 sek.|forearm plank"],
    ["Leg lowers (bensænk), hovedet i måtten|3 × 10|pilates leg lowers", "Sideplanke på knæ|3 × 30 sek. pr. side|side plank on knee", "Planke med skulderklap|3 × 16|plank shoulder taps"],
    ["Hollow hold, hovedet i måtten|3 × 20 sek.|hollow hold head down", "Sideplanke + hoftedyk|3 × 10 pr. side|side plank hip dips", "Planke til nedadvendt hund|3 × 10|plank to downward dog"]] },
  lunge: { title: "Udfald", focus: "forlår + baller", L: [
    ["Baglæns udfald|3 × 10 pr. side|reverse lunge", "Curtsy lunge (krydsudfald)|3 × 8 pr. side|curtsy lunge", "Split squat med hånd på stol|3 × 10 pr. side|assisted split squat"],
    ["Baglæns udfald + knæløft|3 × 10 pr. side|reverse lunge knee drive", "Split squat, 3 sek. ned|3 × 10 pr. side|split squat tempo", "Sideudfald|3 × 8 pr. side|lateral lunge"],
    ["Bulgarsk split squat (bagerste fod på sofaen)|3 × 8 pr. side|bulgarian split squat", "Baglæns udfald med 10 kg|3 × 10 pr. side|kettlebell reverse lunge", "Step-up på en solid stol|3 × 10 pr. side|step up exercise"],
    ["Bulgarsk split squat med 10 kg|3 × 10 pr. side|weighted bulgarian split squat", "Curtsy lunge med 10 kg|3 × 10 pr. side|weighted curtsy lunge", "Step-up med 10 kg|3 × 10 pr. side|weighted step up"]] },
  hinge: { title: "Hoftebøj", focus: "baller + baglår", L: [
    ["Frog pump|3 × 25|frog pump", "Rækning på ét ben (balance-RDL)|3 × 8 pr. side|single leg reach balance", "Good morning, hænder på hofterne|3 × 15|bodyweight good morning"],
    ["Kettlebell-dødløft 10 kg|3 × 15|kettlebell deadlift", "Etbens-RDL uden vægt|3 × 10 pr. side|bodyweight single leg romanian deadlift", "Hofteløft-pulser|3 × 30|glute bridge pulses"],
    ["Kettlebell-dødløft 24 kg|3 × 12|kettlebell deadlift", "Rumænsk dødløft med 10 kg, langsomt|3 × 12|kettlebell romanian deadlift", "Etbens-RDL med 10 kg|3 × 8 pr. side|kettlebell single leg deadlift"],
    ["Rumænsk dødløft med 24 kg|4 × 10|kettlebell romanian deadlift", "Etbens-RDL med 10 kg|3 × 10 pr. side|kettlebell single leg deadlift", "Sumo-dødløft med 24 kg|4 × 12|kettlebell sumo deadlift"]] },
  side: { title: "Pilates på siden", focus: "yderside baller + lår", L: [
    ["Benløft liggende på siden|3 × 15 pr. side|side lying leg raise", "Muslingen (clamshell)|3 × 15 pr. side|clamshell exercise", "Bencirkler liggende på siden|2 × 10 hver vej|pilates side lying leg circles"],
    ["Muslingen + 2 sek. hold|3 × 20 pr. side|clamshell hold", "Benløft på siden + 10 pulser|3 × 12 pr. side|side lying leg lift pulses", "Inderlårsløft (nederste ben)|3 × 15 pr. side|side lying inner thigh lift"],
    ["Muslingen med minibånd|3 × 20 pr. side|banded clamshell", "Benløft på siden med minibånd|3 × 15 pr. side|banded side lying leg raise", "Sidegang med minibånd|3 × 12 skridt hver vej|banded lateral walk"],
    ["Sideplanke på knæ + benløft|3 × 10 pr. side|side plank leg lift on knee", "Sidegang med minibånd i halv squat|3 × 15 skridt|banded lateral squat walk", "Muslingen med minibånd, 3 sek. hold|4 × 15 pr. side|banded clamshell hold"]] },
  core2: { title: "Pilates-core", focus: "dyb core + ryg", L: [
    ["Bird dog|3 × 8 pr. side|bird dog exercise", "Hælglid med flad ryg|3 × 10 pr. side|heel slides core exercise", "Bækkenvip til rullende hofteløft|3 × 10|pilates pelvic curl bridge"],
    ["Bird dog, knæ til albue|3 × 8 pr. side|bird dog crunch", "Bjørnehold (knæene svæver)|3 × 20 sek.|bear hold exercise", "Svømning på maven, små bevægelser|3 × 20|pilates swimming"],
    ["Bjørnehold + skulderklap|3 × 16|bear plank shoulder taps", "Sideplanke på knæ|3 × 30 sek. pr. side|side plank on knee", "Dead bug med pres mod elastik|3 × 8 pr. side|banded dead bug"],
    ["Bjørnegang frem og tilbage|3 × 20 sek.|bear crawl", "Sideplanke + rækning under|3 × 8 pr. side|side plank reach through", "Dead bug, 3 sek. hold hver gentagelse|3 × 8 pr. side|dead bug hold"]] },
};
const ARMS = [
  ["Skrå armbøjning (hænder på bord)|10|incline push up", "Roning med elastik|15|resistance band row", "Pull-apart med elastik (godt for nakken)|15|band pull apart"],
  ["Skrå armbøjning, lavere bord|12|incline push up", "Roning med elastik|15|resistance band row", "Pull-apart med elastik|20|band pull apart"],
  ["Armbøjning på knæ|10|knee push up", "Etarms-roning med 10 kg|12 pr. side|single arm kettlebell row", "Pull-apart med elastik|20|band pull apart"],
  ["Armbøjning (på knæ til de sidste)|10|push up", "Etarms-roning med 10 kg|15 pr. side|single arm kettlebell row", "Kettlebell-pres 10 kg, skuldrene nede|8 pr. side|kettlebell overhead press"],
];
const HOME = {
  A: { title: "Baller + forlår", slots: ["squat", "hip", "fours", "core"] },
  B: { title: "Ben + lår", slots: ["lunge", "hinge", "side", "core2"] },
};
const WARMUP = "2–3 min: skulderrul × 10, hagetræk × 8 (blidt for nakken), kat-ko × 8, 10 langsomme squats, 15 langsomme tåhævninger (styrker lægge og akillessener til løb i barfodssko).";
const NECK_NOTE = "Nakke: hovedet bliver i måtten i alle core-øvelser. Strammer nakken, så læg et foldet håndklæde under hovedet og fortsæt med benene.";

// ---- Kontor-snacks – én pr. pause, ca. 1–2 min ----------------------------------
const SNACKS = [
  "20 squats, 3 sek. ned",
  "15 sumo-squats + 10 pulser",
  "30 sek. squat-hold + 10 squats",
  "10 squats + 15 tåhævninger (godt for løbet)",
  "12 smalle squats + 12 sumo-squats",
  "10 × 1½ squats",
  "8 baglæns udfald pr. side",
  "20 squats med 2 sek. pause i bunden",
];
const MINI = {
  office: "2-minutters version: 25 squats + 15 tåhævninger.",
  home: "2-minutters version: 15 squats + 15 hofteløft + 30 sek. dead bug.",
};

// ---- Badges --------------------------------------------------------------------
const BADGES = [
  { id: "first", label: "Første bevægelse", test: s => s.totalActs >= 1 },
  { id: "run1", label: "Første løbetur", test: s => s.runIdx >= 1 },
  { id: "run5", label: "5 min uden stop", test: s => s.bestCont >= 5 },
  { id: "run10", label: "10 min uden stop", test: s => s.bestCont >= 10 },
  { id: "run20", label: "20 min uden stop", test: s => s.bestCont >= 20 },
  { id: "5k", label: "5 km!", test: s => s.runIdx >= 30 },
  { id: "lvl2", label: "Styrke niveau 2", test: s => s.level >= 2 },
  { id: "lvl3", label: "Styrke niveau 3", test: s => s.level >= 3 },
  { id: "lvl4", label: "Styrke niveau 4", test: s => s.level >= 4 },
  { id: "sq100", label: "100 kontor-squats på en uge", test: s => s.weekSnacks >= 6 },
  { id: "streak7", label: "7 dages streak", test: s => s.streak >= 7 },
  { id: "streak21", label: "21 dages streak", test: s => s.streak >= 21 },
  { id: "rings1", label: "Alle ringe lukket på en uge", test: s => s.ringsWeeks >= 1 },
  { id: "rings4", label: "4 uger med lukkede ringe", test: s => s.ringsWeeks >= 4 },
];
const XP = { snack: 5, mini: 5, home: 25, run: 30, arms: 5 };
