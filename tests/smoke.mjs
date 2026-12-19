// Smoke tests for both apps: loads, core interactions, no JS errors, data survives reload.
// Run: npm test  (set CHROME_PATH to use a local Chrome instead of Playwright's Chromium)
import { chromium } from "playwright";
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png" };
const server = http.createServer(async (req, res) => {
  try {
    let p = normalize(decodeURIComponent(req.url.split("?")[0])); if (p.endsWith("/")) p += "index.html";
    res.writeHead(200, { "Content-Type": types[extname(p)] || "application/octet-stream" }); res.end(await readFile(join(root, p)));
  } catch { res.writeHead(404); res.end(); }
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
const FIXED = "2027-01-11T10:00:00";
const clock = `const _t=new Date('${FIXED}').getTime(),_D=Date;window.Date=class extends _D{constructor(...a){a.length?super(...a):super(_t)}static now(){return _t}};`;

let failed = 0;
const ok = (cond, msg) => { console.log(`${cond ? "✓" : "✗"} ${msg}`); if (!cond) failed++; };

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--no-sandbox"] });
async function page() {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route("https://intervals.icu/**", r => r.fulfill({ status: 401, body: "" }));  // never hit the real API from tests
  const pg = await ctx.newPage(); pg.errors = [];
  pg.on("pageerror", e => pg.errors.push(e.message));
  await pg.addInitScript(clock);
  return pg;
}

// ---- Barsel (his) ----
{
  const pg = await page();
  await pg.goto(`${base}/index.html`);
  ok((await pg.textContent("#hdr-week")).includes("Week 2"), "barsel: week number from start date");
  ok(await pg.isVisible("text=GO · Lower A"), "barsel: Monday shows Lower A");
  await pg.fill("[data-go=squat][data-i='0']", "18");   // no blur: must still be saved
  await pg.fill("[data-notes]", "slept badly");
  await pg.click("[data-small=pullReps]:not([data-step^=\'-\'])");
  await pg.click("[data-tab=settings]"); await pg.fill("[data-set=apiKey]", "test-key"); await pg.click("[data-tab=today]");
  await pg.reload();
  ok(await pg.inputValue("[data-go=squat][data-i='0']") === "18", "barsel: logged reps survive reload (typed, never blurred)");
  ok(await pg.inputValue("[data-notes]") === "slept badly", "barsel: notes survive reload");
  ok((await pg.textContent("[data-small=pullReps] ~ span, .mono")) !== null, "barsel: small-session counter rendered");
  await pg.click("[data-tab=settings]");
  ok(await pg.inputValue("[data-set=apiKey]") === "test-key", "barsel: API key survives reload");
  await pg.click("[data-tab=today]"); await pg.fill("#bx-q", "kb swing");
  ok(await pg.locator("[data-bxpick]").count() > 0, "barsel: exercise search finds kb swing");
  ok((await pg.textContent("main")).includes("not yet"), "barsel: minimum day not met with one set");
  await pg.click("[data-small=pullReps]:not([data-step^=\'-\'])");
  await pg.locator("[data-cardio]").last().check();
  ok((await pg.textContent("main")).includes("MET") && (await pg.textContent("#hdr-week")).includes("🔥 1"), "barsel: 2 sets + walk = minimum day met, streak 1");
  await pg.click("[data-tab=settings]");
  ok(/Barsel v\d+\.\d+\.\d+/.test(await pg.textContent("main")), "barsel: version shown in Setup");
  for (const t of ["week", "data", "tests"]) await pg.click(`[data-tab=${t}]`);
  ok(pg.errors.length === 0, `barsel: no JS errors ${pg.errors.join(" | ")}`);
}

// ---- Barsel: days before the plan starts still count in muscle balance ----
{
  const pg = await page();
  await pg.addInitScript(`localStorage.setItem('barsel:v1', JSON.stringify({settings:{start:'2027-02-01'}, days:{'2027-01-08':{go:{},small:{pushReps:100},cardio:{},bonus:[{n:'Pistol squat',g:'legs',sets:3,reps:10}]}}}))`);
  await pg.goto(`${base}/index.html`);
  const b = await pg.evaluate("balance('2027-01-12')");
  ok(b.push.done === 12, `barsel: pre-start push-ups count, 100 reps of the day's 8-rep variation = 12 sets, not capped at 5 (got ${b.push.done})`);
  ok(b.legs.bonus === 3, `barsel: pre-start bonus pistols count in legs (got ${b.legs.bonus})`);
  await pg.click("[data-tab=week]");
  ok((await pg.textContent("main")).includes("+ 3 bonus"), "barsel: Week tab shows the bonus sets");
}

// ---- Barsel: legs superset is two counters; old combined counter is migrated ----
{
  const pg = await page();
  await pg.addInitScript(`localStorage.setItem('barsel:v1', JSON.stringify({settings:{start:'2027-01-04'}, days:{'2027-01-09':{go:{},small:{legSets:2},cardio:{}},'2027-01-07':{go:{},small:{legSets:1},cardio:{}}}}))`);
  await pg.goto(`${base}/index.html`);
  const d = await pg.evaluate("JSON.stringify([S.days['2027-01-09'].small, S.days['2027-01-07'].small])");
  ok(d === '[{"legSplit":2,"legThrust":2},{"mobility":1}]', `barsel: old legs counter migrated per day type (${d})`);
  await pg.click("[data-nav='1']");   // Tue 12 Jan, upper day → legs superset shown
  await pg.click("[data-small=legSplit]:not([data-step^='-'])");
  const b = await pg.evaluate("JSON.stringify(S.days['2027-01-12'].small)");
  ok(b === '{"legSplit":5}', `barsel: legs exercise logged without the hinge one (${b})`);
  ok(await pg.isVisible("text=Legs + glutes · superset, 3 rounds"), "barsel: superset header shown");
  ok(await pg.isVisible("text=Pistol squat to box") && !(await pg.isVisible("text=Pike push-ups")), "barsel: Tuesday rotation – pistols, no push (push GO day)");
  ok(pg.errors.length === 0, `barsel: no JS errors in superset test ${pg.errors.join(" | ")}`);
}

// ---- Barsel: plan sanity – muscle groups and rotation ----
{
  const pg = await page();
  await pg.goto(`${base}/index.html`);
  const r = await pg.evaluate(`(() => {
    const lb = dayPlan(new Date("2027-01-14T12:00:00"), "2027-01-04", {});
    const curl = lb.go.blocks.flatMap(b => b.items).find(i => /leg curl/i.test(i.ex));
    const sun = dayPlan(new Date("2027-01-17T12:00:00"), "2027-01-04", {}).small.map(s => s.key);
    const mon = dayPlan(new Date("2027-01-11T12:00:00"), "2027-01-04", {}).small.find(s => s.key === "coreSets");
    return { curl: curl && curl.mg, sunCore: sun.includes("coreSets"), monCore: mon && mon.title };
  })()`);
  ok(r.curl === "hinge", `barsel: sliding leg curl counts as hinge (got ${r.curl})`);
  ok(!r.sunCore && /Candlesticks/.test(r.monCore || ""), "barsel: core rotation – candlesticks Monday, Sunday off");
}

// ---- Barsel: shoe test escalates after 2 numb runs, solves after 2 numb-free runs ----
{
  const pg = await page();
  await pg.goto(`${base}/index.html`);   // Mon 11 Jan: Z2 run day
  await pg.click("[data-shoe='same']"); await pg.click("[data-nav='-1']"); await pg.click("[data-nav='1']");
  const s1 = await pg.evaluate("shoeState().step");
  await pg.evaluate("S.days['2027-01-10'] = { go:{}, small:{}, cardio:{}, shoe:{ step:0, res:'later' } }; save();");
  const s2 = await pg.evaluate("shoeState().step");
  await pg.evaluate("S.days['2027-01-12'] = { go:{}, small:{}, cardio:{}, shoe:{ step:1, res:'none' } }; S.days['2027-01-13'] = { go:{}, small:{}, cardio:{}, shoe:{ step:1, res:'none' } }; save();");
  const s3 = await pg.evaluate("shoeState().solved");
  ok(s1 === 0 && s2 === 1 && s3 === true, `barsel: shoe test steps (${s1}, ${s2}, ${s3})`);
  ok(pg.errors.length === 0, `barsel: no JS errors in shoe test ${pg.errors.join(" | ")}`);
}

// ---- Barsel: storage nearly full from an old oversized cache ----
{
  const pg = await page();
  await pg.goto(`${base}/index.html`);
  await pg.evaluate("localStorage.clear(); localStorage.setItem('barsel:v1', JSON.stringify({settings:{start:'2027-01-04'}, days:{}, cache:{wellness:[],activities:[{name:'x'.repeat(2500000)}],fetchedAt:'2026-12-18'}}))");
  await pg.reload();
  await pg.click("[data-small=pullReps]:not([data-step^=\'-\'])");
  await pg.reload();
  ok(await pg.evaluate("(S.days['2027-01-11']?.small?.pullReps || 0) > 0"), "barsel: daily progress saved even when storage was full");
}

// ---- Barsel: day rollover + auto-sync (mocked intervals.icu) ----
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pg = await ctx.newPage(); const errors = []; pg.on("pageerror", e => errors.push(e.message));
  let calls = 0;
  await ctx.route("https://intervals.icu/**", r => { calls++; r.fulfill({ contentType: "application/json", body: r.request().url().includes("activities")
    ? JSON.stringify([{ id: "a1", name: "Morning run", type: "Run", start_date_local: "2027-01-11T07:00:00", distance: 6000, moving_time: 2100, calories: 400, average_heartrate: 128, junk: "x".repeat(5000) }])
    : JSON.stringify([{ id: "2027-01-11", hrv: 60, restingHR: 47 }]) }); });
  const exported = [];
  await ctx.route("https://api.github.com/**", r => { const q = r.request(); if (q.method() === "PUT") { exported.push(q.url()); return r.fulfill({ contentType: "application/json", body: JSON.stringify({ content: { sha: "x" } }) }); } return r.fulfill({ status: 404, body: "{}" }); });
  await pg.addInitScript(`window.__t=new Date('${FIXED}').getTime();const _D=Date;window.Date=class extends _D{constructor(...a){a.length?super(...a):super(window.__t)}static now(){return window.__t}};localStorage.setItem('barsel:apikey','k');localStorage.setItem('barsel:ghtoken','tok');`);
  await pg.goto(`${base}/index.html`); await pg.waitForTimeout(500);
  ok(calls >= 2, "barsel: auto-sync on open");
  ok(await pg.isVisible("text=Morning run"), "barsel: auto-synced run shown on Today");
  ok(!(await pg.evaluate("localStorage.getItem('barsel:v1')")).includes("xxxxx"), "barsel: unused API fields not stored");
  ok(exported.some(u => u.includes("intervals.json")), "barsel: daily intervals.icu export written to the private repo");
  await pg.evaluate("window.__t += 86400000; document.dispatchEvent(new Event('visibilitychange'))");
  await pg.waitForTimeout(200);
  ok((await pg.textContent("#hdr-title")).includes("12 Jan"), "barsel: jumps to the new day when returning to the app");
  ok(errors.length === 0, `barsel: no JS errors in sync test ${errors.join(" | ")}`);
  await ctx.close();
}

// ---- Automatic GitHub backup + restore, both apps (mocked GitHub) ----
async function backupRoundTrip({ app, url, tokenSlot, file, act, check }) {
  const files = new Map(); let puts = 0;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route("https://intervals.icu/**", r => r.fulfill({ status: 401, body: "" }));
  await ctx.route("https://api.github.com/**", async r => {
    const req = r.request(), name = req.url().split("/contents/")[1].split("?")[0];
    if (req.method() === "PUT") { const b = JSON.parse(req.postData()); puts++; files.set(name, b.content); return r.fulfill({ contentType: "application/json", body: JSON.stringify({ content: { sha: "s" + puts } }) }); }
    if (!files.has(name)) return r.fulfill({ status: 404, body: "{}" });
    return r.fulfill({ contentType: "application/json", body: JSON.stringify({ sha: "s" + puts, content: files.get(name) }) });
  });
  const pg = await ctx.newPage(); const errors = []; pg.on("pageerror", e => errors.push(e.message));
  await pg.addInitScript(clock + `if (!localStorage.getItem('${tokenSlot}')) localStorage.setItem('${tokenSlot}', 'tok');`);
  await pg.goto(`${base}${url}`); await pg.waitForTimeout(300);
  await act(pg);
  await pg.evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true}); document.dispatchEvent(new Event('visibilitychange'))");
  await pg.waitForTimeout(500);
  ok(files.has(file), `${app}: backed up to GitHub (${file}) when leaving the app`);
  const saved = files.has(file) ? Buffer.from(files.get(file), "base64").toString() : "";
  ok(!/apiKey"\s*:\s*"[^"]|"tok"/.test(saved), `${app}: no API key or token inside the backup`);
  await pg.evaluate(`localStorage.clear(); localStorage.setItem('${tokenSlot}', 'tok')`);
  await pg.reload(); await pg.waitForTimeout(800);
  ok(await check(pg), `${app}: wiped phone restores itself from GitHub`);
  ok(errors.length === 0, `${app}: no JS errors in backup test ${errors.join(" | ")}`);
  await ctx.close();
}
await backupRoundTrip({ app: "barsel", url: "/index.html", tokenSlot: "barsel:ghtoken", file: "barsel.json",
  act: async pg => { await pg.evaluate("localStorage.setItem('barsel:apikey','secret-key')"); await pg.click("[data-small=pullReps]:not([data-step^=\'-\'])"); await pg.fill("[data-notes]", "backup me"); },
  check: async pg => await pg.inputValue("[data-notes]") === "backup me" });
await backupRoundTrip({ app: "move", url: "/her/index.html", tokenSlot: "move:ghtoken", file: "move.json",
  act: async pg => { await pg.click("[data-act=snack]"); await pg.click("[data-run='easy']"); },
  check: async pg => await pg.isVisible("text=Løbetur 1 af 30") && (await pg.textContent("#streak")).includes("1") });

// ---- Move (hers) ----
{
  const pg = await page();
  await pg.goto(`${base}/her/index.html`);
  ok((await pg.textContent("#hdr-title")).startsWith("Hej"), "move: Danish greeting");
  await pg.click("[data-act=snack]");
  await pg.click("[data-run='just right']");
  await pg.click("[data-swap=squat]");
  ok(await pg.locator("a.how").count() > 0, "move: how-to links present");
  await pg.reload();
  ok((await pg.textContent("#streak")).includes("1"), "move: streak counts today after reload");
  ok(await pg.isVisible("text=Løbetur 1 af 30"), "move: run marked done and kept after reload");
  for (const t of ["progress", "settings"]) await pg.click(`[data-tab=${t}]`);
  ok(/Move v\d+\.\d+\.\d+/.test(await pg.textContent("main")), "move: version shown in Indstillinger");
  await pg.selectOption("[data-np='evening:time']", "20:00"); await pg.uncheck("[data-np='midday:on']");
  const np = await pg.evaluate("JSON.stringify(S.settings.notify)");
  ok(np.includes('"time":"20:00"') && np.includes('"midday":{"on":false'), `move: notification settings stored (${np})`);
  ok(pg.errors.length === 0, `move: no JS errors ${pg.errors.join(" | ")}`);
}

await browser.close(); server.close();
console.log(failed ? `\n${failed} check(s) failed` : "\nAll checks passed");
process.exit(failed ? 1 : 0);
