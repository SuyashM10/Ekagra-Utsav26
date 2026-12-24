// Local test server: serves public/ like Vercel does (clean URLs) and runs api/*.js against an
// in-memory stand-in for the Upstash Redis database, so the scoring site and live scores work offline.
//   node scripts/dev-server.mjs            -> http://localhost:3000   (scoring site: /admin, passcode "dev")
//   PORT=4000 ADMIN_PASSCODE=secret node scripts/dev-server.mjs
// Data lives in memory only and is gone when the server stops.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pub = path.join(root, "public");
const PORT = +(process.env.PORT || 3000);
process.env.ADMIN_PASSCODE ??= "dev";
process.env.KV_REST_API_URL = `http://127.0.0.1:${PORT}/__redis`;
process.env.KV_REST_API_TOKEN = "dev-token";
const require = createRequire(import.meta.url);
const api = { "/api/public": require(path.join(root, "api/public.js")), "/api/admin": require(path.join(root, "api/admin.js")) };

// --- tiny Redis: just the commands the API uses ---
const db = new Map();
function run([cmd, ...a]) {
  switch (String(cmd).toUpperCase()) {
    case "GET": return db.has(a[0]) ? db.get(a[0]) : null;
    case "SET": if (a.slice(2).some((x) => String(x).toUpperCase() === "NX") && db.has(a[0])) return null; db.set(a[0], String(a[1])); return "OK";   // NX: the bracket lock (expiry not needed here)
    case "DEL": return db.delete(a[0]) ? 1 : 0;
    case "HGET": { const h = db.get(a[0]); return h instanceof Map && h.has(a[1]) ? h.get(a[1]) : null; }
    case "HSET": { let h = db.get(a[0]); if (!(h instanceof Map)) db.set(a[0], (h = new Map())); const n = h.has(a[1]) ? 0 : 1; h.set(a[1], String(a[2])); return n; }
    case "HDEL": { const h = db.get(a[0]); return h instanceof Map && h.delete(a[1]) ? 1 : 0; }
    case "HGETALL": { const h = db.get(a[0]); return h instanceof Map ? [...h].flat() : []; }
    default: throw new Error("unsupported " + cmd);
  }
}

const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".txt": "text/plain", ".json": "application/json" };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname.startsWith("/__redis")) {
    if (req.headers.authorization !== "Bearer dev-token") { res.statusCode = 401; return res.end("{}"); }
    let s = ""; for await (const c of req) s += c;
    const body = JSON.parse(s || "[]");
    const out = url.pathname.endsWith("/pipeline") ? body.map((c) => { try { return { result: run(c) }; } catch (e) { return { error: e.message }; } }) : { result: run(body) };
    res.setHeader("Content-Type", "application/json"); return res.end(JSON.stringify(out));
  }
  if (api[url.pathname]) {
    try { await api[url.pathname](req, res); } catch (e) { res.statusCode = 500; res.end(String(e)); }
    return;
  }
  let p = decodeURIComponent(url.pathname);
  if (p.endsWith("/")) p += "index.html";
  let f = path.join(pub, p);
  if (!f.startsWith(pub)) { res.statusCode = 403; return res.end(); }
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = fs.existsSync(f + ".html") ? f + ".html" : path.join(f, "index.html");
  if (!fs.existsSync(f)) { res.statusCode = 404; return res.end("Not found"); }
  res.setHeader("Content-Type", types[path.extname(f)] || "application/octet-stream");
  fs.createReadStream(f).pipe(res);
});
server.listen(PORT, () => console.log(`EKAGRA dev server: http://localhost:${PORT}  (scoring site: /admin, passcode "${process.env.ADMIN_PASSCODE}")`));
