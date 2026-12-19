// "Move" – her app. Everything stays in this browser (localStorage).
const KEY = "move:v1";
const DEFAULTS = {
  settings: { name: "", goals: { runs: 3, home: 2, snacks: 8 } },
  runIdx: 0, runLog: [], homeLog: [], homeNext: "A", picks: {}, favs: [], days: {}, badges: [],
};
let S = load(), tab = "today";

function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); return s ? { ...structuredClone(DEFAULTS), ...s, settings: { ...DEFAULTS.settings, ...s.settings, goals: { ...DEFAULTS.settings.goals, ...(s.settings || {}).goals } } } : structuredClone(DEFAULTS); }
  catch { return structuredClone(DEFAULTS); }
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} if (typeof gh !== "undefined") gh.schedule(); }
// Automatisk backup til det private GitHub-repo (training-data/move.json)
var gh = GHBackup({
  path: "move.json", tokenSlot: "move:ghtoken", label: "Move",
  snapshot: () => S,
  restore: data => { S = { ...structuredClone(DEFAULTS), ...data, settings: { ...DEFAULTS.settings, ...data.settings, goals: { ...DEFAULTS.settings.goals, ...(data.settings || {}).goals } } }; save(); render(); toast("Dine data er hentet fra backuppen 🎉"); },
  hasLocalData: () => S.runLog.length > 0 || S.homeLog.length > 0 || Object.values(S.days).some(v => v.snacks || v.minis || v.arms),
  onChange: () => { const el = document.querySelector("#bk-status"); if (el) el.textContent = backupStatusText(); },
});
function backupStatusText() {
  const m = gh.status();
  if (!gh.token()) return "Ikke sat op – indsæt koden nedenfor.";
  if (m.error) return `Sidste forsøg fejlede (${m.error}). Prøver igen automatisk.`;
  return m.at ? `Sidste backup: ${new Date(m.at).toLocaleString("da-DK")}` : "Venter på første ændring.";
}
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const today = () => iso(new Date());
const day = d => S.days[d] ||= { snacks: 0, minis: 0, arms: false, slots: {} };
function toast(msg, ms = 2200) { const t = $("#toast"); t.innerHTML = msg; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), ms); }
const split = s => { const [n, rx, q] = s.split("|"); return { n, rx, q }; };
const howTo = q => q ? `<a class="how" href="https://www.youtube.com/results?search_query=${encodeURIComponent(q + " how to")}" target="_blank" rel="noopener">▶ Se hvordan</a>` : "";

// ---- Derived --------------------------------------------------------------------
function weekStart(d = new Date()) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); return addDays(x, -((x.getDay() + 6) % 7)); }
function weekCounts(ws) {
  const from = iso(ws), to = iso(addDays(ws, 7));
  const inW = d => d >= from && d < to;
  let snacks = 0;
  for (const [d, v] of Object.entries(S.days)) if (inW(d)) snacks += (v.snacks || 0) + (v.minis || 0);
  return { runs: S.runLog.filter(r => inW(r.date)).length, home: S.homeLog.filter(h => inW(h.date)).length, snacks };
}
function activeOn(d) { const v = S.days[d]; return (v && (v.snacks || v.minis || v.arms)) || S.runLog.some(r => r.date === d) || S.homeLog.some(h => h.date === d); }
// Streak: consecutive active days, with one rest day per 7 days allowed. Today not counted against you until it's over.
function streak() {
  let n = 0, lastMiss = -99, d = new Date();
  if (!activeOn(iso(d))) d = addDays(d, -1);
  for (let i = 0; i < 400; i++, d = addDays(d, -1)) {
    if (activeOn(iso(d))) { n++; continue; }
    if (n === 0 || i - lastMiss < 7) break;
    lastMiss = i;
  }
  return n;
}
const level = () => Math.min(4, 1 + Math.floor(S.homeLog.length / SESSIONS_PER_LEVEL));
const xp = () => S.runLog.length * XP.run + S.homeLog.length * XP.home
  + Object.values(S.days).reduce((s, v) => s + (v.snacks || 0) * XP.snack + (v.minis || 0) * XP.mini + (v.arms ? XP.arms : 0), 0);
const bestCont = () => S.runLog.filter(r => r.feel !== "hard").reduce((m, r) => Math.max(m, RUNS[r.n - 1]?.cont || 0), 0);
function ringsWeeks() {
  const g = S.settings.goals; let n = 0;
  for (let i = 0; i < 30; i++) { const c = weekCounts(addDays(weekStart(), -7 * i)); if (c.runs >= g.runs && c.home >= g.home && c.snacks >= g.snacks) n++; }
  return n;
}
function checkBadges() {
  const st = { totalActs: S.runLog.length + S.homeLog.length + Object.values(S.days).reduce((s, v) => s + (v.snacks || 0) + (v.minis || 0), 0),
    runIdx: S.runIdx, bestCont: bestCont(), level: level(), weekSnacks: weekCounts(weekStart()).snacks, streak: streak(), ringsWeeks: ringsWeeks() };
  const fresh = BADGES.filter(b => !S.badges.includes(b.id) && b.test(st));
  if (fresh.length) { S.badges.push(...fresh.map(b => b.id)); save(); setTimeout(() => toast(`🏅 Nyt badge: ${fresh.map(b => b.label).join(", ")}`, 3500), 900); }
}

// ---- Suggestion: one clear next step ------------------------------------------
function suggestion() {
  const g = S.settings.goals, c = weekCounts(weekStart()), d = today(), y = iso(addDays(new Date(), -1));
  const ranToday = S.runLog.some(r => r.date === d), ranYesterday = S.runLog.some(r => r.date === y), homeToday = S.homeLog.some(h => h.date === d);
  const daysLeft = 7 - ((new Date().getDay() + 6) % 7);
  if (ranToday && homeToday) return ["Du har klaret det hele i dag 🎉", "Alt ekstra er bonus. Hvile er også træning."];
  if (!ranToday && !ranYesterday && c.runs < g.runs && S.runIdx < RUNS.length) return [`Løbetur ${S.runIdx + 1} af ${RUNS.length}`, "Det bedste valg i dag – dine ben har haft en løbefri dag."];
  if (!homeToday && c.home < g.home) return [`Hjemmetræning ${S.homeNext}`, `${HOME[S.homeNext].title} – ca. 15–20 min.`];
  if (c.runs < g.runs && daysLeft <= g.runs - c.runs + 1 && !ranToday) return [`Løbetur ${S.runIdx + 1}`, "En kort tur holder ugen på sporet."];
  if ((S.days[d]?.snacks || 0) < 2) return ["Kontor-snacks", "To hurtige squat-pauser, så tæller dagen."];
  return ["Bonusrunde", "Arme til sidst eller en 2-minutters version – kun hvis du har lyst."];
}

// ---- Views -------------------------------------------------------------------------
function ringsSvg(c, g) {
  const rings = [["runs", "var(--run)", 46], ["home", "var(--home)", 34], ["snacks", "var(--snack)", 22]];
  return `<svg viewBox="0 0 110 110" width="110" height="110">${rings.map(([k, col, r]) => {
    const C = 2 * Math.PI * r, f = Math.min(1, c[k] / g[k]);
    return `<circle cx="55" cy="55" r="${r}" fill="none" stroke="var(--soft)" stroke-width="9"/>
      <circle cx="55" cy="55" r="${r}" fill="none" stroke="${col}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(C * f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 55 55)"/>`;
  }).join("")}</svg>`;
}

function viewToday() {
  const d = today(), D = day(d), g = S.settings.goals, c = weekCounts(weekStart());
  const [pickT, pickS] = suggestion();
  let h = `<div class="card"><div class="rings">${ringsSvg(c, g)}<div class="legend">
      <div><i style="background:var(--run)"></i>Løbeture ${c.runs}/${g.runs}</div>
      <div><i style="background:var(--home)"></i>Hjemmetræning ${c.home}/${g.home}</div>
      <div><i style="background:var(--snack)"></i>Snacks ${c.snacks}/${g.snacks}</div>
      <div class="muted small">Denne uge</div></div></div></div>
    <div class="card pick"><div class="muted small">Dagens forslag</div><div class="big">${esc(pickT)}</div><div class="muted small">${esc(pickS)}</div></div>`;

  // Snacks
  const snack = SNACKS[(new Date().getDate()) % SNACKS.length];
  h += `<div class="card snack"><div class="row between"><h2>Kontor-snack</h2><span class="muted small">${D.snacks || 0} i dag</span></div>
    <div class="big" style="margin:8px 0">${esc(snack)}</div>
    <div class="row wrap"><button class="snack" data-act="snack">Klaret +1</button>${D.snacks ? `<button data-act="snack-undo">Fortryd</button>` : ""}
    <button class="link" data-act="mini" data-where="office">Ingen tid? ${esc(MINI.office.split(":")[0])}</button></div>
    <div class="muted small">${D.minis ? `2-minutters versioner i dag: ${D.minis}` : "Hver gang du alligevel rejser dig – toilet, kaffe, printer."}</div></div>`;

  // Run
  const ranToday = S.runLog.find(r => r.date === d);
  if (S.runIdx < RUNS.length || ranToday) {
    const r = ranToday ? RUNS[ranToday.n - 1] : RUNS[S.runIdx];
    const next = RUN_MILESTONES.find(([n]) => n > S.runIdx);
    h += `<div class="card run"><div class="row between"><h2>Løbetur ${r.n} af ${RUNS.length}</h2><span class="muted small">${next ? `${next[0] - S.runIdx} til “${next[1]}”` : ""}</span></div>
      <div class="big" style="margin:8px 0">${esc(r.d)}</div>
      <div class="muted small">${esc(RUN_TIPS[r.n % RUN_TIPS.length])}</div>
      ${ranToday ? `<div class="done-note" style="margin-top:10px">Klaret i dag ✓ (${ranToday.feel === "hard" ? "du gentager den næste gang" : FEEL[ranToday.feel]})</div><button class="link" data-act="run-undo">Fortryd</button>`
        : `<div class="muted small" style="margin-top:10px">Hvordan føltes det?</div><div class="feel">
          <button class="run" data-run="easy">Let</button><button class="run" data-run="just right">Tilpas</button><button data-run="hard">For hårdt</button></div>
          <button class="link" data-run="too-easy">Alt for let? Spring en tur frem</button>`}</div>`;
  } else h += `<div class="card run"><h2>Du kan løbe 5 km 🎉</h2><div class="muted small">Hold 2–3 rolige ture om ugen – og find det næste mål (hurtigere 5 km eller 10 km).</div></div>`;

  // Home
  const homeToday = S.homeLog.find(x => x.date === d);
  const type = homeToday ? homeToday.type : S.homeNext, L = level(), lvlDone = S.homeLog.length % SESSIONS_PER_LEVEL;
  h += `<div class="card home"><div class="row between"><h2>Hjemme ${type} · ${esc(HOME[type].title)}</h2><span class="muted small">Niveau ${L} · ${esc(LEVEL_NAMES[L - 1])}</span></div>
    ${L < 4 ? `<div class="muted small" style="margin:6px 0 4px">${lvlDone}/${SESSIONS_PER_LEVEL} træninger til niveau ${L + 1}</div><div class="bar"><i style="width:${lvlDone / SESSIONS_PER_LEVEL * 100}%;background:var(--home)"></i></div>` : ""}
    <h3>Opvarmning</h3><div class="small">${esc(WARMUP)}</div><h3>Øvelser · 🔀 bytter til en anden, du kan lide</h3>`;
  for (const slot of HOME[type].slots) {
    const opts = SLOTS[slot].L[L - 1], idx = pickFor(slot, L), o = split(opts[idx]), fav = S.favs.includes(o.n), done = !!D.slots[slot];
    h += `<div class="slot ${done ? "done" : ""}"><input type="checkbox" data-slot="${slot}" ${done ? "checked" : ""}>
      <div class="grow"><div class="tag">${esc(SLOTS[slot].title)} · ${esc(SLOTS[slot].focus)}</div><div class="name">${esc(o.n)}</div><div class="muted small">${esc(o.rx)} ${howTo(o.q)}</div></div>
      <button class="icon" data-fav="${esc(o.n)}" aria-label="Favorit">${fav ? "♥" : "♡"}</button><button class="icon" data-swap="${slot}" aria-label="Byt">🔀</button></div>`;
  }
  const arms = ARMS[L - 1].map(split);
  h += `<h3>Arme – kun hvis der er tid · 2 runder</h3><div class="slot ${D.arms ? "done" : ""}"><input type="checkbox" data-arms ${D.arms ? "checked" : ""}>
      <div class="grow small">${arms.map(a => `${esc(a.n)} × ${esc(a.rx)} ${howTo(a.q)}`).join("<br>")}</div></div>
    <div class="muted small" style="margin:8px 0">${esc(NECK_NOTE)}</div>
    ${homeToday ? `<div class="done-note">Træning klaret i dag ✓</div><button class="link" data-act="home-undo">Fortryd</button>`
      : `<div class="row wrap"><button class="home" data-act="home">Træning klaret</button><button class="link" data-act="mini" data-where="home">Ingen tid? ${esc(MINI.home.split(":")[0])}</button></div>`}
  </div>`;
  return h;
}
function pickFor(slot, L) {
  const k = `${slot}:${L}`;
  if (S.picks[k] != null) return S.picks[k];
  const opts = SLOTS[slot].L[L - 1].map(split), f = opts.findIndex(o => S.favs.includes(o.n));
  return f >= 0 ? f : 0;
}

function viewProgress() {
  const pct = S.runIdx / RUNS.length * 100, L = level(), g = S.settings.goals;
  let h = `<div class="card run"><h2>Vejen til 5 km</h2><div class="muted small" style="margin:4px 0 10px">${S.runIdx}/${RUNS.length} løbeture · længst uden stop: ${bestCont()} min</div>
    <div class="bar"><i style="width:${pct}%;background:var(--run)"></i></div>
    <table style="margin-top:12px">${RUN_MILESTONES.map(([n, l]) => `<tr><td>${n <= S.runIdx ? "✅" : "○"} ${esc(l)}</td><td class="center muted">tur ${n}</td></tr>`).join("")}</table></div></div>
  <div class="card home"><h2>Styrke</h2><div class="muted small" style="margin-top:4px">Niveau ${L} af 4 · ${esc(LEVEL_NAMES[L - 1])} · ${S.homeLog.length} hjemmetræninger</div>
    <div class="small" style="margin-top:6px">Hvert niveau lægger vægt på de samme yndlingsøvelser – det er det, der får baller og forlår til at fortsætte med at vokse, når kropsvægt bliver for let.</div></div>`;
  h += `<div class="card"><h2>Seneste 8 uger</h2><table><tr><th>Uge fra</th><th class="center">Løb</th><th class="center">Hjemme</th><th class="center">Snacks</th></tr>`;
  for (let i = 0; i < 8; i++) {
    const ws = addDays(weekStart(), -7 * i), c = weekCounts(ws);
    const cell = (v, t) => `<td class="center">${v >= t ? "●" : v || "–"}</td>`;
    h += `<tr><td>${ws.getDate()}/${ws.getMonth() + 1}</td>${cell(c.runs, g.runs)}${cell(c.home, g.home)}${cell(c.snacks, g.snacks)}</tr>`;
  }
  h += `</table><div class="muted small" style="margin-top:6px">● = mål nået</div></div>`;
  h += `<div class="card"><h2>Badges</h2><div class="badges" style="margin-top:10px">${BADGES.map(b => `<div class="badge ${S.badges.includes(b.id) ? "on" : ""}">${S.badges.includes(b.id) ? "🏅 " : ""}${esc(b.label)}</div>`).join("")}</div></div>`;
  return h;
}

function viewSettings() {
  const s = S.settings;
  return `<div class="card"><label class="field"><span>Dit navn</span><input type="text" data-set="name" value="${esc(s.name)}"></label>
    <h3>Ugentlige mål</h3>
    <label class="field"><span>Løbeture pr. uge</span><input type="number" data-goal="runs" value="${s.goals.runs}"></label>
    <label class="field"><span>Hjemmetræninger pr. uge</span><input type="number" data-goal="home" value="${s.goals.home}"></label>
    <label class="field"><span>Kontor-snacks pr. uge</span><input type="number" data-goal="snacks" value="${s.goals.snacks}"></label></div>
  <div class="card"><h2>Finjustering</h2>
    <div class="row between" style="margin-top:8px"><span>Løbetur nr.</span><span class="row"><button data-runadj="-1">−</button><b>${S.runIdx + 1}</b><button data-runadj="1">+</button></span></div>
    <div class="muted small">Løber du allerede lidt? Spring frem til en tur, du klarer komfortabelt.</div></div>
  <div class="card"><h2>Automatisk backup</h2><div class="muted small">Alt du logger, gemmes automatisk et sikkert sted. Mister telefonen sine data, skal du bare indsætte koden igen – så kommer alt tilbage af sig selv.</div>
    <label class="field"><span>Backup-kode (fra Gergő)</span><input type="password" data-ghtoken value="${esc(gh.token())}" autocomplete="off"></label>
    <div class="muted small" id="bk-status">${esc(backupStatusText())}</div></div>
  <div class="card"><h2>Notifikationer</h2>
    <div class="muted small">Kræver backup-koden. Tidspunkterne kan være op til ca. 20 min forsinkede.</div>
    <div class="row wrap" style="margin:8px 0"><button class="primary" data-act="push">Slå notifikationer til</button><span class="muted small" id="push-status"></span></div>
    ${prefsRows(notifyPrefs("move", S.settings.notify), { morning: ["Dagens forslag", "hver dag"], midday: ["Kontor-snack-skub", "hverdage, kun hvis du ikke har bevæget dig"], evening: ["Streak-påmindelse", "kun hvis dagen ikke tæller endnu"] })}</div>
  <div class="card"><h2>Manuel eksport</h2><div class="muted small">Ikke nødvendig med automatisk backup.</div>
    <div class="row wrap" style="margin-top:8px"><button data-act="export">Eksportér</button><button data-act="import">Importér</button><input type="file" id="imp" accept="application/json" hidden></div></div>
  <div class="muted small" style="text-align:center;padding:8px 0 16px">Move v${typeof APP_VERSION !== "undefined" ? APP_VERSION : "?"}</div>`;
}

function render() {
  document.querySelectorAll(".tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
  const name = S.settings.name;
  $("#hdr-title").textContent = tab === "today" ? (name ? `Hej ${name}` : "Hej!") : tab === "progress" ? "Fremskridt" : "Indstillinger";
  $("#hdr-sub").textContent = new Date().toLocaleDateString("da-DK", { weekday: "long", day: "numeric", month: "long" });
  $("#streak").textContent = `🔥 ${streak()}`;
  $("#xp").textContent = `⭐ ${xp()}`;
  $("#view").innerHTML = { today: viewToday, progress: viewProgress, settings: viewSettings }[tab]();
  bind();
}

const PUSH_DA = { "open the app from the Home Screen first": "åbn appen fra startskærmen først", "set up the backup token first": "indsæt backup-koden først",
  "permission not given": "tilladelsen blev ikke givet", "not supported on this device": "virker ikke på denne enhed", "could not save the subscription": "kunne ikke gemme", "notifications aren't switched on yet": "kommer snart" };
async function showPushState() {
  const el = document.querySelector("#push-status"); if (!el) return;
  const st = await pushState();
  el.textContent = { on: "Slået til ✓", off: "Slået fra", denied: "Blokeret i telefonens indstillinger", unsupported: "Virker ikke her", "not-ready": "Kommer snart" }[st] || st;
}

// ---- Events ------------------------------------------------------------------------
const CHEERS = ["Godt gået!", "Det tæller!", "Se dig lige", "En mere ✓", "Ballerne siger tak"];
const FEEL = { easy: "let", "just right": "tilpas", hard: "for hårdt", "too-easy": "alt for let" };
const cheer = () => CHEERS[Math.floor(Math.random() * CHEERS.length)];
function bind() {
  const d = today(), D = day(d);
  const act = (fn, msg) => { fn(); save(); checkBadges(); render(); if (msg) toast(msg); };
  document.querySelectorAll("[data-act]").forEach(b => b.onclick = () => {
    const a = b.dataset.act;
    if (a === "snack") act(() => D.snacks = (D.snacks || 0) + 1, `${cheer()} +${XP.snack} ⭐`);
    if (a === "snack-undo") act(() => D.snacks = Math.max(0, (D.snacks || 0) - 1));
    if (a === "mini") act(() => D.minis = (D.minis || 0) + 1, `${MINI[b.dataset.where]}<br>Klaret = dagen tæller ✓`);
    if (a === "home") act(() => { S.homeLog.push({ date: d, type: S.homeNext, level: level() }); S.homeNext = S.homeNext === "A" ? "B" : "A"; },
      S.homeLog.length % SESSIONS_PER_LEVEL === SESSIONS_PER_LEVEL - 1 && level() < 4 ? `Nyt niveau! 🎉 Niveau ${level() + 1}` : `Træning klaret – +${XP.home} ⭐`);
    if (a === "home-undo") act(() => { const i = S.homeLog.findIndex(x => x.date === d); if (i >= 0) { S.homeNext = S.homeLog[i].type; S.homeLog.splice(i, 1); } });
    if (a === "run-undo") act(() => { const i = S.runLog.findIndex(x => x.date === d); if (i >= 0) { const r = S.runLog.splice(i, 1)[0]; if (r.feel !== "hard") S.runIdx = Math.max(0, S.runIdx - (r.feel === "too-easy" ? 2 : 1)); } });
    if (a === "export") { const u = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: "application/json" })); const l = document.createElement("a"); l.href = u; l.download = `move-backup-${d}.json`; l.click(); }
    if (a === "import") $("#imp").click();
    if (a === "push") enablePush("move", gh, S.settings.notify).then(() => { toast("Notifikationer slået til 🔔"); showPushState(); }).catch(e => toast(`Det lykkedes ikke: ${PUSH_DA[e.message] || e.message}`));
  });
  document.querySelectorAll("[data-run]").forEach(b => b.onclick = () => act(() => {
    const feel = b.dataset.run; S.runLog.push({ date: d, n: S.runIdx + 1, feel });
    if (feel !== "hard") S.runIdx = Math.min(RUNS.length, S.runIdx + (feel === "too-easy" ? 2 : 1));
  }, b.dataset.run === "hard" ? "Gemt. Næste gang: samme tur igen – sådan bliver den let." : b.dataset.run === "too-easy" ? `Løbetur klaret – næste gang springer du en tur over 🚀 +${XP.run} ⭐` : `Løbetur klaret! +${XP.run} ⭐`));
  document.querySelectorAll("[data-slot]").forEach(i => i.onchange = () => act(() => D.slots[i.dataset.slot] = i.checked));
  document.querySelectorAll("[data-arms]").forEach(i => i.onchange = () => act(() => D.arms = i.checked, i.checked ? "Også arme! 💪" : null));
  document.querySelectorAll("[data-swap]").forEach(b => b.onclick = () => act(() => { const s = b.dataset.swap, L = level(); S.picks[`${s}:${L}`] = (pickFor(s, L) + 1) % 3; }));
  document.querySelectorAll("[data-fav]").forEach(b => b.onclick = () => act(() => { const n = b.dataset.fav; S.favs = S.favs.includes(n) ? S.favs.filter(x => x !== n) : [...S.favs, n]; }));
  document.querySelectorAll("[data-set]").forEach(i => i.onchange = () => { S.settings[i.dataset.set] = i.value.trim(); save(); toast("Gemt"); });
  document.querySelectorAll("[data-goal]").forEach(i => i.onchange = () => { S.settings.goals[i.dataset.goal] = Math.max(1, +i.value || 1); save(); toast("Gemt"); });
  document.querySelectorAll("[data-runadj]").forEach(b => b.onclick = () => act(() => S.runIdx = Math.max(0, Math.min(RUNS.length - 1, S.runIdx + +b.dataset.runadj))));
  document.querySelectorAll("[data-ghtoken]").forEach(i => i.onchange = async () => { gh.setToken(i.value); toast("Gemt"); if (await gh.restoreIfEmpty()) return; gh.flush(); });
  showPushState();
  bindPrefs("move", gh, () => S.settings.notify, v => { S.settings.notify = v; save(); }, ok => toast(ok ? "Gemt 🔔" : "Gemt – gælder når notifikationer er slået til"));
  const imp = $("#imp"); if (imp) imp.onchange = async () => { try { S = { ...structuredClone(DEFAULTS), ...JSON.parse(await imp.files[0].text()) }; save(); render(); toast("Importeret"); } catch { toast("Ikke en gyldig backup"); } };
}
document.querySelectorAll(".tabs button").forEach(b => b.onclick = () => { tab = b.dataset.tab; render(); window.scrollTo(0, 0); });
try { navigator.storage?.persist?.(); } catch {}
render();
gh.restoreIfEmpty();
document.addEventListener("visibilitychange", () => { if (document.hidden) gh.flush(); });

// Self-update: if a newer build is deployed, reload onto it (fresh URL, so no stale HTML from the cache).
async function checkForUpdate(versionUrl) {
  try {
    if (typeof APP_BUILD === "undefined" || APP_BUILD === "dev") return;
    const t = await (await fetch(`${versionUrl}?t=${Date.now()}`, { cache: "no-store" })).text();
    const latest = (t.match(/APP_BUILD = "([^"]+)"/) || [])[1];
    if (latest && latest !== APP_BUILD) { try { save(); } catch {} location.replace(location.pathname + "?b=" + latest); }
  } catch {}
}
checkForUpdate("../version.js");
document.addEventListener("visibilitychange", () => { if (!document.hidden) checkForUpdate("../version.js"); });
