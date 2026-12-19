// Push subscription shared by both apps. The subscription is stored in the private repo via the backup token,
// where the scheduled sender (training-data/.github/workflows/notify.yml) picks it up.
// VAPID_PUBLIC is the public half of the sending key pair; the private half lives only as a GitHub Actions secret.
const VAPID_PUBLIC = "BEIwQjCFI2SF0J25SdSL4Y9Yc9ljNnv8RLKWAzOsXX0iFGJgprG5uOsqsRkKcyUhEuviK_8t2ZS0SvWC4ISokZQ";
const pushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
function b64ToBytes(s) { const p = "=".repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(b, c => c.charCodeAt(0)); }
async function registerSW() { if (!("serviceWorker" in navigator)) return null; try { return await navigator.serviceWorker.register("sw.js"); } catch { return null; } }
async function pushState() {
  if (!VAPID_PUBLIC) return "not-ready";
  if (!pushSupported()) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = reg && await reg.pushManager.getSubscription();
  return sub ? "on" : "off";
}
// Notification preferences: which messages, at what time. Stored with the subscription so the sender reads them directly.
const NOTIFY_DEFAULTS = {
  barsel: { morning: { on: true, time: "07:00" }, midday: { on: true, time: "12:30", weekdays: false }, evening: { on: true, time: "18:30" } },
  move:   { morning: { on: true, time: "07:00" }, midday: { on: true, time: "12:30", weekdays: true },  evening: { on: true, time: "18:30" } },
};
const notifyPrefs = (app, stored) => { const d = NOTIFY_DEFAULTS[app], s = stored || {}; return Object.fromEntries(Object.keys(d).map(k => [k, { ...d[k], ...(s[k] || {}) }])); };
async function savePushPrefs(app, gh, prefs) {
  if (!pushSupported() || !gh.token()) return false;
  const reg = await navigator.serviceWorker.getRegistration(), sub = reg && await reg.pushManager.getSubscription();
  if (!sub) return false;   // saved locally; uploaded when notifications are switched on
  return gh.putFile(`push/${app}.json`, { app, savedAt: new Date().toISOString(), subscription: sub.toJSON(), prefs }, `${app}: notification settings`);
}
function prefsRows(prefs, labels) {
  const times = []; for (let m = 5 * 60; m <= 22 * 60; m += 30) times.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${m % 60 ? "30" : "00"}`);
  return Object.entries(labels).map(([k, [label, hint]]) => `<div class="row between" style="padding:8px 0;border-top:1px solid var(--line)">
    <label class="row" style="gap:10px;flex:1"><input type="checkbox" data-np="${k}:on" ${prefs[k].on ? "checked" : ""} style="width:22px;height:22px"><span>${label}<br><span class="muted small">${hint}</span></span></label>
    <select data-np="${k}:time" style="background:transparent;border:1px solid var(--line);border-radius:8px;padding:6px">${times.map(t => `<option ${t === prefs[k].time ? "selected" : ""}>${t}</option>`).join("")}</select></div>`).join("");
}
function bindPrefs(app, gh, getStored, setStored, onSaved) {
  document.querySelectorAll("[data-np]").forEach(el => el.onchange = async () => {
    const [k, f] = el.dataset.np.split(":"), prefs = notifyPrefs(app, getStored());
    prefs[k][f] = f === "on" ? el.checked : el.value;
    setStored(prefs);
    onSaved(await savePushPrefs(app, gh, prefs));
  });
}

// app: "barsel" | "move"; gh: the GHBackup instance (has putFile + token)
async function enablePush(app, gh, prefs) {
  if (!VAPID_PUBLIC) throw new Error("notifications aren't switched on yet");
  if (!pushSupported()) throw new Error(isStandalone() ? "not supported on this device" : "open the app from the Home Screen first");
  if (!gh.token()) throw new Error("set up the backup token first");
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error("permission not given");
  const reg = (await registerSW()) || await navigator.serviceWorker.ready;
  await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(VAPID_PUBLIC) });
  const ok = await gh.putFile(`push/${app}.json`, { app, savedAt: new Date().toISOString(), subscription: sub.toJSON(), prefs: notifyPrefs(app, prefs) }, `${app}: notification subscription`);
  if (!ok) throw new Error("could not save the subscription");
  return true;
}
registerSW();
