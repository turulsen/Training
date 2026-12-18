// Optional Cloudflare Worker – only needed if intervals.icu blocks calls straight from the browser (CORS).
// Deploy: Cloudflare dashboard → Workers → Create → paste this → Deploy. Put the worker URL in Setup → Proxy URL.
// It only forwards GET requests under /api/v1/ and never stores anything. Your API key stays in the Authorization header.
const ALLOWED_ORIGIN = "https://turulsen.github.io";
export default {
  async fetch(req) {
    const cors = { "Access-Control-Allow-Origin": ALLOWED_ORIGIN, "Access-Control-Allow-Headers": "Authorization, Accept", "Access-Control-Allow-Methods": "GET, OPTIONS" };
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    const url = new URL(req.url);
    if (req.method !== "GET" || !url.pathname.startsWith("/api/v1/")) return new Response("Not allowed", { status: 403, headers: cors });
    const upstream = await fetch("https://intervals.icu" + url.pathname + url.search, { headers: { Authorization: req.headers.get("Authorization") || "", Accept: "application/json" } });
    const res = new Response(upstream.body, upstream);
    Object.entries(cors).forEach(([k, v]) => res.headers.set(k, v));
    return res;
  },
};
