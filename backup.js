// Automatic backup of an app's logs to a private GitHub repo, shared by Barsel and Move.
// One JSON file per app. Writes ~30 s after a change and when the app is hidden; restores an empty phone by itself.
const GH_REPO = "turulsen/training-data";

function GHBackup({ path, tokenSlot, label, snapshot, restore, hasLocalData, onChange = () => {} }) {
  const metaSlot = tokenSlot + ":meta";
  const meta = () => { try { return JSON.parse(localStorage.getItem(metaSlot)) || {}; } catch { return {}; } };
  const setMeta = m => { try { localStorage.setItem(metaSlot, JSON.stringify({ ...meta(), ...m })); } catch {} onChange(); };
  const token = () => { try { return localStorage.getItem(tokenSlot) || ""; } catch { return ""; } };
  const url = `https://api.github.com/repos/${GH_REPO}/contents/${path}`;
  const headers = () => ({ Authorization: `Bearer ${token()}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" });
  const enc = s => { const u = new TextEncoder().encode(s); let bin = ""; for (let i = 0; i < u.length; i += 0x8000) bin += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(bin); };
  const dec = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\n/g, "")), c => c.charCodeAt(0)));
  const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return String(h); };
  let timer = null, busy = false;

  async function getRemote() {
    const r = await fetch(url + "?ref=main", { headers: headers(), cache: "no-store" });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`GitHub answered ${r.status}`);
    const j = await r.json();
    return { sha: j.sha, data: JSON.parse(dec(j.content)) };
  }
  async function push(force = false) {
    if (!token() || busy) return; busy = true;
    try {
      const body = JSON.stringify({ app: label, savedAt: new Date().toISOString(), data: snapshot() }, null, 1);
      const h = hash(JSON.stringify(snapshot()));
      if (!force && meta().hash === h) return;
      for (let attempt = 0; attempt < 2; attempt++) {
        let sha = meta().sha;
        if (attempt === 1 || sha === undefined) sha = (await getRemote())?.sha ?? null;
        const r = await fetch(url, { method: "PUT", headers: { ...headers(), "Content-Type": "application/json" },
          body: JSON.stringify({ message: `${label} backup ${new Date().toISOString().slice(0, 16).replace("T", " ")}`, content: enc(body), branch: "main", ...(sha ? { sha } : {}) }) });
        if (r.ok) { const j = await r.json(); setMeta({ sha: j.content.sha, hash: h, at: new Date().toISOString(), error: null }); return; }
        if (r.status !== 409 && r.status !== 422) throw new Error(`GitHub answered ${r.status}`);
      }
      throw new Error("GitHub kept rejecting the update");
    } catch (e) { setMeta({ error: e.message }); console.error(e); }
    finally { busy = false; }
  }
  async function restoreIfEmpty() {
    if (!token() || hasLocalData()) return false;
    try {
      const remote = await getRemote();
      if (!remote) return false;
      restore(remote.data.data);
      setMeta({ sha: remote.sha, hash: hash(JSON.stringify(snapshot())), at: remote.data.savedAt, error: null, restoredAt: new Date().toISOString() });
      return true;
    } catch (e) { setMeta({ error: e.message }); return false; }
  }
  // Write any other JSON file to the same repo (used for the daily intervals.icu export).
  async function putFile(name, obj, message) {
    if (!token()) return false;
    const u = `https://api.github.com/repos/${GH_REPO}/contents/${name}`;
    const cur = await fetch(u + "?ref=main", { headers: headers(), cache: "no-store" });
    const sha = cur.ok ? (await cur.json()).sha : null;
    const r = await fetch(u, { method: "PUT", headers: { ...headers(), "Content-Type": "application/json" },
      body: JSON.stringify({ message, content: enc(JSON.stringify(obj)), branch: "main", ...(sha ? { sha } : {}) }) });
    return r.ok;
  }
  return {
    putFile,
    schedule() { if (!token()) return; clearTimeout(timer); timer = setTimeout(() => push(), 30000); },
    flush() { clearTimeout(timer); return push(); },
    restoreIfEmpty,
    setToken(v) { try { localStorage.setItem(tokenSlot, v.trim()); } catch {} setMeta({ sha: undefined, hash: null, error: null }); },
    token, status: meta,
  };
}
