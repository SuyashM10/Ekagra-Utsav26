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

test("Enigma: the public view contains none of the hidden team's numbers, only its placing by name", () => {
  const state = {
    cfg: { powers: { ENIGMA: "B" }, enigma: true },
    ev: { e1: ev({ rounds: [round({ A: 11, B: 987654, C: 9 })], bonus: [{ n: "B", pts: 4321, note: "secret jackpot" }] }) },
  };
  const v = EKS.publicView(state, 1);
  const s = JSON.stringify(v);
  for (const leak of ["987654", "4321", "secret jackpot"]) assert.ok(!s.includes(leak), "leaked " + leak);
  assert.deepEqual(v.teams.at(-1), { n: "B", h: 1 });
  assert.deepEqual(v.ev.e1.winner, ["B"]);
  assert.deepEqual(plain(v.ev.e1.res.find((r) => r.n === "B")), { d: "", p: 1, n: "B", pts: null, h: 1 });   // its placing, never its points
  assert.equal(v.ev.e1.tp.B, undefined);
  const hb = v.ev.e1.rows.find((r) => r.n === "B");
  assert.equal(hb.h, 1); assert.equal(hb.rank, 1); assert.deepEqual(plain(hb.sc), [null]);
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
      case "SET": if (a.includes("NX") && db.has(a[0])) return null; db.set(a[0], a[1]); return "OK";
      case "DEL": return db.delete(a[0]) ? 1 : 0;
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
  assert.match(p.headers["vercel-cdn-cache-control"], /max-age=8/);   // cached by Vercel for a few seconds
  assert.match(p.headers["cache-control"], /max-age=0/);               // never reused by browsers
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

/* ---------- scoring cards (rules.js) ---------- */
const read = (p) => fs.readFileSync(path.join(root, "public", p), "utf8");
const R = vm.runInNewContext(read("js/data.js") + ";" + read("js/core.js") + ";" + read("js/rules.js") + ";({EK,RULES})");
const plain = (x) => JSON.parse(JSON.stringify(x));   // values made inside the vm sandbox have their own Array prototype
const cardOf = (name) => plain(R.RULES.cardFor(R.EK.ev.find((e) => e.n === name)));

test("every event gets a scoring card, numbers as in the rulebooks", () => {
  for (const e of R.EK.ev) { const c = R.RULES.cardFor(e); assert.ok(["place", "direct", "none", "marathon"].includes(c.mode), e.n); }
  assert.deepEqual(cardOf("Palette of Flavours").pts, [100, 70, 40]);
  assert.equal(cardOf("Palette of Flavours").aw.length, 6);   // its two surprise events are marked per batch (cx) instead
  assert.deepEqual(cardOf("Reflectra").pts, [70, 50, 30]);
  assert.deepEqual(cardOf("Rangotsav").pts, [100, 75, 50]);
  assert.equal(cardOf("Rangotsav").jp, false);
  assert.deepEqual(cardOf("RUNWAY REIGN").pts, [100, 70, 50]);
  assert.equal(cardOf("RUNWAY REIGN").aw.length, 8);
  assert.equal(cardOf("BEATNIK").jp, false);
  assert.deepEqual(cardOf("CLASH OF ACES (Finals)").pts, [70, 50]);
  assert.equal(cardOf("CLASH OF ACES (Prelims)").mode, "none");
  assert.deepEqual(cardOf("के.बी.सी").pts, [30, 20, 10]);
  assert.deepEqual(cardOf("தெருக்கூத்து").pts, [100, 50, 20]);
  assert.equal(cardOf("கருத்துக் கச்சேரி").mode, "none");
  assert.deepEqual(cardOf("கருத்துக் கச்சேரி – இறுதிச்சுற்று").pts, [100, 50, 20]);
  assert.deepEqual(cardOf("Cricket (M/W)").div, ["Men", "Women"]);
  assert.deepEqual(cardOf("Cricket (M/W)").pts, [50, 30]);
  for (const n of ["Tennikoit", "Football (M/W)", "Volleyball (M/W)", "Battle Dance", "ROCKET LEAGUE", "Dodgeball"]) assert.deepEqual(cardOf(n).pts, [50, 30], n);
  assert.deepEqual(cardOf("Iron-man/woman").pts, [50, 30, 20], "Iron-man/woman");   // organisers, 25 Dec: a 3rd place of 20
  assert.deepEqual(cardOf("Cheerleading").pts, [50, 30, 20]);
  for (const n of ["Swimming", "Athletics"]) assert.deepEqual(cardOf(n).pts, [30, 20, 10], n);   // each race / event (organisers, 30 and 31 Dec)
  // organisers, 26 Dec: indoor games give 1st 50, 2nd 30, placed separately per category
  const S5 = ["Men’s singles", "Men’s doubles", "Women’s singles", "Women’s doubles", "Mixed doubles"];
  for (const [n, d] of [["Table Tennis", S5], ["Badminton", S5], ["Carrom", S5], ["Pickleball", ["Men’s doubles", "Women’s doubles", "Mixed doubles"]], ["Chess", ["Men’s singles", "Women’s singles"]]]) {
    assert.deepEqual(cardOf(n).pts, [50, 30], n);
    assert.deepEqual(cardOf(n).div, d, n);
  }
  const tt = EKS.computeEvent(withCard(cardOf("Table Tennis"), { res: { "Men’s singles": ["Kyros", "SOS"], "Mixed doubles": ["Kyros", "Valerians"] } }), {});
  assert.deepEqual(JSON.parse(JSON.stringify(tt.tp)), { Kyros: 100, SOS: 30, Valerians: 30 });
  assert.equal(cardOf("Football (M/W)").aw.map((a) => a.n + " " + a.pts).join(), "Golden Glove (Men) 10,Golden Glove (Women) 10,Golden Boot (Men) 10,Golden Boot (Women) 10");
  assert.equal(cardOf("Chess").jp, false);
  assert.equal(cardOf("Marathon").mode, "direct");           // organisers’ update: one final score per batch
  assert.equal(cardOf("Marathon").div.length, 0);
  assert.deepEqual(cardOf("Dance Reel").pts, [50, 30, 20]);
  assert.equal(cardOf("Banner Reveal").mode, "direct");
  assert.deepEqual(cardOf("Supergame").pts, [70, 50, 30]);
  assert.equal(R.RULES.AWARDS.length, 4);
});

const withCard = (card, o) => EKS.cleanEvent(Object.assign({ st: "done", card }, o));

test("cards: placings per division, special mentions and jackpots", () => {
  const card = cardOf("Cricket (M/W)");
  const rec = withCard(card, {
    res: { Men: ["Kyros", "Valerians"], Women: ["Valerians", "Kyros"] },
    aw: { a1: "Gregorians", a2: "Centaurians" },
    jp: { Men: { t: ["Kyros", "Valerians"], dd: "Kyros" }, Women: { t: ["Zephyrians"] } },
  });
  const r = EKS.computeEvent(rec, {});
  assert.equal(r.tp.Kyros, 50 + 30 + 100);          // 1st men, 2nd women, own jackpot doubled (other jackpot on the event is ignored)
  assert.equal(r.tp.Valerians, 30 + 50 + 50);       // 2nd men, 1st women, Zephyrians' lost jackpot goes to the women's winner
  assert.ok(!r.tp.Zephyrians);                     // sports place only 1st and 2nd
  assert.equal(r.tp.Gregorians, 20);                // Best Player (Men)
  assert.equal(r.tp.Centaurians, 20);               // Best Player (Women)
  assert.deepEqual(card.aw.map(a => a.n), ["Best Player (Men)", "Best Player (Women)"]);
  for (const n of ["Cricket (M/W)", "Basketball (M/W)", "Volleyball (M/W)", "Throwball (M/W)", "Kabbadi (M/W)", "Kho-Kho (M/W)"]) assert.deepEqual(cardOf(n).aw.map((a) => a.n + " " + a.pts), ["Best Player (Men) 20", "Best Player (Women) 20"], n);
  assert.deepEqual(r.winner, ["Kyros", "Valerians"]);
  const ff = EKS.computeEvent(withCard(card, { res: { Men: ["Kyros"] }, jp: { Men: { t: ["Valerians"], ff: "Valerians" } } }), {});
  assert.equal(ff.tp.Kyros, 50);                    // Fortune's Flip: no transfer
  const dd = EKS.computeEvent(withCard(card, { res: { Men: ["Kyros"] }, jp: { Men: { t: ["Valerians"], dd: "Valerians" } } }), {});
  assert.equal(dd.tp.Kyros, 100);                   // only the original 50 is transferred
  const nojp = EKS.computeEvent(withCard(cardOf("Chess"), { res: { "Men’s singles": ["Kyros"] }, jp: { "Men’s singles": { t: ["Kyros"] } } }), {});
  assert.equal(nojp.tp.Kyros, 50);                  // jackpot not allowed on Chess: ignored
});

test("cards: marathon, direct points, none, award cards", () => {
  const mar = Object.assign(plain(cardOf("Marathon")), { mode: "marathon", pts: [50, 40, 30, 20, 20, 20, 20, 10, 10, 10], div: ["Boys", "Girls"] });   // the top-10 engine stays for saved records
  assert.deepEqual(EKS.computeEvent(withCard(cardOf("Marathon"), { dp: { Kyros: 120, Valerians: 95 } }), {}).tp, { Kyros: 120, Valerians: 95 });
  const m = EKS.computeEvent(withCard(mar, {
    res: { Boys: ["Kyros", "Kyros", "Valerians", "Kyros", "", "", "", "Valerians"], Girls: ["Valerians"] },
    mx: { b30: "Kyros", att: { Kyros: 82.5, Valerians: 140 } } }), {});
  assert.equal(m.tp.Kyros, 50 + 40 + 20 + 30 + 82.5);
  assert.equal(m.tp.Valerians, 30 + 10 + 50 + 100);  // attendance capped at 100
  const d = EKS.computeEvent(withCard(cardOf("Banner Reveal"), { dp: { Centaurians: 50, Zephyrians: 30 } }), {});
  assert.deepEqual(d.tp, { Centaurians: 50, Zephyrians: 30 });
  assert.deepEqual(EKS.computeEvent(withCard(cardOf("INAUGURATION"), { dp: { Kyros: 5 } }), {}).tp, {});
  const aw = plain(R.RULES.AWARDS[0]);
  const a = EKS.computeEvent(EKS.cleanEvent({ award: true, name: aw.name, cat: aw.c, card: aw.card, aw: { a1: "Kyros" } }), {});
  assert.equal(a.done, true);
  assert.equal(a.tp.Kyros, 20);
});

test("adjustments count at once; Enigma hides them", () => {
  const state = {
    ev: { e1: withCard(cardOf("Dance Reel"), { st: "live", res: { "": ["Kyros"] } }) },
    adj: [{ id: "j1", ev: "e1", n: "Kyros", pts: -10, note: "Late" }, { id: "j2", ev: "", n: "Valerians", pts: 7, note: "Cheering" }],
  };
  const all = EKS.overall(state);
  assert.equal(all.Kyros.total, -10);               // event is live: its placing does not count yet, the adjustment does
  assert.equal(all.Valerians.total, 7);
  state.ev.e1.st = "done";
  assert.equal(EKS.overall(state).Kyros.total, 40);
  state.cfg = { powers: { ENIGMA: "Kyros" }, enigma: true };
  const v = EKS.publicView(state, 1), s = JSON.stringify(v);
  assert.ok(!s.includes("Late") && !s.includes("-10"));
  assert.deepEqual(plain(v.ev.e1.res[0]), { d: "", p: 1, n: "Kyros", pts: null, h: 1 });   // its placing by name, without points
  assert.equal(EKS.cleanAdj({ n: "Kyros", pts: 0 }), null);
});

test("API: adjustments can be added and removed", async () => {
  process.env.ADMIN_PASSCODE = "pw"; process.env.KV_REST_API_URL = "https://fake.upstash"; process.env.KV_REST_API_TOKEN = "t";
  globalThis.fetch = fakeRedis();
  const admin = require(path.join(root, "api/admin.js")), pub = require(path.join(root, "api/public.js"));
  const r = await call(admin, { method: "POST", key: "pw", body: { action: "addAdj", adj: { ev: "", n: "Kyros", pts: 15, note: "Cheering" } } });
  assert.equal(r.code, 200);
  assert.equal((await call(pub)).json.teams[0].total, 15);
  const st = await call(admin, { key: "pw" });
  assert.equal(st.json.adj.length, 1);
  assert.equal((await call(admin, { method: "POST", key: "pw", body: { action: "delAdj", aid: r.json.adj.id } })).code, 200);
  assert.equal((await call(pub)).json.teams.length, 0);
  assert.equal((await call(admin, { method: "POST", key: "pw", body: { action: "addAdj", adj: { n: "Kyros", pts: 0 } } })).code, 400);
  assert.equal((await call(admin, { method: "POST", key: "pw", body: { action: "saveEvent", id: "acarrenoir", rev: 0, rec: { award: true } } })).code, 200);
});

test("fixed points entries: Batch Money Collection and Cheering are recognised (also when saved earlier)", async () => {
  const read = (p) => fs.readFileSync(path.join(root, "public", p), "utf8");
  const EK = vm.runInNewContext(read("js/data.js") + ";" + read("js/core.js") + ";EK");
  assert.equal(EK.xgrp("xbmcelysium", null), "bmc");
  assert.equal(EK.xgrp("xcheer20261225", null), "cheer");
  assert.equal(EK.xgrp("xk3j9a", { name: "Batch Money Collection for EKAGRA’26" }), "bmc");
  assert.equal(EK.xgrp("xk3j9b", { name: "Cheering (10 Dec)" }), "cheer");
  assert.equal(EK.xgrp("xk3j9c", { name: "Quiz bonus" }), "");
  // the fixed ids fit the API's id rule, and a Batch Money Collection entry may have no date
  const clean = EKS.cleanEvent({ custom: true, name: "Batch Money Collection ~ Elysium’26", date: "", st: "done", card: { mode: "direct" }, dp: { Kyros: 100 } });
  assert.equal(clean.date, "");
  for (const id of ["xbmcelysium", "xbmcekagra", "xcheer20270107"]) assert.match(id, /^x[0-9a-z]{1,16}$/);
});

test("notice board: cleaned text, the 5 newest go to the public view", () => {
  assert.equal(EKS.cleanNote({ text: "   " }), null);
  assert.deepEqual(EKS.cleanNote({ text: "  Rangotsav\r\nmoves to 10 AM \u0007 ", imp: 1 }), { text: "Rangotsav\nmoves to 10 AM", imp: true });
  assert.equal(EKS.cleanNote({ text: "x".repeat(400) }).text.length, 280);
  const notes = Array.from({ length: 7 }, (_, i) => ({ id: "n" + i, at: 1000 + i, text: "Notice " + i, imp: i === 6 }));
  const v = EKS.publicView({ ev: {}, cfg: {}, adj: [], notes }, 1);
  assert.deepEqual(v.notes.map((n) => n.text), ["Notice 6", "Notice 5", "Notice 4", "Notice 3", "Notice 2"]);
  assert.equal(v.notes[0].imp, true);
  assert.equal(v.notes[0].id, undefined);   // ids stay in the scoring site
});

test("API: notices can be posted and deleted", async () => {
  process.env.ADMIN_PASSCODE = "pw"; process.env.KV_REST_API_URL = "https://fake.upstash"; process.env.KV_REST_API_TOKEN = "t";
  globalThis.fetch = fakeRedis();
  const admin = require(path.join(root, "api/admin.js")), pub = require(path.join(root, "api/public.js"));
  const r = await call(admin, { method: "POST", key: "pw", body: { action: "addNote", note: { text: "Cricket final at 4 PM", imp: true } } });
  assert.equal(r.code, 200);
  assert.match(r.json.note.id, /^n[0-9a-z]+$/);
  assert.deepEqual((await call(pub)).json.notes.map((n) => [n.text, n.imp]), [["Cricket final at 4 PM", true]]);
  assert.equal((await call(admin, { key: "pw" })).json.notes.length, 1);
  assert.equal((await call(admin, { method: "POST", key: "pw", body: { action: "addNote", note: { text: " " } } })).code, 400);
  assert.equal((await call(admin, { method: "POST", key: "pw", body: { action: "delNote", nid: "bad id" } })).code, 400);
  // a notice corrected: same id and time, new text, still one notice
  const e = await call(admin, { method: "POST", key: "pw", body: { action: "editNote", nid: r.json.note.id, note: { text: "Cricket final at 5 PM", imp: false } } });
  assert.equal(e.code, 200);
  assert.deepEqual([e.json.note.id, e.json.note.at, e.json.note.text, e.json.note.imp], [r.json.note.id, r.json.note.at, "Cricket final at 5 PM", false]);
  assert.deepEqual((await call(pub)).json.notes.map((n) => [n.text, n.imp]), [["Cricket final at 5 PM", false]]);
  assert.equal((await call(admin, { method: "POST", key: "pw", body: { action: "editNote", nid: r.json.note.id, note: { text: "" } } })).code, 400);
  assert.equal((await call(admin, { method: "POST", key: "pw", body: { action: "editNote", nid: "n" + "zzzz9", note: { text: "x" } } })).code, 404);
  assert.equal((await call(admin, { method: "POST", key: "pw", body: { action: "delNote", nid: r.json.note.id } })).code, 200);
  assert.equal((await call(pub)).json.notes.length, 0);
  assert.equal((await call(admin, { method: "POST", key: "pw", body: { action: "addNote", note: { text: "x" } } })).code, 200);
});

const EKM = require(path.join(root, "public/js/sports.js"));

test("match scores: sports, rulebook defaults and cleaning", () => {
  assert.deepEqual(["Cricket (M/W)", "Kabbadi (M/W)", "Kho-Kho (M/W)", "Tennis", "Table Tennis", "Marathon", "Iron-man/woman", "Athletics", "Swimming", "PUBG: BATTLEGROUND", "Chess"].map(EKM.sportOf),
    ["cricket", "kabaddi", "khokho", "tennis", "", "", "", "", "", "", ""]);
  const ov = (div, fin) => EKM.newMatch("cricket", { ev: "e1", div, fin }).sc.ov;
  assert.deepEqual([ov("Men", false), ov("Men", true), ov("Women", false), ov("Women", true)], [6, 8, 3, 5]);
  assert.deepEqual(plain(EKM.newMatch("volleyball", { ev: "e1", fin: true }).sc), { to: 15, bo: 3, s: [[0, 0], [0, 0], [0, 0]] });
  // throwball: one set of 21, the final best of 3 sets of 21
  assert.deepEqual(plain(EKM.newMatch("throwball", { ev: "e1" }).sc), { to: 21, bo: 1, s: [[0, 0]] });
  assert.deepEqual(plain(EKM.newMatch("throwball", { ev: "e1", fin: true }).sc), { to: 21, bo: 3, s: [[0, 0], [0, 0], [0, 0]] });
  assert.equal(EKM.newMatch("tennis", { ev: "e1", fin: EKM.isFinal("Final") }).sc.first, 4);
  assert.equal(EKM.isFinal("Semi-final 2"), false);
  assert.equal(EKM.clean({ sp: "athletics", ev: "e1" }), null);
  assert.equal(EKM.clean({ sp: "chess", ev: "e1" }), null);
  assert.equal(EKM.clean({ sp: "cricket", ev: "bad id" }), null);
  const c = EKM.clean({ sp: "cricket", ev: "e1", a: "A", b: "B", st: "weird", sc: { ov: 99, inn: [{ r: -4, w: 15, b: "7" }] } });
  assert.equal(c.st, "up");
  assert.deepEqual(plain(c.sc), { ov: 50, bat: "a", i: 0, inn: [{ r: 0, w: 10, b: 7 }, { r: 0, w: 0, b: 0 }] });
});

test("match scores: results as each sport reads them (overall scores typed in)", () => {
  const cr = (inn, i, st, bat) => EKM.info({ sp: "cricket", a: "Centaurians", b: "Valerians", st: st || "live", sc: { ov: 8, bat: bat || "a", i, inn } });
  assert.equal(cr([{ r: 56, w: 4, b: 48 }, { r: 42, w: 5, b: 31 }], 1).text, "Valerians need 15 runs from 17 balls");
  const won = cr([{ r: 56, w: 4, b: 48 }, { r: 57, w: 3, b: 40 }], 1);
  assert.equal(won.text, "Valerians won by 7 wickets"); assert.equal(won.win, "b");
  assert.equal(cr([{ r: 56, w: 4, b: 48 }, { r: 42, w: 8, b: 48 }], 1).text, "Centaurians won by 14 runs");
  assert.equal(cr([{ r: 56, w: 4, b: 48 }, { r: 56, w: 10, b: 40 }], 1).text, "Match tied");
  assert.equal(cr([{ r: 30, w: 10, b: 29 }, { r: 0, w: 0, b: 0 }], 0).text, "Innings break · Valerians need 31 runs to win");
  assert.equal(cr([{ r: 20, w: 1, b: 9 }, { r: 0, w: 0, b: 0 }], 0, "live", "b").text, "Valerians batting · 1.3 of 8 overs");
  const sets = EKM.info({ sp: "volleyball", a: "A", b: "B", st: "live", sc: { to: 15, bo: 3, s: [[15, 12], [13, 15], [16, 14]] } });
  assert.equal(sets.text, "A won 2 – 1 (15–12, 13–15, 16–14)");
  assert.equal(EKM.info({ sp: "volleyball", a: "A", b: "B", st: "live", sc: { to: 15, bo: 3, s: [[15, 12], [10, 8], [0, 0]] } }).text, "Set 2 · 10 – 8");
  assert.equal(EKM.info({ sp: "throwball", a: "A", b: "B", st: "done", sc: { to: 21, bo: 1, s: [[19, 17]] } }).text, "A won by 2 points");   // final as typed: the margin
  assert.equal(EKM.setWin([21, 20], 21), -1);   // win by 2
  assert.equal(EKM.info({ sp: "tennis", a: "A", b: "B", st: "live", sc: { first: 3, g: [2, 2], p: [0, 0] } }).text, "Games 2 – 2");
  assert.equal(EKM.info({ sp: "tennis", a: "A", b: "B", st: "done", sc: { first: 4, g: [3, 2], p: [0, 0] } }).text, "A won by 1 game");
  assert.equal(EKM.info({ sp: "basketball", a: "A", b: "B", st: "done", sc: { a: 34, b: 28 } }).text, "A won by 6 points");
  assert.equal(EKM.info({ sp: "football", a: "A", b: "B", st: "done", sc: { a: 1, b: 2 } }).text, "B won by 1 goal");
  assert.equal(EKM.info({ sp: "tennikoit", a: "A", b: "B", st: "live", sc: { to: 21, bo: 1, s: [[21, 8]] } }).text, "A won by 13 points");
  const fb = EKM.info({ sp: "football", a: "A", b: "B", st: "done", sc: { a: 1, b: 1, pa: 2, pb: 3, per: "Full time" } });
  assert.equal(fb.text, "B won on penalties 3 – 2");
});

test("API: matches save on their own, with conflicts, and Enigma leaves match scores shown", async () => {
  process.env.ADMIN_PASSCODE = "pw"; process.env.KV_REST_API_URL = "https://fake.upstash"; process.env.KV_REST_API_TOKEN = "t";
  globalThis.fetch = fakeRedis();
  const admin = require(path.join(root, "api/admin.js")), pub = require(path.join(root, "api/public.js"));
  const post = (body) => call(admin, { method: "POST", key: "pw", body });
  const m = EKM.newMatch("basketball", { ev: "e1abc", name: "Final", fin: true, a: "Kyros", b: "Valerians" });
  m.st = "live"; m.sc.a = 10;
  const r = await post({ action: "saveMatch", m, rev: 0 });
  assert.equal(r.code, 200); assert.match(r.json.m.id, /^m[0-9a-z]+$/); assert.equal(r.json.m.rev, 1);
  const id = r.json.m.id;
  assert.equal((await post({ action: "saveMatch", m: Object.assign({}, r.json.m, { sc: Object.assign({}, m.sc, { a: 12 }) }), rev: 1 })).code, 200);
  const stale = await post({ action: "saveMatch", m: Object.assign({}, r.json.m, { sc: Object.assign({}, m.sc, { a: 99 }) }), rev: 1 });
  assert.equal(stale.code, 409); assert.equal(stale.json.m.sc.a, 12);
  let p = (await call(pub)).json;
  assert.deepEqual(p.mt.map((x) => [x.id, x.st, x.sc.a]), [[id, "live", 12]]);
  assert.equal((await post({ action: "saveMatch", m: { sp: "chess", ev: "e1abc" }, rev: 0 })).code, 400);
  assert.equal((await post({ action: "saveConfig", cfg: { powers: { ENIGMA: "Kyros" }, enigma: true }, rev: 0 })).code, 200);
  p = (await call(pub)).json;
  assert.equal(p.mt[0].h, undefined); assert.equal(p.mt[0].sc.a, 12);   // Enigma covers placings and points, not match scores
  assert.equal((await post({ action: "saveMatch", m: Object.assign({}, r.json.m, { id, st: "done", sc: Object.assign({}, m.sc, { a: 12 }) }), rev: 2 })).code, 200);
  p = (await call(pub)).json;
  assert.equal(p.mt[0].st, "done"); assert.equal(p.mt[0].h, undefined); assert.equal(p.mt[0].sc.a, 12);   // …live or final
  assert.equal((await post({ action: "delMatch", mid: id, rev: 2 })).code, 409);   // someone saved since
  assert.equal((await post({ action: "delMatch", mid: id, rev: 3 })).code, 200);
  assert.equal((await call(pub)).json.mt.length, 0);
  assert.equal((await post({ action: "saveMatch", m: Object.assign({}, m, { id }), rev: 3 })).code, 409);   // deleted meanwhile
});

test("individual events (Athletics, Swimming): one per division, results kept and hidden by Enigma", () => {
  const read = (p) => fs.readFileSync(path.join(root, "public", p), "utf8");
  const EK = vm.runInNewContext(read("js/data.js") + ";" + read("js/core.js") + ";EK");
  const keys = (n) => plain(EK.subs(n).flatMap((g) => g.l.map((x) => x.k)));
  assert.deepEqual(keys("Athletics").slice(0, 4), ["1500m · Men", "800m · Women", "400m · Men", "400m · Women"]);
  assert.ok(keys("Athletics").includes("4 × 100m Mixed Relay") && keys("Athletics").includes("Javelin Throw · Women"));
  assert.equal(keys("Athletics").length, 19);
  assert.deepEqual(keys("Swimming"), ["25-metre stroke event · Men", "25-metre freestyle · Women", "50-metre freestyle · Men", "2 × 50-metre relay · Men", "2 × 25-metre relay · Women", "4 × 25-metre mixed relay"]);
  assert.equal(EK.subs("Swimming")[0].l.find((x) => x.d === "Women" && /relay/.test(x.k)).o, "2 × 50-metre relay · Women");   // its result saved under the old name still shows
  assert.equal(EK.subs("Cricket (M/W)"), null);
  const rec = EKS.cleanEvent({ st: "done", sub: { "100m · Men": ["Kyros", "Valerians", "", "extra"], "200m · Men": ["", "", ""], bad: "x" } });
  assert.deepEqual(plain(rec.sub), { "100m · Men": ["Kyros", "Valerians", ""] });
  const v = EKS.publicView({ ev: { e1: rec }, cfg: { powers: { ENIGMA: "Kyros" }, enigma: true }, adj: [] }, 1);
  assert.deepEqual(plain(v.ev.e1.sub["100m · Men"]), [{ n: "Kyros" }, { n: "Valerians" }, { n: "" }]);   // placings only: Enigma leaves them
});

test("held categories: left out of the public view and its totals until revealed; the full totals keep them", () => {
  const st = {
    ev: { e1: ev({ rounds: [round({ A: 10, B: 7, C: 3 })] }), e2: ev({ rounds: [round({ A: 1, B: 9, C: 5 })] }) },
    cfg: { hold: [1], hid: ["e1"] },
    adj: [{ n: "A", pts: 5, ev: "e1" }, { n: "C", pts: 4 }],
    mt: [{ id: "m1", ev: "e1", sp: "cricket", a: "A", b: "B" }, { id: "m2", ev: "e2", sp: "cricket", a: "A", b: "C" }],
  };
  const v = EKS.publicView(st);
  assert.deepEqual(Object.keys(v.ev), ["e2"]);
  assert.deepEqual(v.teams.map((t) => [t.n, t.total]), [["B", 50], ["C", 34], ["A", 20]]);   // e1 and the adjustment tied to it are left out
  assert.deepEqual(v.mt.map((m) => m.id), ["m2"]);
  const all = EKS.overall(st);
  assert.deepEqual(["A", "B", "C"].map((n) => all[n].total), [75, 80, 54]);
  const shown = EKS.publicView(Object.assign({}, st, { cfg: { hold: [], hid: ["e1"] } }));   // unticked: everything shows again
  assert.deepEqual(Object.keys(shown.ev).sort(), ["e1", "e2"]);
  assert.deepEqual(EKS.cleanCfg({ hold: [1, "1", 3, 99], hid: ["eabc", "bad id"] }).hold, [1, 3]);
  assert.deepEqual(EKS.cleanCfg({ hold: [], hid: ["eabc"] }).hid, []);
});

test("Enigma: an event placed by points gives every team's placing (the hidden team's too), never its points", () => {
  const dpEv = (dp) => ({ st: "done", card: EKS.cleanCard({ mode: "direct", div: [] }), dp, teams: [], rounds: [] });
  const st = { ev: { e1: dpEv({ A: 50, H: 30, B: 20 }), e2: dpEv({ A: 20, H: 60 }) }, cfg: { enigma: true, powers: { ENIGMA: "H" } } };
  const v = EKS.publicView(st);
  assert.deepEqual(v.ev.e1.top, ["A"]);
  assert.deepEqual(v.ev.e2.top, ["H"]);
  assert.deepEqual(plain(v.ev.e1.rk), { A: 1, H: 2, B: 3 });
  assert.equal(JSON.stringify(v.ev.e2).includes("60"), false);
  assert.equal(EKS.publicView({ ev: st.ev, cfg: {} }).ev.e1.top, undefined);   // only while Enigma is on
});

test("live days: the days and groups, settings keep them, they go off after the day (India time)", () => {
  const read = (p) => fs.readFileSync(path.join(root, "public", p), "utf8");
  const EK = vm.runInNewContext(read("js/data.js") + ";" + read("js/core.js") + ";EK");
  assert.deepEqual(Array.from(EK.days, (x) => x.k), ["c2s0d1", "c2s1d1", "c2s2d1", "c2s0d2", "c2s1d2", "c2s2d2", "c0d1", "c0d2", "c0d3", "c1d1", "c1d2", "indoor", "athletics", "esports"]);
  assert.deepEqual(Array.from(EK.days.filter((x) => x.c === 2), (x) => x.n + " · " + x.day), ["Carré Noir · Day 1", "साहित्य · Day 1", "வாகை சூடவா · Day 1", "Carré Noir · Day 2", "साहित्य · Day 2", "வாகை சூடவா · Day 2"]);   // literature: one per section
  assert.equal(EK.days.filter((x) => x.c === 2).reduce((n, x) => n + x.ids.length, 0), EK.order.filter((e) => e.c === 2).length);
  EK.days.forEach((x) => { assert.ok(x.ids.length > 0); x.ids.forEach((id) => assert.equal(EK.byId[id].d, x.d)); });
  const on = Date.parse("2026-12-30T10:00:00+05:30");
  assert.equal(EK.dayOn({ c2d1: on }, "c2d1", Date.parse("2026-12-30T23:30:00+05:30")), true);
  assert.equal(EK.dayOn({ c2d1: on }, "c2d1", Date.parse("2026-12-31T00:10:00+05:30")), false);
  assert.equal(EK.dayOn({}, "c2d1", on), false);
  assert.deepEqual(EKS.cleanCfg({ live: { c2d1: on, "BAD KEY": 5, indoor: "x" } }).live, { c2d1: on });
  assert.deepEqual(EKS.publicView({ cfg: { live: { esports: on } } }).ld, { esports: on });
});

test("Upcoming tag: kept only while the event has not started, and shown in the public view", () => {
  assert.equal(EKS.cleanEvent({ st: "up", soon: true }).soon, true);
  assert.equal(EKS.cleanEvent({ st: "live", soon: true }).soon, undefined);
  assert.equal(EKS.cleanEvent({ st: "done", soon: true }).soon, undefined);
  const v = EKS.publicView({ ev: { e1: { st: "up", soon: true }, e2: { st: "live", soon: true }, e3: { st: "up" } } });
  assert.equal(v.ev.e1.soon, true);
  assert.equal(v.ev.e2.soon, undefined);
  assert.equal(v.ev.e3.soon, undefined);
});

test("Completed: the completion time is kept only for completed events, and the public view carries it", () => {
  assert.equal(EKS.cleanEvent({ st: "done", dn: 1766200000000 }).dn, 1766200000000);
  assert.equal(EKS.cleanEvent({ st: "live", dn: 1766200000000 }).dn, undefined);
  assert.equal(EKS.cleanEvent({ st: "done", dn: 5, nolv: true }).nolv, true);
  const v = EKS.publicView({ ev: { e1: { st: "done", dn: 1766200000000 }, e2: { st: "done", at: 1766100000000, nolv: true }, e3: { st: "live" } } });
  assert.equal(v.ev.e1.dn, 1766200000000);
  assert.equal(v.ev.e2.dn, 1766100000000);   // saved before dn existed: its last save
  assert.equal(v.ev.e2.nolv, true);
  assert.equal(v.ev.e3.dn, undefined);
});

test("Surprise Event entries are their own group, like Cheering and Ace of the Day", () => {
  const EK = vm.runInNewContext(read("js/data.js") + ";" + read("js/core.js") + ";EK");
  assert.equal(EK.xgrp("xsur20261220", {}), "sur");
  assert.equal(EK.xgrp("x9", { name: "Surprise Event (20 Dec)" }), "sur");
  assert.equal(EK.xgrp("xace20261220", {}), "ace");
});

test("basketball: the quarter shows with a live score, not once it is final", () => {
  const EKM = require(path.join(root, "public/js/sports.js"));
  const m = EKM.clean(Object.assign(EKM.newMatch("basketball", { ev: "eabc", name: "Match 1", a: "Kyros", b: "Valerians" }), { st: "live" }));
  m.sc.a = 34; m.sc.b = 28; m.sc.per = "Quarter 3";
  assert.equal(EKM.clean(m).sc.per, "Quarter 3");
  assert.equal(EKM.line(m), "Kyros 34 – 28 Valerians · Quarter 3");
  m.st = "done";
  assert.equal(EKM.line(m), "Kyros 34 – 28 Valerians");
  assert.equal(EKM.info(m).text, "Kyros won by 6 points");
});

/* ---------- knockout fixtures (bracket.js) ---------- */
const EKB = require(path.join(root, "public/js/bracket.js"));
const EKMb = require(path.join(root, "public/js/sports.js"));
let midN = 0;
/* what the API does with a sync plan: create / update / reset / remove matches */
function applySync(T, mts) {
  const p = EKB.sync(T, mts), gone = new Set(p.remove.map((m) => m.id));
  let out = mts.filter((m) => !gone.has(m.id));
  const put = (m) => { const i = out.findIndex((x) => x.id === m.id); if (i >= 0) out[i] = m; else out.push(m); };
  p.update.forEach(put); p.reset.filter((m) => !gone.has(m.id)).forEach(put);
  p.create.forEach((m) => put(Object.assign(m, { id: "m" + (++midN), c: midN })));
  return { mts: out, p };
}
const finish = (mts, T, key, winner, sc) => mts.map((m) => {
  if (m.kt !== T.id || m.kg !== key) return m;
  const o = JSON.parse(JSON.stringify(m)); o.st = "done";
  if (sc) o.sc = Object.assign(o.sc, sc); else { o.sc.a = o.a === winner ? 50 : 40; o.sc.b = o.b === winner ? 50 : 40; }
  return o;
});
const T8 = () => ({ id: "tbb01", sp: "basketball", ev: "ebb", div: "Men", slots: ["A", "B", "C", "D", "E", "F", "G", "H"], third: false, show: true, sch: {} });

test("bracket: seeding spreads byes to the top seeds", () => {
  assert.deepEqual(EKB.seedPos(8), [1, 8, 4, 5, 2, 7, 3, 6]);
  assert.deepEqual(EKB.build(["S1", "S2", "S3", "S4", "S5", "S6"]), ["S1", "", "S4", "S5", "S2", "", "S3", "S6"]);
  assert.deepEqual(EKB.build(["S1", "S2", "S3"]), ["S1", "", "S2", "S3"]);
  assert.equal(EKB.build(["a", "b", "c", "d", "e", "f", "g", "h", "i"]).length, 16);
  assert.equal(EKB.clean({ sp: "basketball", ev: "ebb", slots: ["A", "B", "C"] }), null);   // not a power of two
  assert.deepEqual(EKB.clean({ sp: "basketball", ev: "ebb", slots: ["A", "A", "B", ""] }).slots, ["A", "", "B", ""]);   // a team appears once
});

test("bracket: the brief's 8-team example fills the semi-finals and the final by itself", () => {
  const T = T8();
  let { mts } = applySync(T, []);
  let B = EKB.resolve(T, mts);
  assert.deepEqual(B.rounds.map((r) => r.name), ["Quarter-finals", "Semi-finals", "Final"]);
  assert.deepEqual(B.rounds[0].games.map((g) => [g.no, g.st, g.A.t, g.B.t]), [[1, "up", "A", "B"], [2, "up", "C", "D"], [3, "up", "E", "F"], [4, "up", "G", "H"]]);
  assert.deepEqual(B.rounds[1].games.map((g) => [g.no, g.st, g.A.wait, g.B.wait]), [[5, "wait", "Winner – Match 1", "Winner – Match 2"], [6, "wait", "Winner – Match 3", "Winner – Match 4"]]);
  assert.equal(mts.length, 4); assert.deepEqual(mts.map((m) => m.name), ["Quarter-final 1", "Quarter-final 2", "Quarter-final 3", "Quarter-final 4"]);
  for (const [k, w] of [["0-0", "A"], ["0-1", "D"], ["0-2", "E"], ["0-3", "H"]]) ({ mts } = applySync(T, finish(mts, T, k, w)));
  B = EKB.resolve(T, mts);
  assert.deepEqual(B.rounds[1].games.map((g) => [g.st, g.A.t, g.B.t]), [["ready", "A", "D"], ["ready", "E", "H"]]);
  assert.deepEqual(B.rounds[0].games.map((g) => g.l), ["B", "C", "F", "G"]);   // eliminated
  assert.equal(mts.length, 6);
  assert.deepEqual(EKB.sync(T, mts), { create: [], update: [], reset: [], remove: [] });   // nothing left to do: no team advances twice
  ({ mts } = applySync(T, finish(mts, T, "1-0", "D"))); ({ mts } = applySync(T, finish(mts, T, "1-1", "E")));
  B = EKB.resolve(T, mts);
  assert.deepEqual([B.final.st, B.final.A.t, B.final.B.t, B.final.m.fin, B.final.m.name], ["ready", "D", "E", true, "Final"]);
  ({ mts } = applySync(T, finish(mts, T, "2-0", "E")));
  B = EKB.resolve(T, mts);
  assert.deepEqual([B.champion, B.runnerUp], ["E", "D"]);
  assert.deepEqual(EKB.placings(B), { E: 1, D: 2 });
});

test("bracket: byes send teams straight through (6, 5 and 3 teams)", () => {
  const T = Object.assign(T8(), { slots: EKB.build(["S1", "S2", "S3", "S4", "S5", "S6"]) });
  let { mts } = applySync(T, []);
  let B = EKB.resolve(T, mts);
  assert.deepEqual(B.rounds[0].games.map((g) => [g.st, g.no || 0]), [["bye", 0], ["up", 1], ["bye", 0], ["up", 2]]);
  assert.deepEqual(B.rounds[1].games.map((g) => [g.A.t || g.A.wait, g.B.t || g.B.wait]), [["S1", "Winner – Match 1"], ["S2", "Winner – Match 2"]]);
  assert.equal(mts.length, 2);
  ({ mts } = applySync(T, finish(mts, T, "0-1", "S5")));
  assert.deepEqual(EKB.resolve(T, mts).rounds[1].games[0].st, "ready");
  assert.equal(mts.find((m) => m.kg === "1-0").a + " v " + mts.find((m) => m.kg === "1-0").b, "S1 v S5");
  const T5 = Object.assign(T8(), { id: "tbb05", slots: EKB.build(["P1", "P2", "P3", "P4", "P5"]) });
  B = EKB.resolve(T5, []);
  assert.deepEqual(B.rounds[0].games.map((g) => g.st), ["bye", "up", "bye", "bye"]);
  assert.deepEqual(B.rounds[1].games.map((g) => [g.st, g.A.t || g.A.wait, g.B.t || g.B.wait]), [["wait", "P1", "Winner – Match 1"], ["ready", "P2", "P3"]]);
  const T3 = Object.assign(T8(), { id: "tbb03", slots: EKB.build(["Q1", "Q2", "Q3"]) });
  B = EKB.resolve(T3, []);
  assert.deepEqual([B.rounds[0].games.map((g) => g.st), B.final.A.t, B.final.B.wait], [["bye", "up"], "Q1", "Winner – Match 1"]);
});

test("bracket: a corrected result moves the right team on and clears what depended on it", () => {
  const T = T8();
  let { mts } = applySync(T, []);
  for (const [k, w] of [["0-0", "A"], ["0-1", "D"]]) ({ mts } = applySync(T, finish(mts, T, k, w)));
  // correct Quarter-final 1 (B won) before the semi-final starts: the semi-final simply changes team
  let r = applySync(T, finish(mts, T, "0-0", "B"));
  assert.deepEqual([r.p.update.length, r.p.reset.length], [1, 0]);
  mts = r.mts;
  let sf = mts.find((m) => m.kg === "1-0"); assert.deepEqual([sf.a, sf.b, sf.st], ["B", "D", "up"]);
  // the semi-final is played, then Quarter-final 2 is corrected: the semi-final is listed to be reset, with the new team
  ({ mts } = applySync(T, finish(mts, T, "1-0", "D")));
  const fixed = finish(mts, T, "0-1", "C"), p = EKB.sync(T, fixed);
  assert.equal(p.reset.length, 1); assert.deepEqual([p.reset[0].a, p.reset[0].b, p.reset[0].st, p.reset[0].sc.a], ["B", "C", "up", 0]);
  mts = applySync(T, fixed).mts;
  assert.equal(EKB.resolve(T, mts).rounds[1].games[0].st, "ready");
  // a quarter-final put back to "not started": the semi-final it fed has no second team any more and goes away
  const back = mts.map((m) => (m.kg === "0-0" ? Object.assign(JSON.parse(JSON.stringify(m)), { st: "up", sc: { a: 0, b: 0, per: "", pa: null, pb: null } }) : m));
  const p2 = EKB.sync(T, back);
  assert.deepEqual([p2.remove.map((m) => m.kg), p2.reset.length], [["1-0"], 0]);
});

test("bracket: a tie waits for the organisers to declare the winner; third place; linking matches", () => {
  const T = Object.assign(T8(), { slots: ["A", "B", "C", "D"], third: true });
  let { mts } = applySync(T, []);
  mts = finish(mts, T, "0-0", "", { a: 30, b: 30 });
  let B = EKB.resolve(T, mts);
  assert.deepEqual([B.rounds[0].games[0].st, B.final.A.wait], ["tie", "Winner – Match 1"]);
  mts = mts.map((m) => (m.kg === "0-0" ? Object.assign({}, m, { w: "b" }) : m));
  ({ mts } = applySync(T, finish(mts, T, "0-1", "C")));
  B = EKB.resolve(T, mts);
  assert.deepEqual([B.final.A.t, B.final.B.t, B.third.A.t, B.third.B.t, B.third.name], ["B", "C", "A", "D", "Third-place match"]);
  ({ mts } = applySync(T, finish(mts, T, "T", "D")));
  ({ mts } = applySync(T, finish(mts, T, "1-0", "C")));
  assert.deepEqual(EKB.placings(EKB.resolve(T, mts)), { C: 1, B: 2, D: 3 });
  // an existing match of the same event, division and teams is linked instead of a new one; a second link to one game is dropped
  const T2 = Object.assign(T8(), { id: "tbb02", slots: ["K", "V", "Z", "G"] });
  const old = Object.assign(EKMb.newMatch("basketball", { ev: "ebb", name: "Match 1", div: "Men", a: "V", b: "K" }), { id: "mold1", c: 1, st: "done", sc: { a: 15, b: 9, per: "", pa: null, pb: null } });
  let s = EKB.sync(T2, [old]);
  assert.deepEqual([s.update.map((m) => [m.id, m.kg, m.sc.a]), s.create.length], [[["mold1", "0-0", 15]], 1]);
  const linked = applySync(T2, [old]).mts;
  assert.equal(EKB.resolve(T2, linked).final.A.t, "V");
  const dup = Object.assign(JSON.parse(JSON.stringify(linked.find((m) => m.kg === "0-1"))), { id: "mdup", c: 999 });
  assert.deepEqual(EKB.sync(T2, linked.concat(dup)).remove.map((m) => m.id), ["mdup"]);
});

test("API: knockout fixtures move winners on, ask before clearing played matches, and reach the website only when shown", async () => {
  process.env.ADMIN_PASSCODE = "pw"; process.env.KV_REST_API_URL = "https://fake.upstash"; process.env.KV_REST_API_TOKEN = "t";
  globalThis.fetch = fakeRedis();
  const admin = require(path.join(root, "api/admin.js")), pub = require(path.join(root, "api/public.js"));
  const post = (body) => call(admin, { method: "POST", key: "pw", body });
  const t0 = { sp: "basketball", ev: "ebb1", div: "Men", slots: ["A", "B", "C", "D"], third: false, show: false };
  let r = await post({ action: "saveTourney", t: t0, rev: 0 });
  assert.equal(r.code, 200); const T = r.json.t; assert.match(T.id, /^t[0-9a-z]+$/);
  assert.deepEqual(r.json.mt.map((m) => [m.name, m.a, m.b, m.kt === T.id]), [["Semi-final 1", "A", "B", true], ["Semi-final 2", "C", "D", true]]);
  assert.equal((await post({ action: "saveTourney", t: Object.assign({}, t0, { div: "Men" }), rev: 0 })).code, 400);   // one fixture per event and division
  const win = async (kg, w, extra) => {
    const st = (await call(admin, { key: "pw" })).json, m = st.mt.find((x) => x.kt === T.id && x.kg === kg);
    const o = Object.assign({}, m, { st: "done", sc: Object.assign({}, m.sc, { a: m.a === w ? 50 : 40, b: m.b === w ? 50 : 40 }) });
    return post(Object.assign({ action: "saveMatch", m: o, rev: m.rev }, extra || {}));
  };
  r = await win("0-0", "A"); assert.equal(r.code, 200);
  r = await win("0-1", "D"); assert.equal(r.code, 200);
  const fin = r.json.mt.find((m) => m.kg === "1-0");
  assert.deepEqual([fin.a, fin.b, fin.fin, fin.name, fin.st], ["A", "D", true, "Final", "up"]);
  // someone tries to change the final's teams: the fixture decides who plays
  r = await post({ action: "saveMatch", m: Object.assign({}, fin, { a: "Z" }), rev: fin.rev });
  assert.deepEqual([r.json.m.a, r.json.m.b], ["A", "D"]);
  assert.equal((await post({ action: "delMatch", mid: fin.id, rev: r.json.m.rev })).code, 400);   // cannot be deleted
  // the final is played, then Semi-final 1 is corrected: the scoring site is asked first, nothing is saved yet
  r = await win("1-0", "D"); assert.equal(r.code, 200);
  r = await win("0-0", "B"); assert.equal(r.code, 409); assert.deepEqual(r.json.confirm, ["Final (A vs D)"]);
  let st = (await call(admin, { key: "pw" })).json;
  assert.equal(st.mt.find((m) => m.kg === "1-0").st, "done");
  r = await win("0-0", "B", { cascade: true }); assert.equal(r.code, 200);
  const f2 = r.json.mt.find((m) => m.kg === "1-0");
  assert.deepEqual([f2.a, f2.b, f2.st, f2.sc.a, f2.id], ["B", "D", "up", 0, fin.id]);
  // the website sees the fixture only once it is shown
  let p = (await call(pub)).json;
  assert.deepEqual([p.kt.length, p.mt.find((m) => m.kg === "0-0").kt], [0, T.id]);
  st = (await call(admin, { key: "pw" })).json;
  const t1 = st.kt[0];
  r = await post({ action: "saveTourney", t: Object.assign({}, t1, { show: true, sch: { "1-0": { date: "2026-12-28", time: "5:00 PM", venue: "Main Court" } } }), rev: t1.rev });
  assert.equal(r.code, 200);
  p = (await call(pub)).json;
  assert.deepEqual([p.kt.length, p.kt[0].slots, p.kt[0].sch["1-0"].venue], [1, ["A", "B", "C", "D"], "Main Court"]);
  assert.equal((await post({ action: "saveTourney", t: Object.assign({}, r.json.t, { slots: ["B", "A", "C", "D"] }), rev: r.json.t.rev })).code, 400);   // started: order fixed
  // reset: every result cleared, the first round starts again
  r = await post({ action: "resetTourney", tid: T.id, rev: r.json.t.rev });
  assert.equal(r.code, 200);
  assert.deepEqual(r.json.mt.filter((m) => m.kt === T.id).map((m) => [m.kg, m.st, m.a, m.b]), [["0-0", "up", "A", "B"], ["0-1", "up", "C", "D"]]);
  // delete: played matches would stay as ordinary matches; unplayed ones go
  await win("0-0", "A");
  st = (await call(admin, { key: "pw" })).json;
  r = await post({ action: "delTourney", tid: T.id, rev: st.kt[0].rev });
  assert.equal(r.code, 200);
  assert.deepEqual([r.json.kt.length, r.json.mt.map((m) => [m.name, m.kt || "", m.st])], [0, [["Semi-final 1", "", "done"]]]);
});

/* the five draws on the live site on 24 Dec 2026, as stored (order = when each match was added) */
const LIVE24 = (() => {
  const K = (o) => Object.assign({ fin: /^final$/i.test(o.name), note: "" }, o);
  const cr = (bat, r1, w1, r2, w2, ov) => ({ ov, bat, i: 1, inn: [{ r: r1, w: w1, b: ov * 6 }, { r: r2, w: w2, b: ov * 6 }] });
  const pt = (a, b) => ({ a, b, per: "", pa: null, pb: null });
  return [
    K({ id: "mt1", c: 1, ev: "etk", sp: "tennikoit", div: "", name: "Semi Final", st: "done", a: "Zephyrians", b: "Valerians", sc: { to: 21, bo: 1, s: [[21, 4]] } }),
    K({ id: "mt2", c: 2, ev: "etk", sp: "tennikoit", div: "", name: "Semi Final", st: "done", a: "Centaurians", b: "Kyros", sc: { to: 21, bo: 1, s: [[21, 8]] } }),
    K({ id: "mt3", c: 3, ev: "etk", sp: "tennikoit", div: "", name: "Final", st: "done", a: "Centaurians", b: "Zephyrians", sc: { to: 21, bo: 3, s: [[24, 22], [12, 21], [19, 21]] } }),
    K({ id: "mc1", c: 4, ev: "ecr", sp: "cricket", div: "Women", name: "Match 1", st: "done", a: "Zephyrians", b: "Centaurians", sc: cr("a", 31, 2, 32, 3, 3) }),
    K({ id: "mc2", c: 5, ev: "ecr", sp: "cricket", div: "Men", name: "Match 1", st: "done", a: "Kyros", b: "Zephyrians", sc: cr("a", 64, 5, 46, 5, 6) }),
    K({ id: "mc3", c: 6, ev: "ecr", sp: "cricket", div: "Men", name: "Match 2", st: "done", a: "Azcardians", b: "Super Giants of Saveetha", sc: cr("a", 34, 3, 40, 0, 6) }),
    K({ id: "mc4", c: 7, ev: "ecr", sp: "cricket", div: "Women", name: "Match 2", st: "done", a: "Valerians", b: "Kyros", sc: cr("a", 26, 3, 27, 3, 3) }),
    K({ id: "mc5", c: 8, ev: "ecr", sp: "cricket", div: "Men", name: "Semi-final 1", st: "done", a: "Centaurians", b: "Valerians", sc: cr("b", 37, 5, 38, 0, 6) }),
    K({ id: "mc6", c: 9, ev: "ecr", sp: "cricket", div: "Men", name: "Semi-final 2", st: "done", a: "Super Giants of Saveetha", b: "Kyros", sc: cr("b", 36, 7, 37, 0, 6) }),
    K({ id: "mc7", c: 10, ev: "ecr", sp: "cricket", div: "Women", name: "Final", st: "done", a: "Centaurians", b: "Kyros", sc: cr("b", 21, 4, 23, 0, 5) }),
    K({ id: "mc8", c: 11, ev: "ecr", sp: "cricket", div: "Men", name: "Final", st: "done", a: "Super Giants of Saveetha", b: "Centaurians", sc: cr("b", 44, 6, 45, 3, 8) }),
    K({ id: "mb1", c: 12, ev: "ebk", sp: "basketball", div: "Men", name: "Match 1", st: "done", a: "Super Giants of Saveetha", b: "Centaurians", sc: pt(15, 9) }),
    K({ id: "mb2", c: 13, ev: "ebk", sp: "basketball", div: "Men", name: "Match 2", st: "done", a: "Zephyrians", b: "Gregorians", sc: pt(8, 7) }),
    K({ id: "mb3", c: 14, ev: "ebk", sp: "basketball", div: "Women", name: "Match 1", st: "done", a: "Zephyrians", b: "Super Giants of Saveetha", sc: pt(7, 0) }),
    K({ id: "mb4", c: 15, ev: "ebk", sp: "basketball", div: "Men", name: "Semi-final 1", st: "done", a: "Valerians", b: "Super Giants of Saveetha", sc: pt(5, 8) }),
    K({ id: "mb5", c: 16, ev: "ebk", sp: "basketball", div: "Women", name: "Semi-final 1", st: "done", a: "Centaurians", b: "Zephyrians", sc: pt(2, 6) }),
    K({ id: "mb6", c: 17, ev: "ebk", sp: "basketball", div: "Men", name: "Semi-final 2", st: "done", a: "Zephyrians", b: "Kyros", sc: pt(2, 6) }),
    K({ id: "mb7", c: 18, ev: "ebk", sp: "basketball", div: "Women", name: "Semi-final 2", st: "live", a: "Kyros", b: "Valerians", sc: pt(2, 6) }),
    K({ id: "mb8", c: 19, ev: "ebk", sp: "basketball", div: "Men", name: "Final", st: "live", a: "Super Giants of Saveetha", b: "Kyros", sc: pt(0, 0) }),
  ];
})();
const SOS = "Super Giants of Saveetha";

test("bracket: the draws already played are worked out from their matches", () => {
  const of = (ev, div) => LIVE24.filter((m) => m.ev === ev && m.div === div);
  assert.deepEqual(EKB.infer(of("etk", "")).slots, ["Zephyrians", "Valerians", "Centaurians", "Kyros"]);
  assert.deepEqual(EKB.infer(of("ecr", "Women")).slots, ["Zephyrians", "Centaurians", "Valerians", "Kyros"]);
  assert.deepEqual(EKB.infer(of("ecr", "Men")).slots, ["Kyros", "Zephyrians", "Azcardians", SOS, "Centaurians", "", "Valerians", ""]);
  assert.deepEqual(EKB.infer(of("ebk", "Men")).slots, [SOS, "Centaurians", "Valerians", "", "Zephyrians", "Gregorians", "Kyros", ""]);
  assert.deepEqual(EKB.infer(of("ebk", "Women")).slots, ["Zephyrians", SOS, "Centaurians", "", "Kyros", "", "Valerians", ""]);
  // numbered in the order they were played: the bracket's Match 1 is the first match the organisers scored
  const nb = (ev, div) => { const l = of(ev, div), T = { id: "tinf1", sp: l[0].sp, ev, div, slots: EKB.infer(l).slots, third: false };
    return EKB.resolve(T, EKB.settle(T, l).mts).games.filter((g) => g.no).map((g) => g.m && g.m.name); };
  assert.deepEqual(nb("ecr", "Men"), ["Match 1", "Match 2", "Semi-final 2", "Semi-final 1", "Final"]);
  assert.deepEqual(nb("ebk", "Men"), ["Match 1", "Match 2", "Semi-final 1", "Semi-final 2", "Final"]);
  assert.match(EKB.infer([]).error, /no matches/);
  // a team that lost and then played again (not a knockout) is caught
  const odd = of("etk", "").concat([Object.assign({}, LIVE24[0], { id: "x9", c: 99, a: "Kyros", b: "Gregorians", st: "done", sc: { to: 21, bo: 1, s: [[21, 3]] } })]);
  assert.match(EKB.infer(odd).error || "", /appears twice/);
});

test("API: building a fixture from played matches links every round at once", async () => {
  process.env.ADMIN_PASSCODE = "pw"; process.env.KV_REST_API_URL = "https://fake.upstash"; process.env.KV_REST_API_TOKEN = "t";
  globalThis.fetch = fakeRedis();
  const admin = require(path.join(root, "api/admin.js")), pub = require(path.join(root, "api/public.js"));
  const post = (body) => call(admin, { method: "POST", key: "pw", body });
  for (const m of LIVE24) { const o = Object.assign({}, m); delete o.id; const r = await post({ action: "saveMatch", m: o, rev: 0 }); assert.equal(r.code, 200); }
  const all = (await call(admin, { key: "pw" })).json.mt;
  const expect = [["etk", "tennikoit", "", "Zephyrians", "Centaurians", 3], ["ecr", "cricket", "Women", "Centaurians", "Kyros", 3], ["ecr", "cricket", "Men", SOS, "Centaurians", 5],
    ["ebk", "basketball", "Men", "", "", 5], ["ebk", "basketball", "Women", "", "", 3]];
  for (const [ev, sp, div, champ, runner, n] of expect) {
    const own = all.filter((m) => m.ev === ev && m.div === div), inf = EKB.infer(own);
    const r = await post({ action: "saveTourney", t: { sp, ev, div, slots: inf.slots, third: inf.third, show: true }, rev: 0 });
    assert.equal(r.code, 200, sp + " " + div);
    const linked = r.json.mt.filter((m) => m.kt === r.json.t.id);
    assert.equal(linked.length, n, sp + " " + div + ": every match linked, none made");
    assert.equal(r.json.mt.length, all.length);
    const B = EKB.resolve(r.json.t, r.json.mt);
    assert.deepEqual([B.champion, B.runnerUp], [champ, runner], sp + " " + div);
  }
  const p = (await call(pub)).json;
  assert.equal(p.kt.length, 5);
  const bm = p.kt.find((t) => t.sp === "basketball" && t.div === "Men"), B = EKB.resolve(bm, p.mt);
  assert.deepEqual([B.final.st, B.final.A.t, B.final.B.t, B.final.m.name], ["live", SOS, "Kyros", "Final"]);
  const bw = p.kt.find((t) => t.sp === "basketball" && t.div === "Women"), W = EKB.resolve(bw, p.mt);
  assert.deepEqual([W.rounds[1].games.map((g) => g.st), W.final.A.t, W.final.B.wait], [["done", "live"], "Zephyrians", "Winner – Match 3"]);
});

test("API: a fixture set up by hand next to matches already played is rebuilt from them (Basketball Women, 24 Dec)", async () => {
  process.env.ADMIN_PASSCODE = "pw"; process.env.KV_REST_API_URL = "https://fake.upstash"; process.env.KV_REST_API_TOKEN = "t";
  globalThis.fetch = fakeRedis();
  const admin = require(path.join(root, "api/admin.js"));
  const post = (body) => call(admin, { method: "POST", key: "pw", body });
  const W = LIVE24.filter((m) => m.ev === "ebk" && m.div === "Women").map((m) => Object.assign({}, m, m.id === "mb7" ? { st: "done", sc: Object.assign({}, m.sc, { a: 8, b: 6 }) } : {}));
  for (const m of W) { const o = Object.assign({}, m); delete o.id; assert.equal((await post({ action: "saveMatch", m: o, rev: 0 })).code, 200); }
  // what happened on the live site: + Create fixture with the teams seeded, not the draw that was played
  let r = await post({ action: "saveTourney", t: { sp: "basketball", ev: "ebk", div: "Women", slots: ["Centaurians", "", "Valerians", SOS, "Zephyrians", "", "Kyros", ""], show: true }, rev: 0 });
  assert.deepEqual(r.json.mt.filter((m) => m.kt).map((m) => [m.kg, m.a, m.b, m.st]).sort(), [["0-1", "Valerians", SOS, "up"], ["1-1", "Zephyrians", "Kyros", "up"]]);
  const T = r.json.t, loose = r.json.mt.filter((m) => m.div === "Women" && !m.kt);
  assert.equal(EKB.resolve(T, r.json.mt).started, false);
  // Rebuild from the matches played: the played matches are linked in, the two made by the wrong draw go, the final is made
  const inf = EKB.infer(loose);
  r = await post({ action: "saveTourney", t: Object.assign({}, T, { slots: inf.slots }), rev: T.rev });
  assert.equal(r.code, 200);
  const women = r.json.mt.filter((m) => m.div === "Women");
  assert.deepEqual(women.map((m) => [m.kg, m.a, m.b, m.st]).sort(), [["0-0", "Zephyrians", SOS, "done"], ["1-0", "Centaurians", "Zephyrians", "done"], ["1-1", "Kyros", "Valerians", "done"], ["2-0", "Zephyrians", "Kyros", "up"]]);
  assert.ok(women.every((m) => m.kt === T.id));
  const B = EKB.resolve(r.json.t, r.json.mt);
  assert.deepEqual([B.final.st, B.final.A.t, B.final.B.t, B.final.m.fin], ["ready", "Zephyrians", "Kyros", true]);
});

test("public standings: each team's points carry when they were added (newest first on the main site)", () => {
  const ev = {
    eold: { st: "done", dn: 1000, at: 5000, manual: true, place: {}, teams: [{ n: "Kyros" }], bonus: [{ n: "Kyros", pts: 10, note: "x" }] },
    enew: { st: "done", dn: 3000, at: 3000, manual: true, place: {}, teams: [{ n: "Kyros" }], bonus: [{ n: "Kyros", pts: 5, note: "y" }] },
  };
  const adj = [{ n: "Kyros", pts: 2, ev: "", at: 4000 }, { n: "Kyros", pts: 1, ev: "", at: 2000 }, { n: "Kyros", pts: 3, ev: "eold", at: 9000 }];
  const t = EKS.publicView({ ev, adj, cfg: {} }, 1).teams.find((x) => x.n === "Kyros");
  const at = Object.fromEntries(t.ev.map((e) => [e.id, e.at]));
  assert.deepEqual(at, { eold: 1000, enew: 3000, "": 4000 });   // completed time, not a later save; an event's own adjustment does not move it
  assert.deepEqual(t.ev.slice().sort((a, b) => b.at - a.at).map((e) => e.id), ["", "enew", "eold"]);
});

test("settings: each live day keeps a time and venue, and the public view carries them", async () => {
  const c = EKS.cleanCfg({ ldv: { c2d1: { time: " 9:00 AM – 5:00 PM ", venue: "Main Auditorium" }, esports: { time: "", venue: "Lab 3" }, empty: { time: "", venue: "" }, "Bad Key!": { time: "x" } } });
  assert.deepEqual(c.ldv, { c2d1: { time: "9:00 AM – 5:00 PM", venue: "Main Auditorium" }, esports: { time: "", venue: "Lab 3" } });
  assert.deepEqual(EKS.publicView({ ev: {}, adj: [], cfg: c }, 1).ldv, c.ldv);
  process.env.ADMIN_PASSCODE = "pw"; process.env.KV_REST_API_URL = "https://fake.upstash"; process.env.KV_REST_API_TOKEN = "t";
  globalThis.fetch = fakeRedis();
  const admin = require(path.join(root, "api/admin.js"));
  const r = await call(admin, { method: "POST", key: "pw", body: { action: "saveConfig", cfg: { ldv: { c0d1: { time: "10 AM", venue: "Open Air Theatre" } } }, rev: 0 } });
  assert.equal(r.code, 200);
  assert.deepEqual(r.json.cfg.ldv, { c0d1: { time: "10 AM", venue: "Open Air Theatre" } });
});

test("surprise events: the id decides the group, so a surprise event can be named anything", () => {
  const EK = R.EK;
  assert.equal(EK.xgrp("xsurnm4k2a1b", { name: "Cheering Battle" }), "sur");
  assert.equal(EK.xgrp("xsur20261225", { name: "Surprise Event (25 Dec)" }), "sur");
  assert.equal(EK.xgrp("xcheer20261224", { name: "Anything" }), "cheer");
  // The Royal Deck: one entry per day, like Cheering and Ace of the Day (id first, else the name)
  assert.equal(EK.xgrp("xdeck20261227", null), "deck");
  assert.equal(EK.xgrp("xdeck20261227", { name: "Anything" }), "deck");
  assert.equal(EK.xgrp("xk3j9c", { name: "The Royal Deck (27 Dec)" }), "deck");
  assert.equal(EK.xgrp("xdecknm4k2a1b", { name: "King’s Decree" }), "deck");   // entries with a name of their own
  assert.match("xdeckn" + (1798000000000).toString(36), /^x[0-9a-z]{1,16}$/);
  assert.match("xdeck20270107", /^x[0-9a-z]{1,16}$/);
  assert.equal(EK.xgrp("xm1abc", { name: "Surprise Event 3" }), "sur");   // saved long ago under another id: by name
  assert.equal(EK.xgrp("xm1abc", { name: "Batch Money Collection ~ X" }), "bmc");
  const ev = { xsurnm4k2a1b: { st: "done", custom: true, name: "Treasure Hunt", date: "2026-12-25", teams: [], rounds: [], bonus: [{ n: "Kyros", pts: 30, note: "" }], manual: true, place: {} } };
  const v = EKS.publicView({ ev, adj: [], cfg: {} }, 1);
  assert.equal(v.ev.xsurnm4k2a1b.name, "Treasure Hunt");
  assert.equal(v.teams.find((t) => t.n === "Kyros").total, 30);
});

test("rules: Iron-man / Iron-woman place three (50 / 30 / 20) in each division", () => {
  const e = R.EK.order.find((x) => /iron/i.test(x.n));
  const c = JSON.parse(JSON.stringify(R.RULES.cardFor(e)));
  assert.deepEqual(c.pts, [50, 30, 20]);
  assert.deepEqual(c.div, ["Iron-man", "Iron-woman"]);
  assert.equal(c.jp, false);
  const r = EKS.computeEvent({ st: "done", card: c, teams: [], rounds: [], res: { "Iron-man": ["Kyros", "Valerians", "Zephyrians"], "Iron-woman": ["Centaurians", "Kyros", "Gregorians"] } }, {});
  const pts = Object.fromEntries(r.lines.reduce((m, l) => (m.set(l.n, (m.get(l.n) || 0) + l.pts), m), new Map()));
  assert.deepEqual(JSON.parse(JSON.stringify(pts)), { Kyros: 80, Valerians: 30, Zephyrians: 20, Centaurians: 50, Gregorians: 20 });
});

test("public view: adjustments not tied to an event, by batch and day, without the hidden batch", () => {
  const at = (d) => Date.parse(d + "T12:00:00+05:30");
  const adj = [{ n: "Kyros", pts: 10, ev: "", at: at("2026-12-25") }, { n: "Kyros", pts: -5, ev: "", at: at("2026-12-26") }, { n: "Kyros", pts: 7, ev: "", at: at("2026-12-26") },
    { n: "Valerians", pts: 3, ev: "e1somo2r", at: at("2026-12-26") }, { n: "Gregorians", pts: 9, ev: "", at: at("2026-12-26") }];
  const v = EKS.publicView({ ev: {}, adj, cfg: { powers: { ENIGMA: "Gregorians" }, enigma: true } }, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(v.xadj.Kyros)), { "2026-12-25": 10, "2026-12-26": 2 });
  assert.equal(v.xadj.Valerians, undefined);   // tied to an event: counted with that event
  assert.equal(v.xadj.Gregorians, undefined);   // Enigma: nothing of the hidden batch
});

test("Imperium Royale: CARDIVAL (150/125/100) and the Queen's Gambit (Minimum Rose 75 to each, Mr. and Ms. Rose 150)", () => {
  const EK = R.EK, cd = EK.order.find((e) => e.n === "CARDIVAL"), qg = EK.order.find((e) => e.n === "The Queen’s Gambit");
  assert.deepEqual([cd.c, cd.d, cd.t], [6, "2027-01-04", "12:00 – 4:00 PM"]);
  assert.deepEqual([qg.c, qg.d, qg.rd], [6, "2026-12-31", "2027-01-04"]);
  const cc = JSON.parse(JSON.stringify(R.RULES.cardFor(cd))), qc = JSON.parse(JSON.stringify(R.RULES.cardFor(qg)));
  assert.deepEqual([cc.mode, cc.pts, cc.jp, cc.qf], ["place", [150, 125, 100], false, undefined]);
  assert.deepEqual([qc.pts, qc.jp, qc.aw.map((a) => [a.n, a.pts]), qc.qf.map((q) => [q.k, q.pts])], [[], false, [["Mr. Rose", 150], ["Ms. Rose", 150]], [["min", 75]]]);
  // a card without qualifiers is saved exactly as before (no qf key), so events already saved see no change
  assert.equal("qf" in EKS.cleanCard(cc), false);
  const rec = EKS.cleanEvent({ st: "done", card: qc, aw: { mr: "Kyros", ms: "Zephyrians" }, qf: { min: ["Kyros", "Valerians", "Centaurians", "Kyros"], junk: ["x"] } });
  assert.deepEqual(JSON.parse(JSON.stringify(rec.qf)), { min: ["Kyros", "Valerians", "Centaurians"] });
  const r = EKS.computeEvent(rec, {}), tp = JSON.parse(JSON.stringify(r.tp));
  assert.deepEqual(tp, { Kyros: 225, Zephyrians: 150, Valerians: 75, Centaurians: 75 });
  const c2 = EKS.computeEvent(EKS.cleanEvent({ st: "done", card: cc, res: { "": ["Valerians", "SOS", "Kyros"] } }), {});
  assert.deepEqual(JSON.parse(JSON.stringify(c2.tp)), { Valerians: 150, SOS: 125, Kyros: 100 });
});

test("Men's volleyball: SOS 1 and SOS 2 (INV) show SOS's and the Invincibles' logos, and their placings go to Super Giants of Saveetha", () => {
  const read = (p) => fs.readFileSync(path.join(root, "public", p), "utf8");
  const EK = vm.runInNewContext(read("js/data.js") + ";" + read("js/core.js") + ";EK");
  assert.equal(EK.squad("SOS 1"), "Super Giants of Saveetha");
  assert.equal(EK.squad("SOS 2 (INV)"), "Invincibles");
  for (const n of ["SOS 1", "SOS 2 (INV)", "Super Giants of Saveetha", "Invincibles"]) assert.equal(EK.batch(n), "Super Giants of Saveetha", n);
  assert.equal(EK.batch("Kyros"), "Kyros");
  // a fixture won by SOS 2 (INV): Fill placings puts Super Giants of Saveetha 1st
  const T = { id: "tvb1", sp: "volleyball", ev: "e1", div: "Men", slots: ["SOS 2 (INV)", "Kyros"], third: false, show: true, sch: {} };
  const m = Object.assign(EKM.newMatch("volleyball", { ev: "e1", name: "Final", div: "Men", fin: true, a: "SOS 2 (INV)", b: "Kyros" }), { id: "m1", kt: "tvb1", kg: "0-0", st: "done", w: "a" });
  const B = EKB.resolve(T, [m]);
  assert.equal(B.champion, "SOS 2 (INV)");
  assert.deepEqual([B.champion, B.runnerUp].map((n) => EK.batch(n)), ["Super Giants of Saveetha", "Kyros"]);
});

test("Enigma: the hidden team's placings, special awards and jackpots show by name without points; direct points and points entries stay hidden", () => {
  const card = EKS.cleanCard({ mode: "place", div: ["Men", "Women"], pts: [50, 30], aw: [{ k: "bp", n: "Best Player", pts: 20 }], jp: true });
  const rec = { st: "done", card, res: { Men: ["SOS", "G"], Women: ["G", "K"] }, aw: { bp: "G" }, jp: { Women: { t: ["G"] } }, teams: [], rounds: [] };
  const pe = { st: "done", custom: true, name: "Cheering", card: EKS.cleanCard({ mode: "direct", div: [] }), dp: { G: 40, K: 10 }, teams: [], rounds: [] };
  const v = EKS.publicView({ ev: { e1: rec, xcheer20261228: pe }, cfg: { enigma: true, powers: { ENIGMA: "G" } } });
  const e = v.ev.e1;
  assert.deepEqual(plain(e.res.filter((r) => r.n === "G").map((r) => [r.d, r.p, r.pts, r.h])), [["Men", 2, null, 1], ["Women", 1, null, 1]]);
  assert.deepEqual(plain(e.aw), [{ name: "Best Player", n: "G", pts: null, h: 1 }]);
  assert.deepEqual(plain(e.lines.filter((l) => l.n === "G").map((l) => [l.kind, l.label, l.pts])), [["place", "2nd · Men", null], ["place", "1st · Women", null], ["award", "Best Player", null], ["jackpot", "Jackpot · Women", null]]);
  assert.deepEqual(plain(e.winner), ["SOS", "G"]);
  assert.equal(e.tp.G, undefined); assert.equal(e.tp.K, 30);
  for (const leak of ['"pts":50,"kind":"jackpot"', '"G":']) assert.ok(!JSON.stringify(e).includes(leak), leak);
  const c = v.ev.xcheer20261228;   // a points entry has no placing: the hidden team is left out
  assert.deepEqual(plain(c.lines.map((l) => l.n)), ["K"]); assert.equal(c.rk, undefined); assert.equal(c.top, undefined);
  assert.deepEqual(plain(v.teams.at(-1)), { n: "G", h: 1 });
});

test("Shared placings: each batch in a shared place gets that place's points; a shared 1st makes both winners", () => {
  const card = EKS.cleanCard({ mode: "place", pts: [50, 30, 20], jp: true });
  const rec = EKS.cleanEvent({ st: "done", card, res: { "": ["Kyros", "Valerians", "Gregorians"] }, sh: { "": [[], [], ["Zephyrians", "Gregorians", "", "Bogus".repeat(20)]] }, teams: [], rounds: [] });
  assert.deepEqual(plain(rec.sh), { "": [[], [], ["Zephyrians", "Bogus".repeat(12)]] });   // the batch already in the place and blanks are dropped
  const r = EKS.computeEvent(Object.assign(rec, { sh: { "": [[], [], ["Zephyrians"]] } }));
  assert.deepEqual(plain(r.res.map((x) => [x.p, x.n, x.pts])), [[1, "Kyros", 50], [2, "Valerians", 30], [3, "Gregorians", 20], [3, "Zephyrians", 20]]);
  assert.equal(r.tp.Zephyrians, 20); assert.equal(r.tp.Gregorians, 20);
  assert.ok(r.lines.some((l) => l.n === "Zephyrians" && l.label === "3rd (shared)"));
  const t = EKS.computeEvent(EKS.cleanEvent({ st: "done", card, res: { "": ["Kyros", "Valerians", ""] }, sh: { "": [["Azcardians"], [], ["Zephyrians"]] }, jp: { "": { t: ["Azcardians", "Centaurians"] } }, teams: [], rounds: [] }));
  assert.deepEqual(plain(t.winner), ["Kyros", "Azcardians"]);
  assert.equal(t.tp.Zephyrians, undefined);   // nobody in 3rd: a shared 3rd alone counts for nothing
  assert.deepEqual(plain(t.lines.filter((l) => l.kind === "jackpot").map((l) => [l.n, l.label, l.pts])), [["Kyros", "Jackpot from Centaurians", 50], ["Azcardians", "Jackpot", 50]]);
});

test("Literature: Carré Noir surprise events are 30/20/10; the Tamil debate final is placings only; jackpot picks cover the final; surprise events take a name", () => {
  const { EK, RULES } = vm.runInNewContext(read("js/data.js") + ";" + read("js/core.js") + ";" + read("js/rules.js") + ";({EK,RULES})");
  const ev = (n) => EK.order.find((e) => e.n === n);
  for (const n of ["SURPRISE EVENT I", "SURPRISE EVENT II"]) assert.deepEqual(plain(RULES.cardFor(ev(n)).pts), [30, 20, 10], n);
  assert.deepEqual(plain(RULES.cardFor(ev("IN A HEARTBEAT")).pts), [50, 30, 20]);
  const fin = RULES.cardFor(ev("கருத்துக் கச்சேரி – இறுதிச்சுற்று"));
  assert.equal(fin.nomk, true); assert.equal(fin.jp, true); assert.deepEqual(plain(fin.pts), [100, 50, 20]);
  assert.equal(EKS.cleanCard(fin).nomk, true);
  assert.deepEqual(plain(EK.picks(ev("கருத்துக் கச்சேரி – இறுதிச்சுற்று"))), ["Gregorians"]);
  assert.deepEqual(plain(EK.picks(ev("THE DEVIL’S ADVOCATE"))), ["Valerians"]);
  assert.deepEqual(plain(EK.picks(ev("தெருக்கூத்து"))), []);
  assert.equal(EK.surEv(ev("SURPRISE EVENT I")), true); assert.equal(EK.surEv(ev("सरप्राइज़ इवेंट 1")), true); assert.equal(EK.surEv(ev("புதுசா இருக்கே – 1")), true); assert.equal(EK.surEv(ev("IN A HEARTBEAT")), false);
  const rec = EKS.cleanEvent({ st: "done", ttl: "  Blind Date with a Book  ", card: RULES.cardFor(ev("SURPRISE EVENT I")), res: { "": ["Kyros", "", ""] }, teams: [], rounds: [] });
  assert.equal(rec.ttl, "Blind Date with a Book");
  assert.equal(EKS.publicView({ ev: { [ev("SURPRISE EVENT I").id]: rec } }).ev[ev("SURPRISE EVENT I").id].ttl, "Blind Date with a Book");
  assert.equal(EKS.cleanEvent({ custom: true, name: "X", ttl: "Y", card: RULES.directCard() }).ttl, undefined);
});

test("Swimming: every race is placed on its own (30/20/10 each), no overall placing; the public view marks it as races", () => {
  const { EK, RULES } = vm.runInNewContext(read("js/data.js") + ";" + read("js/core.js") + ";" + read("js/rules.js") + ";({EK,RULES})");
  const e = EK.order.find((x) => x.n === "Swimming"), c = EKS.cleanCard(RULES.cardFor(e));
  assert.deepEqual(plain(c.div), ["25-metre stroke event · Men", "25-metre freestyle · Women", "50-metre freestyle · Men", "2 × 50-metre relay · Men", "2 × 25-metre relay · Women", "4 × 25-metre mixed relay"]);
  assert.equal(c.race, true); assert.equal(c.jp, false); assert.deepEqual(plain(c.pts), [30, 20, 10]);
  const rec = EKS.cleanEvent({ st: "done", card: c, res: { "25-metre stroke event · Men": ["Zephyrians", "Centaurians", "Valerians"], "4 × 25-metre mixed relay": ["Centaurians", "Zephyrians", "Kyros"] }, teams: [], rounds: [] });
  const v = EKS.publicView({ ev: { [e.id]: rec } }).ev[e.id];
  assert.equal(v.race, 1);
  assert.deepEqual(plain(v.tp), { Zephyrians: 50, Centaurians: 50, Valerians: 10, Kyros: 10 });
  assert.equal(v.res.length, 6);
  assert.ok(v.lines.some((l) => l.n === "Kyros" && l.label === "3rd · 4 × 25-metre mixed relay"));
});

test("Tamil literature: every event has an English name; three events moved to Day 1; surprise events 30/20/10; an English name typed on the score site is published", () => {
  const { EK, RULES } = vm.runInNewContext(read("js/data.js") + ";" + read("js/core.js") + ";" + read("js/rules.js") + ";({EK,RULES})");
  const T = EK.order.filter((e) => e.c === 2 && e.s === 2);
  assert.equal(T.length, 17);
  T.filter((e) => /[஀-௿]/.test(e.n)).forEach((e) => assert.ok(EK.en(e), e.n));   // every Tamil-named one (Surprise Event is already in English)
  assert.equal(EK.en(EK.order.find((e) => e.n === "கவியருவி")), "Kaviyaruvi");
  assert.equal(EK.en(EK.order.find((e) => e.n === "IN A HEARTBEAT")), "");
  for (const n of ["கண்ணில் படும்… கருத்தில் பிடி!", "கண்டுபிடி பார்க்கலாம்", "புதுசா இருக்கே – 3"]) assert.equal(EK.order.find((e) => e.n === n).d, "2026-12-30", n);
  for (const n of ["கருத்துக் கச்சேரி", "செய்தி வாசித்தல்"]) assert.equal(EK.order.find((e) => e.n === n).d, "2026-12-31", n);
  for (const n of ["புதுசா இருக்கே – 1", "புதுசா இருக்கே – 2", "புதுசா இருக்கே – 3"]) assert.deepEqual(plain(RULES.cardFor(EK.order.find((e) => e.n === n)).pts), [30, 20, 10], n);
  assert.deepEqual(plain(RULES.cardFor(EK.order.find((e) => e.n === "கவியருவி")).pts), [50, 30, 20]);
  const e = EK.order.find((x) => x.n === "கவியருவி");
  const rec = EKS.cleanEvent({ st: "done", en: " Kavi Aruvi ", card: RULES.cardFor(e), res: { "": ["Centaurians", "Valerians", "Zephyrians"] }, teams: [], rounds: [] });
  assert.equal(rec.en, "Kavi Aruvi");
  assert.equal(EKS.publicView({ ev: { [e.id]: rec } }).ev[e.id].en, "Kavi Aruvi");
});

test("Tennis: men's singles, women's singles and mixed doubles placed separately (50/30 each), as its matches", () => {
  const { EK, RULES } = vm.runInNewContext(read("js/data.js") + ";" + read("js/core.js") + ";" + read("js/rules.js") + ";({EK,RULES})");
  const c = EKS.cleanCard(RULES.cardFor(EK.order.find((e) => e.n === "Tennis")));
  assert.deepEqual(plain(c.div), ["Men’s singles", "Women’s singles", "Mixed doubles"]);
  assert.deepEqual(plain(c.div), plain(EKM.SPORTS.tennis.divs));
  assert.deepEqual(plain(c.pts), [50, 30]); assert.equal(c.jp, true);
  const r = EKS.computeEvent(EKS.cleanEvent({ st: "done", card: c, res: { "Men’s singles": ["Centaurians", "Kyros"], "Women’s singles": ["Zephyrians", "Valerians"], "Mixed doubles": ["Kyros", "Centaurians"] }, jp: { "Men’s singles": { t: ["Centaurians"] } }, teams: [], rounds: [] }));
  assert.deepEqual(plain(r.tp), { Centaurians: 130, Kyros: 80, Zephyrians: 50, Valerians: 30 });
});

test("Settings keep the By category changes (events added to or taken out of a category), cleaned", () => {
  const c = EKS.cleanCfg({ cg: { carre: { a: ["xdeck20261227", "xdeck20261227", "BAD id", 5], r: ["e64cc73"] }, tamil: { a: [], r: [] }, "no way": { a: ["e1"] } } });
  assert.deepEqual(plain(c.cg), { carre: { a: ["xdeck20261227"], r: ["e64cc73"] } });
  assert.deepEqual(plain(EKS.cleanCfg({}).cg), {});
  assert.equal(JSON.stringify(EKS.publicView({ ev: {}, cfg: c })).includes("xdeck20261227"), false);   // the scoring site's only
});

test("Tamil literature Day 2 has a Surprise Event scored by typing each batch's points", () => {
  const { EK, RULES } = vm.runInNewContext(read("js/data.js") + ";" + read("js/core.js") + ";" + read("js/rules.js") + ";({EK,RULES})");
  const e = EK.order.find((x) => x.c === 2 && x.s === 2 && x.n === "Surprise Event");
  assert.equal(e.d, "2026-12-31"); assert.equal(EK.surEv(e), true);
  assert.ok(EK.days.find((x) => x.k === "c2s2d2").ids.includes(e.id));
  const c = EKS.cleanCard(RULES.cardFor(e));
  assert.equal(c.mode, "direct"); assert.equal(c.jp, false);
  const r = EKS.computeEvent(EKS.cleanEvent({ st: "done", card: c, dp: { Kyros: 25, Valerians: 15, Gregorians: -5 }, teams: [], rounds: [] }));
  assert.deepEqual(plain(r.tp), { Kyros: 25, Valerians: 15, Gregorians: -5 });
  assert.equal(EK.order.filter((x) => x.id === e.id).length, 1);
});

test("Athletics: each of its 19 events is placed on its own (30/20/10), no overall placing; Best Male and Female Athlete stay", () => {
  const { EK, RULES } = vm.runInNewContext(read("js/data.js") + ";" + read("js/core.js") + ";" + read("js/rules.js") + ";({EK,RULES})");
  const e = EK.order.find((x) => x.n === "Athletics"), c = EKS.cleanCard(RULES.cardFor(e));
  assert.equal(c.div.length, 19); assert.equal(c.div[0], "1500m · Men"); assert.equal(c.div.at(-1), "Javelin Throw · Women");
  assert.equal(c.race, true); assert.deepEqual(plain(c.pts), [30, 20, 10]); assert.deepEqual(plain(c.aw.map((a) => [a.n, a.pts])), [["Best Male Athlete", 20], ["Best Female Athlete", 20]]);
  const r = EKS.computeEvent(EKS.cleanEvent({ st: "done", card: c, res: { "100m · Men": ["Kyros", "Valerians", "Zephyrians"], "4 × 100m Mixed Relay": ["Kyros", "Centaurians", ""], "Javelin Throw · Women": ["Valerians", "", ""] }, aw: { a1: "Kyros" }, teams: [], rounds: [] }));
  assert.deepEqual(plain(r.tp), { Kyros: 80, Valerians: 50, Zephyrians: 10, Centaurians: 20 });
  const live = EKS.cleanEvent({ st: "live", card: c, res: { "100m · Men": ["Kyros", "Valerians", "Zephyrians"] }, teams: [], rounds: [] });
  assert.equal(EKS.computeEvent(live).done, true);   // each event counts as soon as it is placed, while Athletics is Live
  const up = EKS.cleanEvent({ st: "up", card: c, res: { "1500m · Men": ["Kyros", "Zephyrians", "Zephyrians"] }, teams: [], rounds: [] });
  assert.equal(EKS.computeEvent(up).done, true);   // still Upcoming on the score site: it counts all the same
  const pv = EKS.publicView({ ev: { [e.id]: up } }).ev[e.id];
  assert.equal(pv.st, "live"); assert.equal(pv.tp.Zephyrians, 30);   // and the main site shows Athletics as under way
  assert.equal(EKS.publicView({ ev: { [e.id]: EKS.cleanEvent({ st: "up", card: c, res: {}, teams: [], rounds: [] }) } }).ev[e.id].st, "up");
  assert.equal(EKS.overall({ ev: { [e.id]: live } }).Kyros.total, 30);
  assert.equal(EKS.computeEvent(EKS.cleanEvent({ st: "live", card: EKS.cleanCard(RULES.cardFor(EK.order.find((x) => x.n === "IN A HEARTBEAT"))), res: { "": ["Kyros", "", ""] }, teams: [], rounds: [] })).done, false);   // other events: once Completed
});

test("Palette of Flavours: Surprise Event 1 and 2 are marked per batch, on top of its placings and awards", () => {
  const { EK, RULES } = vm.runInNewContext(read("js/data.js") + ";" + read("js/core.js") + ";" + read("js/rules.js") + ";({EK,RULES})");
  const c = EKS.cleanCard(RULES.cardFor(EK.order.find((e) => e.n === "Palette of Flavours")));
  assert.deepEqual(plain(c.cx), [{ k: "s1", n: "Surprise Event 1" }, { k: "s2", n: "Surprise Event 2" }]);
  assert.ok(!c.aw.some((a) => /surprise/i.test(a.n)));
  const rec = EKS.cleanEvent({ st: "done", card: c, res: { "": ["Kyros", "Valerians", "Zephyrians"] }, cx: { s1: { Kyros: 15, Valerians: "12", Bad: "x", Zephyrians: 0 }, s2: { Gregorians: -5 }, zz: { Kyros: 99 } }, teams: [], rounds: [] });
  assert.deepEqual(plain(rec.cx), { s1: { Kyros: 15, Valerians: 12 }, s2: { Gregorians: -5 } });
  const r = EKS.computeEvent(rec);
  assert.equal(r.tp.Kyros, c.pts[0] + 15); assert.equal(r.tp.Gregorians, -5);
  assert.ok(r.lines.some((l) => l.n === "Valerians" && l.label === "Surprise Event 1" && l.pts === 12 && l.kind === "extra"));
});

test("Misconduct entries (xmisn…) are their own points group, plus or minus, counted as soon as saved", () => {
  const EK = vm.runInNewContext(read("js/data.js") + ";" + read("js/core.js") + ";EK");
  assert.equal(EK.xgrp("xmisnmz1abc", {}), "mis"); assert.equal(EK.xgrp("xdecknmz1abc", {}), "deck"); assert.equal(EK.xgrp("x123", { name: "Misconduct (2 Jan)" }), "mis");
  const rec = EKS.cleanEvent({ st: "done", custom: true, name: "Late to the stage", date: "2027-01-02", card: EKS.cleanCard({ mode: "direct", pts: [] }), dp: { Kyros: -10, Valerians: 5 }, teams: [], rounds: [] });
  const v = EKS.publicView({ ev: { xmisnmz1abc: rec } });
  assert.deepEqual(plain(v.ev.xmisnmz1abc.tp), { Kyros: -10, Valerians: 5 }); assert.equal(v.ev.xmisnmz1abc.name, "Late to the stage");
  assert.equal(EKS.overall({ ev: { xmisnmz1abc: rec } }).Kyros.total, -10);
});
