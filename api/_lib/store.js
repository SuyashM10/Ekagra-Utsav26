// Score storage: an Upstash Redis database connected to the Vercel project (Vercel → Storage).
// Connecting it adds KV_REST_API_URL / KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL / _TOKEN) to the project's environment.
// Production, Preview and local runs use separate keys, so testing on a preview never touches the live scores.
const EKS = require("../../public/js/scoring.js");

const env = process.env;
const P = !env.VERCEL_ENV || env.VERCEL_ENV === "production" ? "ek" : "ek-" + env.VERCEL_ENV;
const K = { ev: P + ":ev", cfg: P + ":cfg", adj: P + ":adj", nb: P + ":nb", mt: P + ":mt", kt: P + ":kt", lock: P + ":lock", pub: P + ":pub" };   // nb = notice board, mt = matches (sports scoreboards), kt = knockout fixtures (bracket.js)

function creds() {
  let url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
  let tok = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !tok) {
    // the integration may have been connected with a custom prefix, e.g. STORAGE_KV_REST_API_URL or EK_UPSTASH_REDIS_REST_URL
    for (const k of Object.keys(env)) {
      const t = k.replace(/_URL$/, "_TOKEN");
      if (/(_REST_API|REDIS_REST)_URL$/.test(k) && env[k] && env[t]) { url = env[k]; tok = env[t]; break; }
    }
  }
  return url && tok ? { url: url.replace(/\/+$/, ""), tok } : null;
}

// Says what is wrong when no usable database is connected. Variable NAMES only, never their values.
function storageHint() {
  const names = Object.keys(env).filter((k) => /REDIS|UPSTASH|^KV_|_KV_/.test(k)).sort();
  if (!names.length) return "This deployment has no database settings: in Vercel, open the project → Storage, create an “Upstash for Redis” database, connect it to this project, then redeploy.";
  if (!names.some((k) => /(_REST_API|REDIS_REST)_URL$/.test(k)))
    return "This deployment only has " + names.join(", ") + ". That is a database type the site cannot use (for example “Redis” / Redis Cloud). Create an “Upstash for Redis” database instead, connect it to this project, then redeploy.";
  return "Found " + names.join(", ") + " but no matching token. Reconnect the Upstash database to this project, then redeploy.";
}

// Runs Redis commands in one request: redis([["GET", key], ["HGETALL", key]]) -> [result, result]
async function redis(cmds) {
  const c = creds();
  if (!c) { const e = new Error("Score storage is not connected"); e.code = "NOSTORE"; e.hint = storageHint(); throw e; }
  const r = await fetch(c.url + "/pipeline", {
    method: "POST",
    headers: { Authorization: "Bearer " + c.tok, "Content-Type": "application/json" },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error("Storage answered " + r.status);
  const out = await r.json();
  return out.map((x) => { if (x && x.error) throw new Error(x.error); return x ? x.result : null; });
}

const parse = (s, d) => { try { return s ? JSON.parse(s) : d; } catch { return d; } };

async function loadState() {
  const [h, c, a, n, t, f] = await redis([["HGETALL", K.ev], ["GET", K.cfg], ["HGETALL", K.adj], ["HGETALL", K.nb], ["HGETALL", K.mt], ["HGETALL", K.kt]]);
  const ev = {}, adj = [], notes = [], mt = [], kt = [];
  for (let i = 0; h && i < h.length; i += 2) { const v = parse(h[i + 1], null); if (v) ev[h[i]] = v; }
  for (let i = 0; a && i < a.length; i += 2) { const v = parse(a[i + 1], null); if (v) adj.push(v); }
  for (let i = 0; n && i < n.length; i += 2) { const v = parse(n[i + 1], null); if (v) notes.push(v); }
  for (let i = 0; t && i < t.length; i += 2) { const v = parse(t[i + 1], null); if (v) mt.push(v); }
  for (let i = 0; f && i < f.length; i += 2) { const v = parse(f[i + 1], null); if (v) kt.push(v); }
  mt.sort((x, y) => (x.c || 0) - (y.c || 0));   // in the order they were added
  kt.sort((x, y) => (x.c || 0) - (y.c || 0));
  adj.sort((x, y) => (x.at || 0) - (y.at || 0));
  notes.sort((x, y) => (y.at || 0) - (x.at || 0));   // newest first
  return { ev, cfg: parse(c, {}), adj, notes, mt, kt };
}

// One bracket change at a time (knockout fixtures): two scorers saving at the same moment cannot both move a team on.
// The lock expires by itself after 8 s, in case a request dies while holding it.
async function withLock(fn) {
  const me = Math.random().toString(36).slice(2);
  for (let i = 0; i < 30; i++) {
    const [ok] = await redis([["SET", K.lock, me, "NX", "PX", "8000"]]);
    if (ok) { try { return await fn(); } finally { await redis([["DEL", K.lock]]).catch(() => {}); } }
    await new Promise((r) => setTimeout(r, 150));
  }
  const e = new Error("Another save is still going through. Try again in a moment."); e.code = "BUSY"; throw e;
}

// Rebuilds the public snapshot that /api/public serves
async function publish(state) {
  const view = EKS.publicView(state, Date.now());
  await redis([["SET", K.pub, JSON.stringify(view)]]);
  return view;
}

async function readBody(req) {
  try { if (req.body !== undefined && req.body !== null) return typeof req.body === "string" ? parse(req.body, {}) : req.body; } catch { /* fall through */ }
  const chunks = [];
  for await (const ch of req) chunks.push(ch);
  return parse(Buffer.concat(chunks).toString("utf8"), {});
}

function send(res, code, obj) {
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(typeof obj === "string" ? obj : JSON.stringify(obj));
}

module.exports = { EKS, K, creds, storageHint, redis, loadState, withLock, publish, readBody, send, parse };
