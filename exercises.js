// Exercise library for bonus logging. Format: name | group | equipment | aliases + muscles (searchable).
// Groups: push, pull, legs, hinge, core count in muscle balance. cardio + mobility are logged but not balanced.
// Equipment: bw, kb, db, band, bar (pull-up bar), rings, vest, baby, rope, wheel, gym (barbell/machines – logging only)
const EX_RAW = `
Push-up|push|bw|pushup press up chest triceps fekvőtámasz armbøjning
Decline push-up|push|bw|feet elevated upper chest
Incline push-up|push|bw|hands elevated easy chest
Decline KB push-up|push|kb|kettlebell handles deficit chest
Deficit push-up|push|bw|parallettes deep chest
Diamond push-up|push|bw|close grip triceps
Wide push-up|push|bw|chest
Archer push-up|push|bw|one arm progression chest
One-arm push-up|push|bw|single arm chest core
Pseudo-planche push-up|push|bw|planche lean shoulders bioneer
Pike push-up|push|bw|shoulders overhead
Elevated pike push-up|push|bw|feet on box shoulders
Handstand push-up|push|bw|hspu wall shoulders
Wall handstand hold|push|bw|shoulders balance
Hindu push-up|push|bw|dive bomber shoulders mobility
Clap push-up|push|bw|plyometric explosive chest
Weighted push-up|push|vest|vest chest
Push-up with baby on back|push|baby|baby weighted chest
Tuck planche hold|push|bw|planche shoulders core bioneer
Ring push-up|push|rings|chest stability
Ring dip|push|rings|chest triceps
Ring support hold|push|rings|support shoulders
Ring flye|push|rings|chest fly
Ring triceps extension|push|rings|triceps
Bench dip|push|bw|chair dip triceps
Parallel bar dip|push|bw|dip chest triceps
KB floor press|push|kb|kettlebell chest triceps
KB floor press, double|push|kb|two kettlebells chest
KB press|push|kb|strict press overhead shoulders military
KB press, double|push|kb|two kettlebells overhead shoulders
KB push press|push|kb|overhead leg drive shoulders
KB jerk|push|kb|overhead shoulders explosive
KB bottoms-up press|push|kb|shoulders stability grip
KB floor flye|push|kb|chest fly
KB see-saw press|push|kb|alternating overhead shoulders
KB Z-press|push|kb|seated overhead shoulders core
KB skull crusher|push|kb|triceps extension
KB overhead triceps extension|push|kb|triceps
DB floor press|push|db|dumbbell chest
DB flye|push|db|dumbbell chest fly
DB press|push|db|dumbbell overhead shoulders
DB Arnold press|push|db|dumbbell shoulders
Lateral raise|push|db|side raise shoulders delts
Lateral raise mechanical drop|push|db|shoulders delts partials
Front raise|push|db|front delts shoulders
DB triceps kickback|push|db|triceps
DB overhead triceps extension|push|db|triceps
Band chest press|push|band|chest
Band chest flye|push|band|chest fly
Band overhead press|push|band|shoulders
Band lateral raise|push|band|shoulders delts
Band triceps pushdown|push|band|triceps
Band overhead triceps extension|push|band|triceps
Band push-up|push|band|resisted chest
Bench press|push|gym|barbell chest
Incline bench press|push|gym|barbell chest
Overhead press barbell|push|gym|military press shoulders
Machine chest press|push|gym|chest
Pec deck|push|gym|chest fly machine
Cable triceps pushdown|push|gym|triceps
Pull-up|pull|bar|pullup chin up back lats húzódzkodás
Chin-up|pull|bar|chinup underhand biceps lats
Neutral grip pull-up|pull|bar|hammer grip lats
Wide grip pull-up|pull|bar|lats
Weighted pull-up|pull|vest|vest lats
Pull-up negative|pull|bar|eccentric lats
Band-assisted pull-up|pull|bar|assisted lats
Archer pull-up|pull|bar|one arm progression lats
Commando pull-up|pull|bar|lats core
L-sit pull-up|pull|bar|lats core
Muscle-up|pull|bar|explosive lats chest
Scapular pull-up|pull|bar|scap shoulders
Dead hang|pull|bar|grip shoulders hang
Active hang|pull|bar|grip scap
Hanging face pull|pull|bar|rear delts
Ring row|pull|rings|inverted row back
Ring row, feet elevated|pull|rings|inverted row back
Ring face pull|pull|rings|rear delts
Ring biceps curl|pull|rings|biceps
Ring muscle-up|pull|rings|explosive
Inverted row under table|pull|bw|table row back
Towel row on door|pull|bw|door row back
KB bent-over row|pull|kb|one arm row back lats
KB gorilla row|pull|kb|alternating row back
KB renegade row|pull|kb|plank row back core
KB high pull|pull|kb|upper back traps
KB upright row|pull|kb|traps shoulders
KB curl|pull|kb|biceps
KB hammer curl|pull|kb|biceps brachialis
KB pullover|pull|kb|lats chest
KB shrug|pull|kb|traps
DB row|pull|db|one arm row back
DB curl|pull|db|biceps
DB hammer curl|pull|db|biceps
DB reverse flye|pull|db|rear delts
DB shrug|pull|db|traps
Band row|pull|band|seated row back
Band pull-down|pull|band|lat pulldown lats
Band straight-arm pull-down|pull|band|lats
Band face pull|pull|band|rear delts rotator
Band pull-apart|pull|band|rear delts upper back
Band curl|pull|band|biceps
Band hammer curl|pull|band|biceps
Band external rotation|pull|band|rotator cuff shoulder health
Band reverse flye|pull|band|rear delts
Lat pulldown|pull|gym|lats machine
Seated cable row|pull|gym|back machine
Barbell row|pull|gym|back
Goblet squat|legs|kb|squat quads guggolás
Goblet squat with pause|legs|kb|squat quads
Double KB front squat|legs|kb|two kettlebells squat quads
KB front squat, single|legs|kb|squat quads core
Bulgarian split squat|legs|kb|rear foot elevated quads glutes
Bulgarian split squat, bodyweight|legs|bw|rear foot elevated quads
Split squat|legs|bw|lunge static quads
Split squat holding baby|legs|baby|lunge quads
Squat holding baby|legs|baby|quads
Reverse lunge|legs|bw|lunge quads glutes
Reverse lunge, KB|legs|kb|lunge quads glutes
Walking lunge|legs|bw|lunge quads glutes
Walking lunge, KB|legs|kb|lunge suitcase
Lateral lunge|legs|bw|adductors
Cossack squat|legs|bw|adductors mobility
Cossack squat, KB|legs|kb|adductors
Pistol squat|legs|bw|single leg quads balance
Pistol squat to box|legs|bw|single leg progression
Shrimp squat|legs|bw|single leg quads
Sissy squat|legs|bw|quads knees bioneer
Step-up|legs|bw|box chair quads glutes
Step-up, KB|legs|kb|quads glutes
Wall sit|legs|bw|isometric quads
Air squat|legs|bw|bodyweight squat quads
Jump squat|legs|bw|plyometric explosive
Jump lunge|legs|bw|plyometric explosive
Box jump|legs|bw|plyometric explosive
Broad jump|legs|bw|plyometric explosive
Skater jump|legs|bw|plyometric lateral
Weighted vest squat|legs|vest|quads
Calf raise|legs|bw|calves
Single-leg calf raise|legs|bw|calves
Calf raise, KB|legs|kb|calves
Tibialis raise|legs|bw|shins knees
Spanish squat|legs|band|quads knees
Band squat|legs|band|quads
Back squat|legs|gym|barbell quads
Front squat barbell|legs|gym|quads
Leg press|legs|gym|machine quads
Leg extension|legs|gym|machine quads
Kettlebell swing|hinge|kb|swing glutes hamstrings kettlebell lendítés
Single-arm KB swing|hinge|kb|swing glutes grip
Double KB swing|hinge|kb|swing glutes
American swing|hinge|kb|overhead swing
KB deadlift|hinge|kb|deadlift hamstrings glutes
KB suitcase deadlift|hinge|kb|deadlift core grip
KB single-leg RDL|hinge|kb|romanian deadlift hamstrings balance
KB RDL|hinge|kb|romanian deadlift hamstrings
KB clean|hinge|kb|explosive
KB clean and press|hinge|kb|explosive overhead full body
KB snatch|hinge|kb|explosive overhead conditioning
KB high pull hinge|hinge|kb|explosive
KB good morning|hinge|kb|hamstrings low back
Banded deadlift|hinge|band|deadlift glutes hamstrings
Band pull-through|hinge|band|glutes hamstrings
Band good morning|hinge|band|hamstrings
Hip thrust|hinge|bw|glutes bridge
Hip thrust with baby|hinge|baby|glutes bridge
Hip thrust, KB|hinge|kb|glutes bridge
Single-leg hip thrust|hinge|bw|glutes bridge
Glute bridge|hinge|bw|glutes
Single-leg glute bridge|hinge|bw|glutes
Nordic curl|hinge|bw|hamstrings eccentric
Sliding leg curl|hinge|bw|hamstrings towel
Back extension|hinge|bw|low back superman
Reverse hyper on table|hinge|bw|glutes low back
Frog pump|hinge|bw|glutes
Deadlift barbell|hinge|gym|hamstrings glutes back
Romanian deadlift barbell|hinge|gym|hamstrings
Leg curl machine|hinge|gym|hamstrings
Ab wheel rollout|core|wheel|abs rollout
Ab wheel from feet|core|wheel|abs advanced
Plank|core|bw|abs
Side plank|core|bw|obliques
Copenhagen plank|core|bw|adductors obliques
Hollow body hold|core|bw|abs gymnastics
Hollow rock|core|bw|abs
Arch hold|core|bw|superman low back
Dead bug|core|bw|abs anti extension
Bird dog|core|bw|low back stability
Dragon flag|core|bw|abs advanced bioneer
Dragon flag negative|core|bw|abs eccentric
Hanging knee raise|core|bar|abs
Hanging leg raise|core|bar|abs
Toes to bar|core|bar|abs crossfit
L-sit|core|bw|abs hip flexors
Ring L-sit|core|rings|abs
V-up|core|bw|abs
Sit-up|core|bw|abs
Crunch|core|bw|abs
Russian twist|core|kb|obliques
Pallof press|core|band|anti rotation obliques
Band woodchop|core|band|obliques rotation
KB windmill|core|kb|obliques shoulders
KB around the world|core|kb|core grip
KB figure 8|core|kb|core grip
KB halo|core|kb|shoulders core
Suitcase carry|core|kb|carry obliques grip
Farmer carry|core|kb|carry grip traps
Rack carry|core|kb|carry core
Overhead carry|core|kb|waiter walk shoulders
Bear crawl|core|bw|crawl shoulders
Mountain climber|core|bw|conditioning abs
Plank with baby on back|core|baby|abs
Burpee|cardio|bw|conditioning full body
Burpee pull-up|cardio|bar|conditioning
Jumping jack|cardio|bw|conditioning
Speed rope|cardio|rope|jump rope skipping ugrálókötél
Double unders|cardio|rope|jump rope
Run|cardio|bw|running løb futás
Stroller run|cardio|other|thule urban glide barnevogn
Stroller walk|cardio|other|walk barnevogn
Carrier walk|cardio|baby|baby carrier rucking
Rucking|cardio|vest|weighted walk
Hill sprints|cardio|bw|sprint hills
Stair climbing|cardio|bw|stairs
Cycling|cardio|other|bike cykel
Swimming|cardio|other|swim pool svømning
Rowing machine|cardio|gym|row erg
Assault bike|cardio|gym|air bike
Elliptical|cardio|gym|cross trainer
Boxing|cardio|other|bag pads
Shadow boxing|cardio|bw|boxing conditioning
KB complex|cardio|kb|conditioning full body
Couch stretch|mobility|bw|hip flexors quads
90/90 hip switch|mobility|bw|hips
Deep squat hold|mobility|bw|hips ankles
World's greatest stretch|mobility|bw|hips thoracic
Cat-cow|mobility|bw|spine
Thoracic rotation|mobility|bw|upper back
Hamstring stretch|mobility|bw|hamstrings
Pigeon stretch|mobility|bw|glutes hips
Shoulder dislocates|mobility|band|shoulders pass through
Jefferson curl|mobility|kb|spine hamstrings
Foam rolling|mobility|other|recovery
Yoga|mobility|other|flexibility
`;
const EXERCISES = EX_RAW.trim().split("\n").map(l => { const [n, g, e, a] = l.split("|"); return { n, g, e, a: a || "" }; });
const EQUIP_NAMES = { bw: "bodyweight", kb: "kettlebell", db: "dumbbell", band: "band", bar: "pull-up bar", rings: "rings", vest: "vest", baby: "baby", rope: "rope", wheel: "ab wheel", gym: "gym", other: "other" };
const norm = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9æøå ]+/g, " ");
function searchExercises(q, extra = []) {
  const tokens = norm(q).split(/\s+/).filter(Boolean);
  const all = [...extra, ...EXERCISES];
  if (!tokens.length) return [];
  return all.map(x => {
    const name = norm(x.n), hay = `${name} ${norm(x.a)} ${x.g} ${x.e} ${norm(EQUIP_NAMES[x.e] || "")}`;
    const words = hay.split(/\s+/);
    if (!tokens.every(t => words.some(w => w.startsWith(t)) || hay.includes(t))) return null;
    let score = 0;
    if (name.startsWith(norm(q).trim())) score += 50;
    tokens.forEach(t => { if (name.split(" ").some(w => w.startsWith(t))) score += 10; });
    score -= name.length / 20;
    if (x.e === "gym") score -= 5;
    return { x, score };
  }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 15).map(r => r.x);
}
