// Barsel training – app. Data stays in this browser (localStorage). intervals.icu is read with your own API key.
const KEY = "barsel:v1";
const DEFAULTS = {
  settings: { start: "2027-01-04", athleteId: "0", apiKey: "", proxy: "", kcalTarget: 1000,
    eq: { rings: false, kb16: false, vest: false } },
  days: {}, customEx: [], tests: { w1: {}, w15: {} }, cache: { wellness: [], activities: [], fetchedAt: null },
};
let S = load();
let tab = "today";
let viewDate = new Date();

// Migrations for stored data shapes. Each runs once per day entry and is safe to repeat.
function migrate(st) {
  for (const [dIso, D] of Object.entries(st.days || {})) {
    // v1.1: the combined "legSets" small session became two counters (split squat / hip thrust) or "mobility" on lower days
    if (D.small && D.small.legSets != null) {
      const lower = /^lower/.test(dayPlan(new Date(dIso + "T12:00:00"), st.settings.start, st.settings.eq).goType || "");
      if (lower) D.small.mobility ??= D.small.legSets;
      else { D.small.legSplit ??= D.small.legSets; D.small.legThrust ??= D.small.legSets; }
      delete D.small.legSets;
    }
    // v1.2: evening core changed from one tap per session to sets × reps
    if (D.small && D.small.coreSets === 1 && !D.coreV2) {
      const core = dayPlan(new Date(dIso + "T12:00:00"), st.settings.start, st.settings.eq).small.find(x => x.key === "coreSets");
      if (core) D.small.coreSets = core.target;
      D.coreV2 = true;
    }
  }
  return st;
}
function load() {
  const st = migrate(_load());
  try { st.settings.apiKey = localStorage.getItem("barsel:apikey") || st.settings.apiKey || ""; } catch {}
  return st;
}
function _load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (!s) return structuredClone(DEFAULTS);
    return { ...structuredClone(DEFAULTS), ...s, settings: { ...DEFAULTS.settings, ...s.settings, eq: { ...DEFAULTS.settings.eq, ...(s.settings || {}).eq } } };
  } catch { return structuredClone(DEFAULTS); }
}
// The API key lives in its own slot so a full cache can never wipe it.
const KEY_SLOT = "barsel:apikey";
function save() {
  try { localStorage.setItem(KEY_SLOT, S.settings.apiKey || ""); } catch {}
  const { apiKey, ...settings } = S.settings;
  try { localStorage.setItem(KEY, JSON.stringify({ ...S, settings })); }
  catch {
    // Too big: drop the synced cache (it can be re-synced) and keep the logs.
    try { localStorage.setItem(KEY, JSON.stringify({ ...S, settings, cache: { wellness: [], activities: [], fetchedAt: null } })); toast("Storage full – synced data trimmed, your logs are safe"); }
    catch { toast("Could not save – storage full"); }
  }
  gh?.schedule();
}
const ACT_FIELDS = ["id", "name", "type", "start_date_local", "distance", "moving_time", "calories", "average_heartrate", "max_heartrate", "icu_hr_zone_times"];
const WELL_FIELDS = ["id", "hrv", "restingHR", "sleepSecs", "sleepScore", "vo2max", "steps", "weight"];
const pick = (o, keys) => Object.fromEntries(keys.filter(k => o[k] != null).map(k => [k, o[k]]));

const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const fmtDay = d => d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2200); }
function day(dateIso) { return S.days[dateIso] ||= { go: {}, small: {}, cardio: {}, feel: null, kcal: null, notes: "", goDone: false }; }

// Last logged value for an exercise key before a date (for "last time" hints)
function lastFor(key, beforeIso) {
  const dates = Object.keys(S.days).filter(d => d < beforeIso).sort().reverse();
  for (const d of dates) { const v = S.days[d].go?.[key]; if (v && v.some(x => x !== "" && x != null)) return { date: d, v }; }
  return null;
}

// ---- intervals.icu ---------------------------------------------------------
async function api(path, method = "GET", body, { root = false } = {}) {
  const { apiKey, proxy, athleteId } = S.settings;
  if (!apiKey) throw new Error("Add your intervals.icu API key under Setup.");
  const base = (proxy || "https://intervals.icu").replace(/\/$/, "");
  const res = await fetch(root ? `${base}/api/v1${path}` : `${base}/api/v1/athlete/${encodeURIComponent(athleteId || "0")}${path}`,
    { method, headers: { Authorization: "Basic " + btoa("API_KEY:" + apiKey), Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined });
  if (!res.ok) throw new Error(`intervals.icu answered ${res.status}`);
  return res.json();
}
async function sync(quiet = false) {
  if (sync.busy) return; sync.busy = true;
  const btn = $("#sync-btn"); btn.textContent = "…";
  try {
    const newest = iso(new Date()), oldest = iso(addDays(new Date(), -70));
    const [wellness, activities] = await Promise.all([
      api(`/wellness?oldest=${oldest}&newest=${newest}`),
      api(`/activities?oldest=${oldest}&newest=${newest}&fields=${ACT_FIELDS.join(",")}`),
    ]);
    S.cache = { wellness: wellness.map(w => pick(w, WELL_FIELDS)), activities: activities.map(a => pick(a, ACT_FIELDS)), fetchedAt: new Date().toISOString() };
    save(); if (!quiet) toast(`Synced ${activities.length} activities`); render();
    exportIntervals();
  } catch (e) {
    const cors = e instanceof TypeError;
    if (!quiet || !(e.message || "").startsWith("Add your")) toast(cors ? "Blocked by the browser – add a proxy URL under Setup" : e.message);
    console.error(e);
  } finally { btn.textContent = "Sync"; sync.busy = false; }
}

// ---- Backup to GitHub (private repo turulsen/training-data, file barsel.json) ---------------
const hasData = d => !!d && (d.goDone || Object.values(d.items || {}).some(Boolean) || Object.values(d.go || {}).some(v => (v || []).some(x => x !== "" && x != null))
  || Object.values(d.small || {}).some(Boolean) || Object.values(d.cardio || {}).some(Boolean) || d.feel || d.kcal || d.notes || (d.bonus || []).length || Object.values(d.sore || {}).some(Boolean));
const gh = GHBackup({
  path: "barsel.json", tokenSlot: "barsel:ghtoken", label: "Barsel",
  snapshot: () => { const { apiKey, ...settings } = S.settings; const since = iso(addDays(new Date(), -2));
    return { ...S, settings, cache: undefined, recentActs: (S.cache.activities || []).filter(a => (a.start_date_local || "") >= since).map(a => pick(a, ["type", "start_date_local", "moving_time"])) }; },
  restore: data => { const key = S.settings.apiKey; S = migrate({ ...structuredClone(DEFAULTS), ...data, cache: S.cache, settings: { ...DEFAULTS.settings, ...data.settings, apiKey: key } }); save(); render(); toast("Your logs were restored from the backup"); },
  hasLocalData: () => Object.values(S.days).some(hasData) || Object.values(S.tests.w1 || {}).some(v => v !== "" && v != null),
  onChange: () => { if (tab === "settings") renderBackupStatus(); },
});
function backupStatusText() {
  const m = gh.status();
  if (!gh.token()) return "Not set up – paste the token below.";
  if (m.error) return `Last attempt failed: ${m.error}. It retries automatically.`;
  return m.at ? `Last backup: ${new Date(m.at).toLocaleString("en-GB")}` : "Waiting for the first change to back up.";
}
async function showPushState() {
  const el = document.querySelector("#push-status"); if (!el) return;
  const st = await pushState();
  el.textContent = { on: "On ✓", off: "Off", denied: "Blocked in phone settings", unsupported: "Not supported here", "not-ready": "Coming soon" }[st] || st;
}
function renderBackupStatus() { const el = document.querySelector("#bk-status"); if (el) el.textContent = backupStatusText(); }

// ---- Daily intervals.icu export to the private repo (for training reviews) ---------------------
const EXPORT_ACT = ["id", "name", "type", "start_date_local", "distance", "moving_time", "elapsed_time", "average_speed", "average_heartrate", "max_heartrate",
  "average_cadence", "total_elevation_gain", "calories", "icu_training_load", "icu_hr_zone_times", "icu_intensity", "trimp"];
const EXPORT_WELL = ["id", "hrv", "restingHR", "sleepSecs", "sleepScore", "vo2max", "weight", "ctl", "atl", "rampRate", "steps"];
// Re-exports once a day, and again whenever a new activity shows up after the last export.
// Recent runs (last 7 days) also get their heart-rate / distance trace, downsampled to 10 s, for test and pacing analysis.
async function runDetail(id) {
  const out = {};
  try {
    const st = await api(`/activity/${encodeURIComponent(id)}/streams.json?types=time,heartrate,distance`, "GET", null, { root: true });
    const by = Object.fromEntries((Array.isArray(st) ? st : []).map(x => [x.type, x.data]));
    if (by.time && by.heartrate) {
      const T = [], H = [], Dd = [];
      let next = 0;
      by.time.forEach((t, i) => { if (t >= next) { T.push(t); H.push(by.heartrate[i]); Dd.push(by.distance ? Math.round(by.distance[i]) : null); next = t + 10; } });
      out.stream = { t: T, hr: H, d: Dd };
    }
  } catch (e) { out.streamError = e.message; }
  try {
    const a = await api(`/activity/${encodeURIComponent(id)}?intervals=true`, "GET", null, { root: true });
    out.laps = (a.icu_intervals || []).map(x => pick(x, ["type", "label", "distance", "moving_time", "average_heartrate", "max_heartrate", "average_speed", "start_index", "end_index"]));
  } catch (e) { out.lapsError = e.message; }
  return out;
}
async function exportIntervals() {
  if (!gh.token() || !S.settings.apiKey) return;
  const today = iso(new Date());
  const newestSynced = (S.cache.activities || []).reduce((m, a) => (a.start_date_local || "") > m ? a.start_date_local : m, "");
  if (S.exportedOn === today && newestSynced <= (S.exportedThrough || "")) return;
  try {
    const newest = today, oldest = iso(addDays(new Date(), -365));
    const [acts, well] = await Promise.all([
      api(`/activities?oldest=${oldest}&newest=${newest}&fields=${EXPORT_ACT.join(",")}`),
      api(`/wellness?oldest=${oldest}&newest=${newest}`),
    ]);
    const since = iso(addDays(new Date(), -7)), details = {};
    for (const a of acts.filter(a => /run/i.test(a.type || "") && (a.start_date_local || "") >= since).slice(0, 8)) details[a.id] = await runDetail(a.id);
    const ok = await gh.putFile("intervals.json", { exportedAt: new Date().toISOString(), from: oldest, to: newest,
      activities: acts.map(a => pick(a, EXPORT_ACT)), wellness: well.map(w => pick(w, EXPORT_WELL)), details }, `intervals.icu export ${today}`);
    if (ok) { S.exportedOn = today; S.exportedThrough = newestSynced; save(); }
  } catch (e) { console.error("export failed", e); }
}

// ---- Derived data -----------------------------------------------------------
function wellnessOn(dIso) { return S.cache.wellness.find(w => w.id === dIso); }
function readiness(dIso) {
  const today = wellnessOn(dIso);
  const prev = S.cache.wellness.filter(w => w.id < dIso).sort((a, b) => a.id < b.id ? 1 : -1).slice(0, 7);
  const avg = k => { const v = prev.map(w => w[k]).filter(x => x != null); return v.length >= 3 ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  if (!today) return null;
  const hrvAvg = avg("hrv"), rhrAvg = avg("restingHR");
  let level = "ok", why = [];
  if (today.hrv != null && hrvAvg && today.hrv < hrvAvg * 0.9) { level = "bad"; why.push(`HRV ${Math.round(today.hrv)} vs 7-day ${Math.round(hrvAvg)}`); }
  if (today.restingHR != null && rhrAvg && today.restingHR > rhrAvg + 5) { level = level === "bad" ? "bad" : "warn"; why.push(`resting HR ${today.restingHR} vs ${Math.round(rhrAvg)}`); }
  if (today.sleepSecs != null && today.sleepSecs < 5.5 * 3600) { level = level === "bad" ? "bad" : "warn"; why.push(`sleep ${(today.sleepSecs / 3600).toFixed(1)} h`); }
  return { level, why, today, hrvAvg, rhrAvg };
}
// Skip tracking: an exercise counts as done if ticked, if numbers were entered, or if the whole session was ticked done.
function itemDone(D, it) {
  if (!D) return false;
  if (D.goDone || D.items?.[it.id]) return true;
  return (it.log === "rounds" || it.log === "sets") && (D.go?.[it.key] || []).some(x => x !== "" && x != null);
}
// Planned vs done sets per muscle group – GO, small sessions, catch-ups and bonus – with a per-exercise breakdown.
// Covers the 7 days before endIso (endIso itself excluded).
function balance(endIso) {
  const out = Object.fromEntries(Object.keys(GROUPS).map(g => [g, { planned: 0, done: 0, bonus: 0, ex: {} }]));
  const add = (g, name, planned, done, bonus = 0) => {
    const o = out[g]; if (!o) return;
    o.planned += planned; o.done += done; o.bonus += bonus;
    const e = o.ex[name] ||= { planned: 0, done: 0, bonus: 0 };
    e.planned += planned; e.done += done; e.bonus += bonus;
  };
  const end = new Date(endIso + "T12:00:00");
  for (let i = 1; i <= 7; i++) {
    const d = addDays(end, -i), dIso = iso(d);
    const p = dayPlan(d, S.settings.start, S.settings.eq), D = S.days[dIso];   // pre-start days count too, against the preview week
    for (const b of p.go?.blocks || []) for (const it of b.items) {
      if (it.mg) add(it.mg, it.ex.split(" (")[0], it.sets, itemDone(D, it) ? it.sets : 0);
    }
    for (const sm of p.small) {
      const planned = sm.target / sm.step, done = Math.floor((D?.small?.[sm.key] || 0) / sm.step);   // extra sets beyond the plan count too
      for (const g of sm.mg) add(g, sm.title.split(" · ")[0] + " (small)", planned, done);
    }
    for (const [k, v] of Object.entries(D?.small || {})) if (k.startsWith("catch_") && v) add(k.slice(6), "Catch-up sets", 0, v);
    for (const bx of D?.bonus || []) if (GROUPS[bx.g]) add(bx.g, bx.n, 0, 0, bx.sets || 1);
  }
  for (const o of Object.values(out)) o.total = o.done + o.bonus;
  return out;
}
const ratio = v => v.planned ? v.total / v.planned : 1;
// Groups under 70% that today's GO doesn't already train, each with the exercise skipped most.
function behindGroups(dIso, p) {
  if (p.preStart) return [];
  const b = balance(dIso), trainedToday = new Set((p.go?.blocks || []).flatMap(bl => bl.items.map(i => i.mg))), sore = soreByGroup(dIso);
  return Object.entries(b).filter(([g, v]) => v.planned >= 4 && ratio(v) < 0.7 && !trainedToday.has(g) && (sore[g] || 0) < 2)
    .sort((x, y) => ratio(x[1]) - ratio(y[1])).slice(0, 2)
    .map(([g, v]) => {
      const worst = Object.entries(v.ex).filter(([, e]) => e.planned).sort((x, y) => (y[1].planned - y[1].done - y[1].bonus) - (x[1].planned - x[1].done - x[1].bonus))[0];
      return { g, focus: worst ? worst[0].replace(" (small)", "") : null };
    });
}

// Soreness: 0 none, 1 mild, 2 sore, 3 very sore. Each region maps to a muscle group.
const SORE = [["chest", "Chest", "push"], ["shoulders", "Shoulders", "push"], ["triceps", "Triceps", "push"], ["back", "Back / lats", "pull"],
  ["biceps", "Biceps", "pull"], ["quads", "Quads", "legs"], ["calves", "Calves", "legs"], ["glutes", "Glutes / hams", "hinge"],
  ["lowback", "Low back", "hinge"], ["abs", "Abs", "core"]];
const SORE_LABEL = ["none", "mild", "sore", "very"];
function soreByGroup(dIso) {
  const sore = S.days[dIso]?.sore || {}, out = {};
  for (const [k, , g] of SORE) out[g] = Math.max(out[g] || 0, sore[k] || 0);
  return out;
}

// ---- Minimum day + streak -----------------------------------------------------------------
// A day counts when: GO session done, OR any run, OR 2 small-session sets + a walk of 20+ min.
// Synced Garmin walks/runs count automatically. One missed day per 7 is forgiven.
function dayStatus(dIso) {
  const D = S.days[dIso] || {}, p = dayPlan(new Date(dIso + "T12:00:00"), S.settings.start, S.settings.eq), acts = actsOn(dIso);
  let sets = 0;
  for (const sm of p.small) sets += Math.floor((D.small?.[sm.key] || 0) / sm.step);
  for (const [k, v] of Object.entries(D.small || {})) if (k.startsWith("catch_")) sets += v || 0;
  sets += (D.bonus || []).filter(b => b.g !== "cardio" && b.g !== "mobility").reduce((a, b) => a + (b.sets || 1), 0);
  const ticked = kind => p.cardio.some((c, i) => c.kind === kind && D.cardio?.[i]);
  const ranSynced = acts.some(a => /run/i.test(a.type || "")), walkedSynced = acts.some(a => /walk|hike/i.test(a.type || "") && (a.moving_time || 0) >= 1200);
  const go = !!D.goDone;
  const run = ticked("run") || ranSynced, walk = ticked("walk") || walkedSynced;
  return { go, run, walk, sets, met: go || run || (sets >= 2 && walk) };
}
function streak() {
  let n = 0, lastMiss = -99, d = new Date();
  if (!dayStatus(iso(d)).met) d = addDays(d, -1);
  for (let i = 0; i < 400; i++, d = addDays(d, -1)) {
    if (dayStatus(iso(d)).met) { n++; continue; }
    if (n === 0 || i - lastMiss < 7) break;
    lastMiss = i;
  }
  return n;
}

// ---- Shoe test: numb feet after ~5 km (shoe pressure on the top of the foot) ----------------
// One setup at a time, added on top of the previous one. 2 numb-free runs on a setup = solved;
// 2 runs still numb (same or later) = add the next measure. After the last step: see a sports physio.
const SHOE_STEPS = [
  { t: "Window lacing + heel lock", how: "Skip the 1–2 eyelet pairs over the spot that presses (highest point of the instep), lace on above it. Heel lock (runner's loop) at the top eyelets so the heel stays put and stones stay out.", q: "window lacing heel lock running shoes" },
  { t: "+ elastic laces with a lock", how: "Same lacing pattern, elastic laces – they give as the feet swell during the run.", q: "elastic lock laces running" },
  { t: "+ thinner socks", how: "Thin running socks – thick socks take up more room once the feet swell.", q: "" },
  { t: "+ short trail gaiter", how: "Only if loose lacing still lets stones in – the gaiter keeps them out regardless of lacing.", q: "trail running gaiter" },
];
function shoeState() {
  let step = 0, ok = 0, bad = 0, solved = false;
  const runs = Object.entries(S.days).filter(([, D]) => D.shoe && D.shoe.res).sort(([a], [b]) => a < b ? -1 : 1);
  for (const [, D] of runs) {
    if (solved || D.shoe.step !== step) continue;
    if (D.shoe.res === "none") { ok++; bad = 0; if (ok >= 2) solved = true; }
    else { bad++; ok = 0; if (bad >= 2) { step++; bad = 0; } }
  }
  return { step, solved, physio: step >= SHOE_STEPS.length, runs: runs.length };
}

function actsOn(dIso) { return S.cache.activities.filter(a => (a.start_date_local || "").slice(0, 10) === dIso); }
function weekStart(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); const wd = (x.getDay() + 6) % 7; return addDays(x, -wd); }
function isRun(a) { return /run/i.test(a.type || ""); }

// ---- Views ------------------------------------------------------------------
function render() {
  document.querySelectorAll(".tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
  const p = dayPlan(viewDate, S.settings.start, S.settings.eq);
  const stk = streak();
  $("#hdr-week").textContent = (p.preStart ? `Starts ${S.settings.start} · preview week 1` : p.done ? "Block finished" : `Week ${p.week} / 15 · ${p.phase}`) + (stk ? ` · 🔥 ${stk}` : "");
  $("#hdr-title").textContent = { today: fmtDay(viewDate), week: "This week", data: "Data", tests: "Tests", settings: "Setup" }[tab];
  $("#view").innerHTML = { today: viewToday, week: viewWeek, data: viewData, tests: viewTests, settings: viewSettings }[tab](p);
  bind();
}

function viewToday(p) {
  const dIso = iso(viewDate), D = day(dIso), r = readiness(dIso);
  const acts = actsOn(dIso), kcalActs = acts.reduce((s, a) => s + (a.calories || 0), 0);
  const kcal = D.kcal ?? null, target = S.settings.kcalTarget;
  let h = `<div class="row between"><button data-nav="-1">‹ Prev</button>${dIso !== iso(new Date()) ? '<button data-nav="0">Today</button>' : ""}<button data-nav="1">Next ›</button></div>`;
  const ds = dayStatus(dIso), mark = b => b ? "✓" : "○";
  h += `<div class="card ${ds.met ? "go" : ""}"><div class="row between"><h2>Minimum day</h2><span class="pill ${ds.met ? "ok" : ""}">${ds.met ? "MET" : "not yet"}</span></div>
    <div class="muted small">On a bad day, this is enough – it keeps the streak and the habit.</div>
    <div class="small mono" style="margin-top:6px">${mark(ds.sets >= 2)} 2 small-session sets (${Math.min(ds.sets, 2)}/2) + ${mark(ds.walk)} walk 20+ min</div>
    <div class="small mono">or ${mark(ds.run)} any run · or ${mark(ds.go)} GO session</div>
    <div class="muted small">Synced Garmin walks and runs count automatically. One missed day per week doesn't break the streak.</div></div>`;
  if (p.deload) h += `<div class="card notice">Deload week. Fewer rounds, no finishers, shorter intervals. Let the fatigue go.</div>`;

  // Readiness
  if (r) {
    const label = { ok: "Go as planned", warn: "Go, but cap effort – skip the finisher", bad: "Swap GO for small sessions + Z2" }[r.level];
    h += `<div class="card"><div class="row between"><h2>Readiness</h2><span class="pill ${r.level}">${r.level.toUpperCase()}</span></div>
      <div>${label}</div><div class="muted small">${r.why.join(" · ") || "HRV, resting HR and sleep in normal range"}</div>
      <div class="muted small mono">HRV ${r.today.hrv ?? "–"} · RHR ${r.today.restingHR ?? "–"} · sleep ${r.today.sleepSecs ? (r.today.sleepSecs / 3600).toFixed(1) + " h" : "–"}</div></div>`;
  } else h += `<div class="card muted small">No wellness data for this day yet – tap Sync after your watch has synced.</div>`;

  // Soreness
  const sore = D.sore || {}, anySore = Object.values(sore).some(v => v > 0);
  h += `<details class="card" ${anySore ? "open" : ""}><summary class="row between"><h2 style="margin:0">Soreness</h2><span class="pill ${anySore ? "warn" : ""}">${anySore ? SORE.filter(([k]) => sore[k]).map(([k, l]) => `${l} ${sore[k]}`).join(" · ") : "tap to mark"}</span></summary>
    <div class="muted small" style="margin:6px 0">From earlier workouts. 2 = sore: the plan trims those exercises. 3 = very sore: they're swapped for light movement. Sore groups get no catch-up sets.</div>
    ${SORE.map(([k, l]) => `<div class="row between sore-row"><span>${l}</span><div class="row seg">${[0, 1, 2, 3].map(n => `<button data-sore="${k}" data-v="${n}" class="${(sore[k] || 0) === n ? "on s" + n : ""}">${SORE_LABEL[n]}</button>`).join("")}</div></div>`).join("")}
  </details>`;

  // GO
  if (p.go) {
    h += `<div class="card go"><div class="row between"><h2>GO · ${esc(p.go.title)}</h2><span class="pill">30 min · cot nap</span></div>`;
    const sg = soreByGroup(dIso), hit = [...new Set(p.go.blocks.flatMap(b => b.items.map(i => i.mg)).filter(g => g && sg[g] >= 2))];
    if (hit.length) h += `<div class="notice small" style="margin:8px 0">${hit.map(g => sg[g] >= 3
      ? `<b>${GROUPS[g]} very sore:</b> swap those exercises for 2 easy sets of the same movement (about 40% effort) plus 5 min mobility. Recovery isn't done yet.`
      : `<b>${GROUPS[g]} sore:</b> drop the last round of those exercises and stop 2–3 reps short of max.`).join("<br>")}</div>`;
    for (const b of p.go.blocks) {
      h += `<h3>${esc(b.name)}</h3>`;
      for (const it of b.items) {
        h += `<div class="ex"><label class="check"><input type="checkbox" data-item="${it.id}" ${itemDone(D, it) ? "checked" : ""}><div><div class="name">${esc(it.ex)}</div>${it.rx ? `<div class="rx">${esc(it.rx)}</div>` : ""}</div></label>`;
        if (it.log === "rounds" || it.log === "sets") {
          const vals = D.go[it.key] || [], last = lastFor(it.key, dIso);
          if (last) h += `<div class="prev">last ${last.date.slice(5)}: ${last.v.filter(x => x !== "").join(" / ")}</div>`;
          h += `<div class="inputs">${Array.from({ length: it.n }, (_, i) => `<input type="number" inputmode="numeric" placeholder="${it.log === "rounds" ? "R" : "S"}${i + 1}" data-go="${it.key}" data-i="${i}" value="${esc(vals[i] ?? "")}">`).join("")}</div>`;
        }
        if (it.log === "test") {
          const wk = p.week >= 15 ? "w15" : "w1";
          h += `<div class="inputs"><input type="number" inputmode="numeric" data-test="${wk}:${it.key}" value="${esc(S.tests[wk][it.key] ?? "")}" placeholder="reps"></div>`;
        }
        h += `</div>`;
      }
    }
    h += `<label class="check" style="margin-top:10px"><input type="checkbox" data-godone ${D.goDone ? "checked" : ""}><span>Session done</span></label></div>`;
  }

  // Cardio
  p.cardio.forEach((c, i) => {
    h += `<div class="card"><label class="check"><input type="checkbox" data-cardio="${i}" ${D.cardio[i] ? "checked" : ""}>
      <div><h2 style="margin:0">${esc(c.title)}</h2><div class="muted small">${esc(c.rx)}</div></div></label></div>`;
  });

  // Shoe test – on days with a run, until it's solved
  const shoe = shoeState(), hasRun = p.cardio.some(c => c.kind === "run");
  if (hasRun && !shoe.solved && S.settings.shoeTest !== false) {
    const today = D.shoe, stepNow = today?.step ?? shoe.step;
    if (shoe.physio && !today) h += `<div class="card notice"><h2>Shoe test</h2><div class="small">All lacing and sock steps tried and the numbness still comes back. Time for a sports physiotherapist – bring this: numb after ~5 km, gone instantly with shoes off, loose laces help.</div></div>`;
    else {
      const setup = SHOE_STEPS.slice(0, stepNow + 1);
      h += `<div class="card"><div class="row between"><h2>Shoe test · numb feet</h2><span class="pill">step ${stepNow + 1}/${SHOE_STEPS.length}</span></div>
        <div class="small" style="margin-top:4px"><b>Run in:</b> ${setup.map(x => esc(x.t)).join(" ")}</div>
        <div class="muted small">${esc(SHOE_STEPS[stepNow].how)} ${SHOE_STEPS[stepNow].q ? `<a href="https://www.youtube.com/results?search_query=${encodeURIComponent(SHOE_STEPS[stepNow].q)}" target="_blank" rel="noopener">▶ how</a>` : ""}</div>
        ${today ? `<div class="small" style="margin-top:8px">Logged: <b>${{ none: "no numbness", later: "numb, but later than usual", same: "numb as always" }[today.res]}</b>${today.km ? ` · from ~${today.km} km` : ""} <button class="ghost small" data-shoe="undo">undo</button></div>`
          : `<div class="muted small" style="margin-top:8px">After the run – did your feet go numb?</div>
          <div class="row wrap" style="margin-top:6px"><button data-shoe="none">No</button><button data-shoe="later">Later than usual</button><button data-shoe="same">Same as always</button>
          <input type="number" inputmode="decimal" id="shoe-km" placeholder="from km" style="width:90px"></div>`}
        <div class="muted small" style="margin-top:6px">2 numb-free runs = solved. 2 runs still numb = the next measure is added.</div></div>`;
    }
  }

  // Small sessions
  const behind = behindGroups(dIso, p);
  h += `<div class="card"><h2>Small sessions · baby awake</h2>`;
  if (behind.length) h += `<div class="muted small">Behind over the last 7 days: ${behind.map(b => GROUPS[b.g]).join(", ")}. Catch-up added below – only the gap, not the full missed volume.</div>`;
  let lastGroup = null;
  for (const s of [...p.small, ...behind.map(b => catchUp(b.g, p.week, b.focus))]) {
    const v = D.small[s.key] || 0, pct = Math.min(100, Math.round(v / s.target * 100));
    if (s.group && s.group !== lastGroup) h += `<h3>${esc(s.group)}</h3>`;
    lastGroup = s.group || null;
    h += `<div class="ex ${s.group ? "in-group" : ""}"><div class="row between"><div><div class="name">${esc(s.title)}${s.key.startsWith("catch_") ? ' <span class="pill warn">catch-up</span>' : ""}</div><div class="rx">${esc(s.rx)}</div></div>
      <div class="row"><button class="big" data-small="${s.key}" data-step="-${s.step}">−</button><span class="mono" style="min-width:56px;text-align:center">${v}/${s.target}</span><button class="big" data-small="${s.key}" data-step="${s.step}">+</button></div></div>
      <div class="bar"><i style="width:${pct}%"></i></div></div>`;
  }
  h += `</div>`;

  // kcal + activities
  const shown = kcal ?? null, pct = shown ? Math.min(100, Math.round(shown / target * 100)) : 0;
  h += `<div class="card"><div class="row between"><h2>Active kcal</h2><span class="pill">target ${target}</span></div>
    <div class="muted small">Copy Garmin's daily "active calories" in the evening. Treat it as a guide – wrist estimates are often 20–40% off.</div>
    <div class="row" style="margin-top:8px"><input type="number" inputmode="numeric" data-kcal value="${esc(shown ?? "")}" placeholder="Garmin active kcal"></div>
    <div class="bar"><i style="width:${pct}%"></i></div>
    ${acts.length ? `<table style="margin-top:10px"><tr><th>Synced activity</th><th class="num">min</th><th class="num">avg HR</th><th class="num">kcal</th></tr>${acts.map(a => `<tr><td>${esc(a.name || a.type)}</td><td class="num">${Math.round((a.moving_time || 0) / 60)}</td><td class="num">${a.average_heartrate ? Math.round(a.average_heartrate) : "–"}</td><td class="num">${a.calories ?? "–"}</td></tr>`).join("")}</table><div class="muted small mono">workouts: ${kcalActs} kcal</div>` : ""}
  </div>`;

  // Feel + notes
  h += `<div class="card"><h2>Feel</h2><div class="row feel">${[1, 2, 3, 4, 5].map(n => `<button data-feel="${n}" class="${D.feel === n ? "on" : ""}">${n}</button>`).join("")}</div>
    <textarea data-notes rows="3" placeholder="Notes – sleep, niggles, what the baby did to your plan" style="margin-top:8px">${esc(D.notes)}</textarea></div>`;

  // Bonus
  const bonus = D.bonus || [];
  h += `<div class="card"><h2>Bonus training</h2><div class="muted small">Anything extra, outside the plan. Strength sets count in muscle balance; cardio and mobility are logged only.</div>
    <input type="search" id="bx-q" placeholder="Search ${EXERCISES.length} exercises – name, muscle, equipment" autocomplete="off" style="margin-top:8px">
    <div id="bx-res"></div><div id="bx-form"></div>
    ${bonus.length ? `<table style="margin-top:10px">${bonus.map((b, i) => `<tr><td>${esc(b.n)} <span class="pill">${b.g}</span></td>
      <td class="num">${b.sets || 1} × ${b.reps ?? "–"}${b.g === "cardio" || b.g === "mobility" ? " min" : ""}${b.kg != null ? ` @ ${b.kg} kg` : ""}</td>
      <td class="num"><button class="ghost" data-bxdel="${i}" aria-label="Remove">×</button></td></tr>`).join("")}</table>` : ""}
  </div>`;
  return h;
}

function viewWeek() {
  const ws = weekStart(viewDate);
  let h = `<div class="row between"><button data-wk="-7">‹ Prev week</button><button data-wk="7">Next week ›</button></div><div class="card daylist">`;
  let km = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDays(ws, i), dIso = iso(d), p = dayPlan(d, S.settings.start, S.settings.eq), D = S.days[dIso] || {};
    const runs = actsOn(dIso).filter(isRun); km += runs.reduce((s, a) => s + (a.distance || 0) / 1000, 0);
    const items = [p.go ? p.go.title.split(" – ")[0] : null, ...p.cardio.map(c => c.title.split(" · ")[0])].filter(Boolean);
    const dots = [p.go ? !!D.goDone : null, ...p.cardio.map((_, j) => !!(D.cardio || {})[j])].filter(x => x !== null);
    h += `<div class="day ${dIso === iso(new Date()) ? "today" : ""}" data-goto="${dIso}"><div><div>${fmtDay(d)}</div><div class="muted small">${esc(items.join(" · "))}</div></div>
      <div class="dots">${dots.map(x => `<i class="${x ? "on" : ""}"></i>`).join("")}</div></div>`;
  }
  h += `</div><div class="card"><div class="row between"><span>Run km this week (synced)</span><span class="mono">${km.toFixed(1)}</span></div></div>`;
  const bal = balance(iso(addDays(new Date(), 1)));
  h += `<div class="card"><h2>Muscle balance · last 7 days</h2><div class="muted small">Sets done vs planned – GO, small sessions, catch-ups and bonus. Under 70% adds catch-up sets, focused on the exercise you skipped most. Tap a group for the breakdown.</div>`;
  for (const [g, v] of Object.entries(bal)) {
    const pct = v.planned ? Math.round(v.total / v.planned * 100) : 0;
    h += `<details class="ex"><summary><div class="row between"><span>${GROUPS[g]}</span><span class="mono small">${Math.round(v.done)}${v.bonus ? ` + ${v.bonus} bonus` : ""} / ${Math.round(v.planned)} · ${v.planned ? pct + "%" : "–"}</span></div>
      <div class="bar"><i style="width:${Math.min(100, pct)}%;background:${pct < 70 ? "var(--warn)" : "var(--acc)"}"></i></div></summary>
      <table style="margin-top:6px">${Object.entries(v.ex).sort((a, b) => (b[1].planned - b[1].done) - (a[1].planned - a[1].done)).map(([n, e]) =>
        `<tr><td>${esc(n)}</td><td class="num">${e.planned ? `${Math.round(e.done)}/${Math.round(e.planned)}` : `+${e.bonus || e.done}`}</td></tr>`).join("")}</table></details>`;
  }
  return h + `</div>`;
}

function barChart(values, labels, color = "var(--acc)") {
  const W = 320, H = 120, max = Math.max(1, ...values), bw = W / values.length;
  return `<svg viewBox="0 -14 ${W} ${H + 30}" width="100%">${values.map((v, i) => {
    const h = v / max * H; return `<rect x="${i * bw + 3}" y="${H - h}" width="${bw - 6}" height="${h}" rx="3" fill="${color}"/>
    <text x="${i * bw + bw / 2}" y="${H + 12}" text-anchor="middle">${labels[i]}</text>${v ? `<text x="${i * bw + bw / 2}" y="${H - h - 3}" text-anchor="middle">${Math.round(v)}</text>` : ""}`;
  }).join("")}</svg>`;
}
function lineChart(points) {
  const W = 320, H = 100, v = points.map(p => p.v); if (v.length < 2) return `<div class="muted small">Not enough data yet.</div>`;
  const mn = Math.min(...v), mx = Math.max(...v), sx = W / (v.length - 1), sy = mx === mn ? 1 : H / (mx - mn);
  const d = v.map((y, i) => `${i ? "L" : "M"}${(i * sx).toFixed(1)},${(H - (y - mn) * sy).toFixed(1)}`).join("");
  return `<svg viewBox="-4 -14 ${W + 8} ${H + 30}" width="100%"><path d="${d}" fill="none" stroke="var(--acc)" stroke-width="2"/>
    <text x="0" y="${H + 14}">${points[0].d.slice(5)}</text><text x="${W}" y="${H + 14}" text-anchor="end">${points.at(-1).d.slice(5)}</text>
    <text x="${W}" y="-1" text-anchor="end">${Math.round(mx)}</text><text x="${W}" y="${H}" text-anchor="end">${Math.round(mn)}</text></svg>`;
}

function viewData() {
  const c = S.cache;
  if (!c.fetchedAt) return `<div class="card">No data yet. Add your intervals.icu API key under Setup, then tap Sync.</div>`;
  // weekly run km, last 8 weeks
  const ws0 = weekStart(new Date()), weeks = [];
  for (let i = 7; i >= 0; i--) weeks.push(addDays(ws0, -7 * i));
  const km = weeks.map(w => c.activities.filter(a => { const d = new Date((a.start_date_local || "").slice(0, 10) + "T00:00:00"); return isRun(a) && d >= w && d < addDays(w, 7); })
    .reduce((s, a) => s + (a.distance || 0) / 1000, 0));
  // zone time this week (all activities)
  const zt = [0, 0, 0, 0, 0];
  c.activities.filter(a => new Date((a.start_date_local || "").slice(0, 10) + "T00:00:00") >= ws0)
    .forEach(a => (a.icu_hr_zone_times || []).slice(0, 5).forEach((s, i) => zt[i] += s || 0));
  const totalZ = zt.reduce((a, b) => a + b, 0);
  const hrv = c.wellness.filter(w => w.hrv != null).sort((a, b) => a.id < b.id ? -1 : 1).slice(-28).map(w => ({ d: w.id, v: w.hrv }));
  const rhr = c.wellness.filter(w => w.restingHR != null).sort((a, b) => a.id < b.id ? -1 : 1).slice(-28).map(w => ({ d: w.id, v: w.restingHR }));
  const vo2 = c.wellness.filter(w => w.vo2max != null).sort((a, b) => a.id < b.id ? -1 : 1).at(-1);
  return `
    <div class="card"><h2>Run km per week</h2>${barChart(km, weeks.map(w => `${w.getDate()}/${w.getMonth() + 1}`))}</div>
    <div class="card"><h2>HR zones this week</h2>${totalZ ? barChart(zt.map(s => s / 60), ["Z1", "Z2", "Z3", "Z4", "Z5"]) +
      `<div class="muted small">${Math.round(zt[2] / totalZ * 100)}% of time in Z3 (grey zone). Keep it low.</div>` : `<div class="muted small">No zone data this week.</div>`}</div>
    <div class="card"><h2>HRV · 28 days</h2>${lineChart(hrv)}</div>
    <div class="card"><h2>Resting HR · 28 days</h2>${lineChart(rhr)}</div>
    ${vo2 ? `<div class="card row between"><span>Latest VO2max (Garmin)</span><span class="mono">${vo2.vo2max}</span></div>` : ""}
    <div class="muted small" style="padding:4px 4px 16px">Last sync ${new Date(c.fetchedAt).toLocaleString("en-GB")}</div>`;
}

function viewTests() {
  let h = `<div class="card"><div class="muted small">Week 1 and week 15. Do strength tests fresh, at the start of a GO session. 5 km solo, no stroller.</div>
    <table style="margin-top:8px"><tr><th></th><th class="num">Week 1</th><th class="num">Week 15</th><th class="num">Δ</th></tr>`;
  for (const t of TESTS) {
    const a = S.tests.w1[t.key] ?? "", b = S.tests.w15[t.key] ?? "";
    let delta = "";
    if (a !== "" && b !== "") {
      if (t.key === "run5k") { const s = x => { const [m, ss] = String(x).split(":").map(Number); return m * 60 + (ss || 0); }; const d = s(b) - s(a); delta = (d <= 0 ? "−" : "+") + Math.floor(Math.abs(d) / 60) + ":" + String(Math.abs(d) % 60).padStart(2, "0"); }
      else delta = (b - a > 0 ? "+" : "") + Math.round((b - a) * 10) / 10;
    }
    h += `<tr><td>${t.label}</td>${["w1", "w15"].map(w => `<td class="num"><input style="width:78px;text-align:right" type="${t.type}" ${t.type === "number" ? 'inputmode="decimal"' : ""} data-test="${w}:${t.key}" value="${esc(w === "w1" ? a : b)}"></td>`).join("")}<td class="num">${delta}</td></tr>`;
  }
  return h + `</table></div>`;
}

function viewSettings() {
  const s = S.settings;
  return `<div class="card">
    <label class="field"><span>Week 1 starts (Monday)</span><input type="date" data-set="start" value="${esc(s.start)}"></label>
    <label class="field"><span>Daily active kcal target</span><input type="number" data-set="kcalTarget" value="${esc(s.kcalTarget)}"></label></div>
  <div class="card"><h2>Equipment</h2>
    ${[["rings", "Gymnastic rings"], ["kb16", "2 × 16 kg kettlebells"], ["vest", "Weighted vest"]].map(([k, l]) =>
      `<label class="check" style="margin:8px 0"><input type="checkbox" data-eq="${k}" ${s.eq[k] ? "checked" : ""}><span>${l}</span></label>`).join("")}
    <div class="muted small">Sessions switch exercises automatically when you tick these.</div></div>
  <div class="card"><h2>intervals.icu</h2>
    <label class="field"><span>Athlete ID (0 = you)</span><input type="text" data-set="athleteId" value="${esc(s.athleteId)}"></label>
    <label class="field"><span>API key (Settings → Developer Settings). Stored only on this phone.</span><input type="password" data-set="apiKey" value="${esc(s.apiKey)}" autocomplete="off"></label>
    <label class="field"><span>Proxy URL (only if Sync says the browser blocked it)</span><input type="url" data-set="proxy" value="${esc(s.proxy)}" placeholder="https://your-worker.workers.dev"></label>
    <button class="primary" data-action="sync">Test sync</button></div>
  <div class="card"><h2>Automatic backup</h2>
    <div class="muted small">Your logs are saved to your private GitHub repo (training-data/barsel.json) about 30 s after each change and when you leave the app. On a new or wiped phone, paste the token and everything comes back by itself.</div>
    <label class="field"><span>GitHub token ("Barsel backup")</span><input type="password" data-ghtoken value="${esc(gh.token())}" autocomplete="off"></label>
    <div class="muted small mono" id="bk-status">${esc(backupStatusText())}</div></div>
  <div class="card"><h2>Notifications</h2>
    <div class="muted small">Needs the backup token, and on iPhone the app opened from the Home Screen. Times can be up to ~20 min late.</div>
    <div class="row wrap" style="margin:8px 0"><button class="primary" data-action="push">Turn on notifications</button><span class="muted small mono" id="push-status"></span></div>
    ${prefsRows(notifyPrefs("barsel", S.settings.notify), { morning: ["Today's plan", "every day"], midday: ["Nudge if nothing logged", "skipped once you've logged anything"], evening: ["Minimum-day nudge", "only if the minimum isn't met"] })}</div>
  <div class="card"><h2>Manual export</h2><div class="muted small">Not needed with the automatic backup – only for moving data by hand.</div>
    <div class="row wrap" style="margin-top:8px"><button data-action="export">Export JSON</button><label class="row"><button data-action="import">Import JSON</button><input type="file" accept="application/json" id="imp" hidden></label></div></div>
  <div class="muted small mono" style="text-align:center;padding:8px 0 16px">Barsel v${typeof APP_VERSION !== "undefined" ? APP_VERSION : "?"}</div>`;
}

// ---- Events -----------------------------------------------------------------
function bind() {
  const dIso = iso(viewDate), D = () => day(dIso);
  document.querySelectorAll("[data-nav]").forEach(b => b.onclick = () => { const n = +b.dataset.nav; viewDate = n === 0 ? new Date() : addDays(viewDate, n); render(); });
  document.querySelectorAll("[data-wk]").forEach(b => b.onclick = () => { viewDate = addDays(viewDate, +b.dataset.wk); render(); });
  document.querySelectorAll("[data-goto]").forEach(b => b.onclick = () => { viewDate = new Date(b.dataset.goto + "T12:00:00"); tab = "today"; render(); });
  document.querySelectorAll("[data-go]").forEach(i => { const store = () => { const d = D(); (d.go[i.dataset.go] ||= [])[+i.dataset.i] = i.value === "" ? "" : +i.value; save(); }; i.oninput = store; i.onchange = () => { store(); const cb = i.closest(".ex")?.querySelector("[data-item]"); if (cb && i.value !== "") cb.checked = true; }; });
  document.querySelectorAll("[data-item]").forEach(i => i.onchange = () => { const d = D(); d.items ||= {}; d.items[i.dataset.item] = i.checked; if (!i.checked) d.goDone = false; save(); render(); });
  document.querySelectorAll("[data-test]").forEach(i => i.onchange = () => { const [w, k] = i.dataset.test.split(":"); S.tests[w][k] = i.type === "number" && i.value !== "" ? +i.value : i.value; save(); if (tab === "tests") render(); });
  document.querySelectorAll("[data-godone]").forEach(i => i.onchange = () => { D().goDone = i.checked; save(); render(); });
  document.querySelectorAll("[data-cardio]").forEach(i => i.onchange = () => { D().cardio[i.dataset.cardio] = i.checked; save(); render(); });
  document.querySelectorAll("[data-small]").forEach(b => b.onclick = () => { const d = D(), k = b.dataset.small; d.small[k] = Math.max(0, (d.small[k] || 0) + +b.dataset.step); save(); render(); });
  document.querySelectorAll("[data-feel]").forEach(b => b.onclick = () => { D().feel = +b.dataset.feel; save(); render(); });
  document.querySelectorAll("[data-shoe]").forEach(b => b.onclick = () => {
    const d = D(), v = b.dataset.shoe;
    if (v === "undo") { delete d.shoe; save(); render(); return; }
    const before = shoeState(), km = parseFloat(document.querySelector("#shoe-km")?.value);
    d.shoe = { step: before.step, res: v, ...(isFinite(km) ? { km } : {}) };
    save(); const after = shoeState(); render();
    toast(after.solved ? "Looks solved – keep this setup 🎉" : after.step > before.step ? (after.physio ? "Every step tried – see a sports physio" : `Next run: add “${SHOE_STEPS[after.step].t.replace("+ ", "")}”`) : "Logged");
  });
  document.querySelectorAll("[data-notes]").forEach(t => t.oninput = t.onchange = () => { D().notes = t.value; save(); });
  document.querySelectorAll("[data-kcal]").forEach(i => { const store = () => { D().kcal = i.value === "" ? null : +i.value; save(); const bar = i.closest(".card")?.querySelector(".bar > i"); if (bar) bar.style.width = Math.min(100, Math.round((+i.value || 0) / S.settings.kcalTarget * 100)) + "%"; }; i.oninput = i.onchange = store; });
  document.querySelectorAll("[data-set]").forEach(i => { const store = () => { const k = i.dataset.set; S.settings[k] = k === "kcalTarget" ? +i.value : i.value.trim(); save(); }; i.oninput = store; i.onchange = () => { store(); toast("Saved"); }; });
  document.querySelectorAll("[data-eq]").forEach(i => i.onchange = () => { S.settings.eq[i.dataset.eq] = i.checked; save(); toast("Saved"); });
  document.querySelectorAll("[data-action]").forEach(b => b.onclick = () => {
    const a = b.dataset.action;
    if (a === "sync") sync();
    if (a === "push") enablePush("barsel", gh, S.settings.notify).then(() => { toast("Notifications on"); showPushState(); }).catch(e => toast(`Couldn't turn on: ${e.message}`));
    if (a === "export") { const blob = new Blob([JSON.stringify({ ...S, settings: { ...S.settings, apiKey: "" } }, null, 1)], { type: "application/json" });
      const u = URL.createObjectURL(blob), l = document.createElement("a"); l.href = u; l.download = `barsel-backup-${iso(new Date())}.json`; l.click(); URL.revokeObjectURL(u); }
    if (a === "import") $("#imp").click();
  });
  document.querySelectorAll("[data-sore]").forEach(b => b.onclick = () => { const d = D(); d.sore ||= {}; d.sore[b.dataset.sore] = +b.dataset.v; save(); render(); });
  document.querySelectorAll("[data-bxdel]").forEach(b => b.onclick = () => { D().bonus.splice(+b.dataset.bxdel, 1); save(); render(); });
  const q = $("#bx-q");
  if (q) {
    let results = [];
    const showForm = x => {
      const unit = x.g === "cardio" || x.g === "mobility" ? "min" : "reps";
      $("#bx-res").innerHTML = ""; q.value = "";
      $("#bx-form").innerHTML = `<div class="ex"><div class="name">${esc(x.n)} <span class="pill">${x.g}</span></div>
        <div class="inputs"><input id="bx-sets" type="number" inputmode="numeric" placeholder="sets" value="1"><input id="bx-reps" type="number" inputmode="numeric" placeholder="${unit}"><input id="bx-kg" type="number" inputmode="decimal" placeholder="kg"><button class="primary" id="bx-add">Add</button></div></div>`;
      $("#bx-add").onclick = () => {
        const num = id => { const v = $(id).value; return v === "" ? null : +v; };
        (D().bonus ||= []).push({ n: x.n, g: x.g, sets: num("#bx-sets") || 1, reps: num("#bx-reps"), kg: num("#bx-kg") });
        if (x.custom && !S.customEx.some(c => c.n === x.n)) S.customEx.push({ n: x.n, g: x.g, e: "other", a: "custom" });
        save(); toast("Added"); render();
      };
    };
    q.oninput = () => {
      results = searchExercises(q.value, S.customEx || []);
      const custom = q.value.trim().length >= 3;
      $("#bx-res").innerHTML = results.map((x, i) => `<button class="result" data-bxpick="${i}"><span>${esc(x.n)}</span><span class="muted small">${x.g} · ${EQUIP_NAMES[x.e] || x.e}</span></button>`).join("")
        + (custom ? `<div class="result row"><span class="small">Add “${esc(q.value.trim())}” as custom:</span><select id="bx-cg">${[...Object.keys(GROUPS), "cardio", "mobility"].map(g => `<option>${g}</option>`).join("")}</select><button data-bxcustom>Use</button></div>` : "");
      document.querySelectorAll("[data-bxpick]").forEach(b => b.onclick = () => showForm(results[+b.dataset.bxpick]));
      const c = document.querySelector("[data-bxcustom]");
      if (c) c.onclick = () => showForm({ n: q.value.trim(), g: $("#bx-cg").value, custom: true });
    };
  }
  document.querySelectorAll("[data-ghtoken]").forEach(i => i.onchange = async () => { gh.setToken(i.value); toast("Token saved"); if (await gh.restoreIfEmpty()) return; gh.flush(); renderBackupStatus(); });
  showPushState();
  bindPrefs("barsel", gh, () => S.settings.notify, v => { S.settings.notify = v; save(); }, ok => toast(ok ? "Notification settings saved" : "Saved – applies once notifications are on"));
  const imp = $("#imp"); if (imp) imp.onchange = async () => {
    try { const d = JSON.parse(await imp.files[0].text()); const key = S.settings.apiKey; S = { ...structuredClone(DEFAULTS), ...d }; S.settings.apiKey ||= key; save(); toast("Imported"); render(); }
    catch { toast("Not a valid backup file"); }
  };
}
document.querySelectorAll(".tabs button").forEach(b => b.onclick = () => { tab = b.dataset.tab; render(); window.scrollTo(0, 0); });
$("#sync-btn").onclick = () => sync(false);
try { navigator.storage?.persist?.(); } catch {}
render();
gh.restoreIfEmpty();

// Coming back to the app: jump to the new day if the date changed, and auto-sync if data is older than 30 min.
let shownToday = iso(new Date());
const AUTO_SYNC_MIN = 30;
function onReturn() {
  const now = iso(new Date());
  if (now !== shownToday) { if (iso(viewDate) === shownToday) viewDate = new Date(); shownToday = now; render(); }
  const age = S.cache.fetchedAt ? (Date.now() - new Date(S.cache.fetchedAt).getTime()) / 60000 : Infinity;
  if (S.settings.apiKey && age > AUTO_SYNC_MIN && navigator.onLine !== false) sync(true);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { document.activeElement?.dispatchEvent(new Event("input")); save(); gh.flush(); }
  else onReturn();
});
window.addEventListener("pageshow", onReturn);
setInterval(() => { if (!document.hidden) onReturn(); }, 60000);
onReturn();

// Self-update: if a newer build is deployed, reload onto it (fresh URL, so no stale HTML from the cache).
async function checkForUpdate(versionUrl) {
  try {
    if (typeof APP_BUILD === "undefined" || APP_BUILD === "dev") return;
    const t = await (await fetch(`${versionUrl}?t=${Date.now()}`, { cache: "no-store" })).text();
    const latest = (t.match(/APP_BUILD = "([^"]+)"/) || [])[1];
    if (latest && latest !== APP_BUILD) { try { save(); } catch {} location.replace(location.pathname + "?b=" + latest); }
  } catch {}
}
checkForUpdate("version.js");
document.addEventListener("visibilitychange", () => { if (!document.hidden) checkForUpdate("version.js"); });
