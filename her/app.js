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
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const today = () => iso(new Date());
const day = d => S.days[d] ||= { snacks: 0, minis: 0, arms: false, slots: {} };
function toast(msg, ms = 2200) { const t = $("#toast"); t.innerHTML = msg; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), ms); }
const split = s => { const [n, rx] = s.split("|"); return { n, rx }; };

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
  if (fresh.length) { S.badges.push(...fresh.map(b => b.id)); save(); setTimeout(() => toast(`🏅 New badge: ${fresh.map(b => b.label).join(", ")}`, 3500), 900); }
}

// ---- Suggestion: one clear next step ------------------------------------------
function suggestion() {
  const g = S.settings.goals, c = weekCounts(weekStart()), d = today(), y = iso(addDays(new Date(), -1));
  const ranToday = S.runLog.some(r => r.date === d), ranYesterday = S.runLog.some(r => r.date === y), homeToday = S.homeLog.some(h => h.date === d);
  const daysLeft = 7 - ((new Date().getDay() + 6) % 7);
  if (ranToday && homeToday) return ["You've done it all today 🎉", "Anything more is a bonus. Rest is training too."];
  if (!ranToday && !ranYesterday && c.runs < g.runs && S.runIdx < RUNS.length) return [`Run ${S.runIdx + 1} of ${RUNS.length}`, "Best pick today – your legs had a day off from running."];
  if (!homeToday && c.home < g.home) return [`Home session ${S.homeNext}`, `${HOME[S.homeNext].title} – about 15–20 min.`];
  if (c.runs < g.runs && daysLeft <= g.runs - c.runs + 1 && !ranToday) return [`Run ${S.runIdx + 1}`, "A short one keeps the week on track."];
  if ((S.days[d]?.snacks || 0) < 2) return ["Office snacks", "Two quick squat breaks and today counts."];
  return ["Bonus round", "Arms finisher or a 2-minute version – only if you feel like it."];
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
      <div><i style="background:var(--run)"></i>Runs ${c.runs}/${g.runs}</div>
      <div><i style="background:var(--home)"></i>Home sessions ${c.home}/${g.home}</div>
      <div><i style="background:var(--snack)"></i>Snacks ${c.snacks}/${g.snacks}</div>
      <div class="muted small">This week</div></div></div></div>
    <div class="card pick"><div class="muted small">Today's pick</div><div class="big">${esc(pickT)}</div><div class="muted small">${esc(pickS)}</div></div>`;

  // Snacks
  const snack = SNACKS[(new Date().getDate()) % SNACKS.length];
  h += `<div class="card snack"><div class="row between"><h2>Office snack</h2><span class="muted small">${D.snacks || 0} today</span></div>
    <div class="big" style="margin:8px 0">${esc(snack)}</div>
    <div class="row wrap"><button class="snack" data-act="snack">Done +1</button>${D.snacks ? `<button data-act="snack-undo">Undo</button>` : ""}
    <button class="link" data-act="mini" data-where="office">No time? ${esc(MINI.office.split(":")[0])}</button></div>
    <div class="muted small">${D.minis ? `2-minute versions today: ${D.minis}` : "Any time you're up anyway – toilet, kettle, printer."}</div></div>`;

  // Run
  const ranToday = S.runLog.find(r => r.date === d);
  if (S.runIdx < RUNS.length || ranToday) {
    const r = ranToday ? RUNS[ranToday.n - 1] : RUNS[S.runIdx];
    const next = RUN_MILESTONES.find(([n]) => n > S.runIdx);
    h += `<div class="card run"><div class="row between"><h2>Run ${r.n} of ${RUNS.length}</h2><span class="muted small">${next ? `${next[0] - S.runIdx} to “${next[1]}”` : ""}</span></div>
      <div class="big" style="margin:8px 0">${esc(r.d)}</div>
      <div class="muted small">${esc(RUN_TIPS[r.n % RUN_TIPS.length])}</div>
      ${ranToday ? `<div class="done-note" style="margin-top:10px">Done today ✓ (${ranToday.feel === "hard" ? "you'll repeat it next time" : ranToday.feel})</div><button class="link" data-act="run-undo">Undo</button>`
        : `<div class="muted small" style="margin-top:10px">How did it feel?</div><div class="feel">
          <button class="run" data-run="easy">Easy</button><button class="run" data-run="just right">Just right</button><button data-run="hard">Too hard</button></div>`}</div>`;
  } else h += `<div class="card run"><h2>You can run 5K 🎉</h2><div class="muted small">Keep 2–3 easy runs a week – ask for the next goal (faster 5K or 10K).</div></div>`;

  // Home
  const homeToday = S.homeLog.find(x => x.date === d);
  const type = homeToday ? homeToday.type : S.homeNext, L = level(), lvlDone = S.homeLog.length % SESSIONS_PER_LEVEL;
  h += `<div class="card home"><div class="row between"><h2>Home ${type} · ${esc(HOME[type].title)}</h2><span class="muted small">Level ${L} · ${esc(LEVEL_NAMES[L - 1])}</span></div>
    ${L < 4 ? `<div class="muted small" style="margin:6px 0 4px">${lvlDone}/${SESSIONS_PER_LEVEL} sessions to level ${L + 1}</div><div class="bar"><i style="width:${lvlDone / SESSIONS_PER_LEVEL * 100}%;background:var(--home)"></i></div>` : ""}
    <h3>Warm-up</h3><div class="small">${esc(WARMUP)}</div><h3>Exercises · 🔀 swaps for another you like</h3>`;
  for (const slot of HOME[type].slots) {
    const opts = SLOTS[slot].L[L - 1], idx = pickFor(slot, L), o = split(opts[idx]), fav = S.favs.includes(o.n), done = !!D.slots[slot];
    h += `<div class="slot ${done ? "done" : ""}"><input type="checkbox" data-slot="${slot}" ${done ? "checked" : ""}>
      <div class="grow"><div class="tag">${esc(SLOTS[slot].title)} · ${esc(SLOTS[slot].focus)}</div><div class="name">${esc(o.n)}</div><div class="muted small">${esc(o.rx)}</div></div>
      <button class="icon" data-fav="${esc(o.n)}" aria-label="Favourite">${fav ? "♥" : "♡"}</button><button class="icon" data-swap="${slot}" aria-label="Swap">🔀</button></div>`;
  }
  const arms = ARMS[L - 1].map(split);
  h += `<h3>Arms – only if there's time · 2 rounds</h3><div class="slot ${D.arms ? "done" : ""}"><input type="checkbox" data-arms ${D.arms ? "checked" : ""}>
      <div class="grow small">${arms.map(a => `${esc(a.n)} × ${esc(a.rx)}`).join("<br>")}</div></div>
    <div class="muted small" style="margin:8px 0">${esc(NECK_NOTE)}</div>
    ${homeToday ? `<div class="done-note">Session done today ✓</div><button class="link" data-act="home-undo">Undo</button>`
      : `<div class="row wrap"><button class="home" data-act="home">Session done</button><button class="link" data-act="mini" data-where="home">No time? ${esc(MINI.home.split(":")[0])}</button></div>`}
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
  let h = `<div class="card run"><h2>Road to 5K</h2><div class="muted small" style="margin:4px 0 10px">${S.runIdx}/${RUNS.length} runs · longest non-stop: ${bestCont()} min</div>
    <div class="bar"><i style="width:${pct}%;background:var(--run)"></i></div>
    <table style="margin-top:12px">${RUN_MILESTONES.map(([n, l]) => `<tr><td>${n <= S.runIdx ? "✅" : "○"} ${esc(l)}</td><td class="center muted">run ${n}</td></tr>`).join("")}</table></div></div>
  <div class="card home"><h2>Strength</h2><div class="muted small" style="margin-top:4px">Level ${L} of 4 · ${esc(LEVEL_NAMES[L - 1])} · ${S.homeLog.length} home sessions</div>
    <div class="small" style="margin-top:6px">Levels add load to the same favourite movements – that's what keeps glutes and quads growing once bodyweight gets easy.</div></div>`;
  h += `<div class="card"><h2>Last 8 weeks</h2><table><tr><th>Week of</th><th class="center">Runs</th><th class="center">Home</th><th class="center">Snacks</th></tr>`;
  for (let i = 0; i < 8; i++) {
    const ws = addDays(weekStart(), -7 * i), c = weekCounts(ws);
    const cell = (v, t) => `<td class="center">${v >= t ? "●" : v || "–"}</td>`;
    h += `<tr><td>${ws.getDate()}/${ws.getMonth() + 1}</td>${cell(c.runs, g.runs)}${cell(c.home, g.home)}${cell(c.snacks, g.snacks)}</tr>`;
  }
  h += `</table><div class="muted small" style="margin-top:6px">● = goal reached</div></div>`;
  h += `<div class="card"><h2>Badges</h2><div class="badges" style="margin-top:10px">${BADGES.map(b => `<div class="badge ${S.badges.includes(b.id) ? "on" : ""}">${S.badges.includes(b.id) ? "🏅 " : ""}${esc(b.label)}</div>`).join("")}</div></div>`;
  return h;
}

function viewSettings() {
  const s = S.settings;
  return `<div class="card"><label class="field"><span>Your name</span><input type="text" data-set="name" value="${esc(s.name)}"></label>
    <h3>Weekly goals</h3>
    <label class="field"><span>Runs per week</span><input type="number" data-goal="runs" value="${s.goals.runs}"></label>
    <label class="field"><span>Home sessions per week</span><input type="number" data-goal="home" value="${s.goals.home}"></label>
    <label class="field"><span>Office snacks per week</span><input type="number" data-goal="snacks" value="${s.goals.snacks}"></label></div>
  <div class="card"><h2>Fine-tune</h2>
    <div class="row between" style="margin-top:8px"><span>Run session</span><span class="row"><button data-runadj="-1">−</button><b>${S.runIdx + 1}</b><button data-runadj="1">+</button></span></div>
    <div class="muted small">Already running a bit? Skip ahead to a session you can do comfortably.</div></div>
  <div class="card"><h2>Backup</h2><div class="muted small">Everything lives on this phone only.</div>
    <div class="row wrap" style="margin-top:8px"><button data-act="export">Export</button><button data-act="import">Import</button><input type="file" id="imp" accept="application/json" hidden></div></div>`;
}

function render() {
  document.querySelectorAll(".tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
  const name = S.settings.name;
  $("#hdr-title").textContent = tab === "today" ? (name ? `Hi ${name}` : "Hi!") : tab === "progress" ? "Progress" : "Setup";
  $("#hdr-sub").textContent = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  $("#streak").textContent = `🔥 ${streak()}`;
  $("#xp").textContent = `⭐ ${xp()}`;
  $("#view").innerHTML = { today: viewToday, progress: viewProgress, settings: viewSettings }[tab]();
  bind();
}

// ---- Events ------------------------------------------------------------------------
const CHEERS = ["Nice!", "That counts!", "Look at you go", "Another one ✓", "Glutes say thanks"];
const cheer = () => CHEERS[Math.floor(Math.random() * CHEERS.length)];
function bind() {
  const d = today(), D = day(d);
  const act = (fn, msg) => { fn(); save(); checkBadges(); render(); if (msg) toast(msg); };
  document.querySelectorAll("[data-act]").forEach(b => b.onclick = () => {
    const a = b.dataset.act;
    if (a === "snack") act(() => D.snacks = (D.snacks || 0) + 1, `${cheer()} +${XP.snack} ⭐`);
    if (a === "snack-undo") act(() => D.snacks = Math.max(0, (D.snacks || 0) - 1));
    if (a === "mini") act(() => D.minis = (D.minis || 0) + 1, `${MINI[b.dataset.where]}<br>Done = today counts ✓`);
    if (a === "home") act(() => { S.homeLog.push({ date: d, type: S.homeNext, level: level() }); S.homeNext = S.homeNext === "A" ? "B" : "A"; },
      S.homeLog.length % SESSIONS_PER_LEVEL === SESSIONS_PER_LEVEL - 1 && level() < 4 ? `Level up! 🎉 Level ${level() + 1}` : `Session done – +${XP.home} ⭐`);
    if (a === "home-undo") act(() => { const i = S.homeLog.findIndex(x => x.date === d); if (i >= 0) { S.homeNext = S.homeLog[i].type; S.homeLog.splice(i, 1); } });
    if (a === "run-undo") act(() => { const i = S.runLog.findIndex(x => x.date === d); if (i >= 0) { const r = S.runLog.splice(i, 1)[0]; if (r.feel !== "hard") S.runIdx = Math.max(0, S.runIdx - 1); } });
    if (a === "export") { const u = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: "application/json" })); const l = document.createElement("a"); l.href = u; l.download = `move-backup-${d}.json`; l.click(); }
    if (a === "import") $("#imp").click();
  });
  document.querySelectorAll("[data-run]").forEach(b => b.onclick = () => act(() => {
    const feel = b.dataset.run; S.runLog.push({ date: d, n: S.runIdx + 1, feel });
    if (feel !== "hard") S.runIdx = Math.min(RUNS.length, S.runIdx + 1);
  }, b.dataset.run === "hard" ? "Logged. Next time: the same run again – that's how it gets easy." : `Run done! +${XP.run} ⭐`));
  document.querySelectorAll("[data-slot]").forEach(i => i.onchange = () => act(() => D.slots[i.dataset.slot] = i.checked));
  document.querySelectorAll("[data-arms]").forEach(i => i.onchange = () => act(() => D.arms = i.checked, i.checked ? "Arms too! 💪" : null));
  document.querySelectorAll("[data-swap]").forEach(b => b.onclick = () => act(() => { const s = b.dataset.swap, L = level(); S.picks[`${s}:${L}`] = (pickFor(s, L) + 1) % 3; }));
  document.querySelectorAll("[data-fav]").forEach(b => b.onclick = () => act(() => { const n = b.dataset.fav; S.favs = S.favs.includes(n) ? S.favs.filter(x => x !== n) : [...S.favs, n]; }));
  document.querySelectorAll("[data-set]").forEach(i => i.onchange = () => { S.settings[i.dataset.set] = i.value.trim(); save(); toast("Saved"); });
  document.querySelectorAll("[data-goal]").forEach(i => i.onchange = () => { S.settings.goals[i.dataset.goal] = Math.max(1, +i.value || 1); save(); toast("Saved"); });
  document.querySelectorAll("[data-runadj]").forEach(b => b.onclick = () => act(() => S.runIdx = Math.max(0, Math.min(RUNS.length - 1, S.runIdx + +b.dataset.runadj))));
  const imp = $("#imp"); if (imp) imp.onchange = async () => { try { S = { ...structuredClone(DEFAULTS), ...JSON.parse(await imp.files[0].text()) }; save(); render(); toast("Imported"); } catch { toast("Not a valid backup"); } };
}
document.querySelectorAll(".tabs button").forEach(b => b.onclick = () => { tab = b.dataset.tab; render(); window.scrollTo(0, 0); });
render();
