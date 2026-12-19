// Push subscription shared by both apps. The subscription is stored in the private repo via the backup token,
// where the scheduled sender (training-data/.github/workflows/notify.yml) picks it up.
// VAPID_PUBLIC is the public half of the sending key pair; the private half lives only as a GitHub Actions secret.
const VAPID_PUBLIC = "";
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
// app: "barsel" | "move"; gh: the GHBackup instance (has putFile + token)
async function enablePush(app, gh) {
  if (!VAPID_PUBLIC) throw new Error("notifications aren't switched on yet");
  if (!pushSupported()) throw new Error(isStandalone() ? "not supported on this device" : "open the app from the Home Screen first");
  if (!gh.token()) throw new Error("set up the backup token first");
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error("permission not given");
  const reg = (await registerSW()) || await navigator.serviceWorker.ready;
  await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(VAPID_PUBLIC) });
  const ok = await gh.putFile(`push/${app}.json`, { app, savedAt: new Date().toISOString(), subscription: sub.toJSON() }, `${app}: notification subscription`);
  if (!ok) throw new Error("could not save the subscription");
  return true;
}
registerSW();
