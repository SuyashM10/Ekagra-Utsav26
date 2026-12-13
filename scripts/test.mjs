// Tests for the scoring rules and the two API endpoints (no network: the database is faked in memory).
// Run: npm test   (or: node --test scripts/test.mjs)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const EKS = require(path.join(root, "public/js/scoring.js"));

const ev = (o) => Object.assign({ st: "done", teams: [{ n: "A" }, { n: "B" }, { n: "C" }], rounds: [], bonus: [] }, o);
const round = (sc, o) => Object.assign({ name: "R", sc }, o);

test("event ids from data.js are unique", () => {
  const read = (p) => fs.readFileSync(path.join(root, "public", p), "utf8");
  const EK = vm.runInNewContext(read("js/data.js") + ";" + read("js/core.js") + ";EK");
  assert.equal(new Set(EK.ev.map((e) => e.id)).size, EK.ev.length);
});

test("totals add up across rounds and rank by total, ties share a placing", () => {
  const r = EKS.computeEvent(ev({ rounds: [round({ A: 10, B: 7, C: 12 }), round({ A: 5, B: 8, C: 3 })] }), {});
  assert.deepEqual(r.rows.map((x) => [x.n, x.total, x.rank]), [["A", 15, 1], ["B", 15, 1], ["C", 15, 1]]);
  const r2 = EKS.computeEvent(ev({ rounds: [round({ A: 10, B: 7, C: 7 })] }), {});
  assert.deepEqual(r2.rows.map((x) => [x.n, x.rank, x.pts]), [["A", 1, 50], ["B", 2, 30], ["C", 2, 30]]);
});

test("teams not in a round are marked, unscored teams get no placing", () => {
  const r = EKS.computeEvent(ev({ rounds: [round({ A: 2, B: 1 }, { who: ["A", "B"] }), round({}, { who: ["C", "A"] })] }), {});
  const c = r.rows.find((x) => x.n === "C");
  assert.deepEqual(c.sc, ["x", null]);
  assert.equal(c.rank, null);
  assert.equal(c.pts, 0);
});

test("manual placings, marks mode and bonus lines", () => {
  const rec = ev({ rounds: [round({ A: 1, B: 2, C: 3 })], manual: true, place: { A: 1, B: 3, C: 2 }, bonus: [{ n: "A", pts: 100, note: "Jackpot" }, { n: "D", pts: -50, note: "Jackpot lost" }] });
  const r = EKS.computeEvent(rec, { pts: [50, 30, 20] });
  assert.deepEqual(r.rows.map((x) => [x.n, x.rank, x.pts]), [["A", 1, 150], ["C", 2, 30], ["B", 3, 20]]);
  const m = EKS.computeEvent(rec, { mode: "marks" });
  assert.equal(m.rows.find((x) => x.n === "C").pts, 3);
  const all = EKS.overall({ ev: { e1: rec }, cfg: {} });
  assert.equal(all.A.total, 150);
  assert.equal(all.D.total, -50);   // bonus for a team that did not take part still counts
});

test("only completed events count towards the tournament", () => {
  const all = EKS.overall({ ev: { e1: ev({ st: "live", rounds: [round({ A: 5 })] }), e2: ev({ rounds: [round({ B: 5 })] }) } });
  assert.equal(all.A, undefined);                        // no marks in the completed event, and the live one gives nothing yet
  assert.equal(all.B.total, 50);
});

test("Enigma: the public view contains none of the hidden team's numbers", () => {
  const state = {
    cfg: { powers: { ENIGMA: "B" }, enigma: true },
    ev: { e1: ev({ rounds: [round({ A: 11, B: 987654, C: 9 })], bonus: [{ n: "B", pts: 4321, note: "secret jackpot" }] }) },
  };
  const v = EKS.publicView(state, 1);
  const s = JSON.stringify(v);
  for (const leak of ["987654", "4321", "secret jackpot"]) assert.ok(!s.includes(leak), "leaked " + leak);
  assert.deepEqual(v.teams.at(-1), { n: "B", h: 1 });
  assert.deepEqual(v.ev.e1.winner, [""]);
  assert.equal(v.ev.e1.rows.at(-1).h, 1);
  state.cfg.enigma = false;
  assert.ok(JSON.stringify(EKS.publicView(state, 1)).includes("987654"));
});

test("cleaning drops bad input", () => {
  const c = EKS.cleanEvent({ st: "weird", teams: [{ n: "A" }, { n: "A" }, { n: "<b>" }], rounds: [{ name: "x".repeat(99), live: 1, sc: { A: "12.5", Z: 3, "<b>": "abc" }, who: ["A", "Q"] }], place: { A: "2", Q: 1 }, bonus: [{ n: "A", pts: "x" }, { n: "A", pts: 5 }] });
  assert.equal(c.st, "up");
  assert.deepEqual(c.teams.map((t) => t.n), ["A", "<b>"]);
  assert.equal(c.rounds[0].name.length, 60);
  assert.deepEqual(c.rounds[0].sc, { A: 12.5 });
  assert.deepEqual(c.rounds[0].who, ["A"]);
  assert.deepEqual(c.place, { A: 2 });
  assert.equal(c.bonus.length, 1);
  assert.equal(EKS.cleanEvent({ st: "done", teams: [{ n: "A" }], rounds: [{ live: true }] }).rounds[0].live, false);
});

/* ---------- API, with an in-memory database behind a fake fetch ---------- */
function fakeRedis() {
  const db = new Map();
  const run = ([cmd, ...a]) => {
    switch (cmd) {
      case "GET": return db.get(a[0]) ?? null;
      case "SET": db.set(a[0], a[1]); return "OK";
      case "HGET": return db.get(a[0])?.get(a[1]) ?? null;
      case "HSET": { if (!db.has(a[0])) db.set(a[0], new Map()); db.get(a[0]).set(a[1], a[2]); return 1; }
      case "HDEL": return db.get(a[0])?.delete(a[1]) ? 1 : 0;
      case "HGETALL": return db.has(a[0]) ? [...db.get(a[0])].flat() : [];
    }
    throw new Error("unsupported " + cmd);
  };
  return async (url, opt) => ({ ok: true, json: async () => JSON.parse(opt.body).map((c) => ({ result: run(c) })) });
}
function call(handler, { method = "GET", key, body } = {}) {
  return new Promise((resolve) => {
    const headers = {}, res = { statusCode: 200, setHeader: (k, v) => (headers[k.toLowerCase()] = v), end: (s) => resolve({ code: res.statusCode, headers, json: JSON.parse(s) }) };
    handler({ method, headers: key ? { "x-admin-key": key } : {}, body }, res);
  });
}

test("API: passcode, saving, conflicts, Enigma and the public snapshot", async () => {
  process.env.ADMIN_PASSCODE = "pw";
  process.env.KV_REST_API_URL = "https://fake.upstash";
  process.env.KV_REST_API_TOKEN = "t";
  globalThis.fetch = fakeRedis();
  const admin = require(path.join(root, "api/admin.js")), pub = require(path.join(root, "api/public.js"));

  assert.equal((await call(admin, { method: "POST", key: "nope", body: { action: "check" } })).code, 401);
  assert.equal((await call(admin, { method: "POST", key: "pw", body: { action: "check" } })).code, 200);

  const rec = { st: "live", venue: "Main ground", teams: [{ n: "Kyros" }, { n: "Valerians" }], rounds: [{ name: "Final", live: true, sc: { Kyros: 2, Valerians: 1 } }] };
  const s1 = await call(admin, { method: "POST", key: "pw", body: { action: "saveEvent", id: "eabc", rec, rev: 0 } });
  assert.equal(s1.code, 200);
  assert.equal(s1.json.rec.rev, 1);
  assert.equal((await call(admin, { method: "POST", key: "pw", body: { action: "saveEvent", id: "eabc", rec, rev: 0 } })).code, 409);

  let p = await call(pub);
  assert.equal(p.code, 200);
  assert.match(p.headers["cache-control"], /s-maxage/);
  assert.equal(p.json.ev.eabc.venue, "Main ground");
  assert.equal(p.json.ev.eabc.rows[0].total, 2);

  const c1 = await call(admin, { method: "POST", key: "pw", body: { action: "saveConfig", cfg: { powers: { ENIGMA: "Kyros" }, enigma: true }, rev: 0 } });
  assert.equal(c1.code, 200);
  p = await call(pub);
  assert.equal(p.json.ev.eabc.rows.find((r) => r.n === "Kyros").h, 1);
  assert.equal(p.json.ev.eabc.rows.find((r) => r.n === "Kyros").total, undefined);
  const full = await call(admin, { key: "pw" });
  assert.equal(full.json.ev.eabc.rounds[0].sc.Kyros, 2);   // organisers still see everything

  assert.equal((await call(admin, { method: "POST", key: "pw", body: { action: "clearEvent", id: "eabc", rev: 1 } })).code, 200);
  p = await call(pub);
  assert.equal(p.json.ev.eabc, undefined);
});

test("API: clear messages when the database or passcode is missing", async () => {
  const admin = require(path.join(root, "api/admin.js")), pub = require(path.join(root, "api/public.js"));
  const saved = { ...process.env };
  delete process.env.ADMIN_PASSCODE;
  assert.equal((await call(admin, { key: "x" })).code, 503);
  process.env.ADMIN_PASSCODE = "pw";
  for (const k of Object.keys(process.env)) if (/REST_API|UPSTASH/.test(k)) delete process.env[k];
  const r = await call(pub);
  assert.equal(r.code, 503);
  assert.equal(r.json.error, "not-connected");
  Object.assign(process.env, saved);
});

test("API: the not-connected message says what is wrong", async () => {
  const store = require(path.join(root, "api/_lib/store.js"));
  const saved = { ...process.env };
  for (const k of Object.keys(process.env)) if (/REDIS|UPSTASH|KV_/.test(k)) delete process.env[k];
  assert.match(store.storageHint(), /no database settings/);
  process.env.REDIS_URL = "rediss://secret@x:6379";
  assert.match(store.storageHint(), /only has REDIS_URL\. .*Upstash/);
  assert.ok(!store.storageHint().includes("secret"));
  process.env.EK_UPSTASH_REDIS_REST_URL = "https://x.upstash.io"; process.env.EK_UPSTASH_REDIS_REST_TOKEN = "t";
  assert.deepEqual(store.creds(), { url: "https://x.upstash.io", tok: "t" });
  for (const k of Object.keys(process.env)) if (!(k in saved)) delete process.env[k];
  Object.assign(process.env, saved);
});

test("points entries: marks are the points, negatives allowed, name and date kept", () => {
  const rec = EKS.cleanEvent({ custom: true, name: "Batch Money Collection", date: "2026-12-10", pm: "marks", st: "done",
    teams: [{ n: "Gregorians" }, { n: "Kyros" }, { n: "Valerians" }], rounds: [{ name: "Points", sc: { Gregorians: -30, Kyros: 100 } }] });
  assert.equal(rec.name, "Batch Money Collection");
  assert.equal(rec.date, "2026-12-10");
  const all = EKS.overall({ ev: { xabc: rec }, cfg: { pts: [50, 30, 20] } });
  assert.equal(all.Kyros.total, 100);
  assert.equal(all.Gregorians.total, -30);
  assert.equal(all.Valerians, undefined);
  const v = EKS.publicView({ ev: { xabc: rec } }, 1);
  assert.equal(v.ev.xabc.name, "Batch Money Collection");
  assert.equal(v.ev.xabc.custom, true);
  assert.equal(EKS.cleanEvent({ name: "not custom" }).name, undefined);
});

test("API: points entries can be saved under x… ids", async () => {
  process.env.ADMIN_PASSCODE = "pw"; process.env.KV_REST_API_URL = "https://fake.upstash"; process.env.KV_REST_API_TOKEN = "t";
  globalThis.fetch = fakeRedis();
  const admin = require(path.join(root, "api/admin.js"));
  const r = await call(admin, { method: "POST", key: "pw", body: { action: "saveEvent", id: "xmk1abc", rev: 0, rec: { custom: true, name: "Cheering (10 Dec)", pm: "marks", st: "done", teams: [{ n: "Zephyrians" }], rounds: [{ sc: { Zephyrians: 25 } }] } } });
  assert.equal(r.code, 200);
  assert.equal((await call(admin, { method: "POST", key: "pw", body: { action: "saveEvent", id: "zzz", rev: 0, rec: {} } })).code, 400);
});
