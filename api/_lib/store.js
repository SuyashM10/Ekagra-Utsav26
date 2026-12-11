// Score storage: an Upstash Redis database connected to the Vercel project (Vercel → Storage).
// Connecting it adds KV_REST_API_URL / KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL / _TOKEN) to the project's environment.
// Production, Preview and local runs use separate keys, so testing on a preview never touches the live scores.
const EKS = require("../../public/js/scoring.js");

const env = process.env;
const P = !env.VERCEL_ENV || env.VERCEL_ENV === "production" ? "ek" : "ek-" + env.VERCEL_ENV;
const K = { ev: P + ":ev", cfg: P + ":cfg", pub: P + ":pub" };

function creds() {
  let url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
  let tok = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !tok) {
    // the integration may have been connected with a custom prefix, e.g. STORAGE_REST_API_URL
    for (const k of Object.keys(env)) {
      if (/_REST_API_URL$/.test(k) && env[k.replace(/_URL$/, "_TOKEN")]) { url = env[k]; tok = env[k.replace(/_URL$/, "_TOKEN")]; break; }
    }
  }
  return url && tok ? { url: url.replace(/\/+$/, ""), tok } : null;
}

// Runs Redis commands in one request: redis([["GET", key], ["HGETALL", key]]) -> [result, result]
async function redis(cmds) {
  const c = creds();
  if (!c) { const e = new Error("Score storage is not connected"); e.code = "NOSTORE"; throw e; }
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
  const [h, c] = await redis([["HGETALL", K.ev], ["GET", K.cfg]]);
  const ev = {};
  for (let i = 0; h && i < h.length; i += 2) { const v = parse(h[i + 1], null); if (v) ev[h[i]] = v; }
  return { ev, cfg: parse(c, {}) };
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

module.exports = { EKS, K, redis, loadState, publish, readBody, send, parse };
