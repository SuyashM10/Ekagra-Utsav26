// /api/admin - used only by the scoring site (/admin). Every request must carry the passcode
// (Vercel environment variable ADMIN_PASSCODE) in the x-admin-key header.
//   GET                                   -> { ev: {id: record}, cfg, adj, notes, mt, kt }   everything, including Enigma-hidden scores
//   POST {action:"check"}                 -> { ok }                      passcode test
//   POST {action:"saveEvent", id, rec, rev}  -> { ok, rec }   409 { conflict, rec } if someone saved this event since rev
//   POST {action:"clearEvent", id, rev}   -> { ok }                      deletes the event's scores and details
//   POST {action:"saveConfig", cfg, rev}  -> { ok, cfg }     409 { conflict, cfg }
//   POST {action:"addAdj", adj:{ev, n, pts, note}} -> { ok, adj }   adjustment (Adjust scores page); counts at once
//   POST {action:"delAdj", aid}           -> { ok }
//   POST {action:"addNote", note:{text, imp}} -> { ok, note }   notice board on the main site (the 5 newest are shown)
//   POST {action:"editNote", nid, note:{text, imp}} -> { ok, note }   a posted notice, corrected (keeps its place and time)
//   POST {action:"delNote", nid}          -> { ok }
//   POST {action:"saveMatch", m, rev}    -> { ok, m }       409 { conflict, m }   a match scoreboard (sports.js); no m.id = new match
//   POST {action:"delMatch", mid, rev}    -> { ok }          409 { conflict, m }   (a match of a knockout fixture cannot be deleted: reset it)
//   KNOCKOUT FIXTURES (bracket.js). A match of a fixture (m.kt) is saved as above; the server then brings the next rounds up to date.
//   If that would clear a later match that was already played, it answers 409 { confirm: [those matches] } and saves nothing;
//   sending the same request again with cascade:true saves it and clears them. Answers that touch a fixture carry the new mt and kt lists.
//   POST {action:"saveTourney", t, rev, cascade}  -> { ok, t, mt, kt }   409 { conflict, t } | { confirm }   no t.id = new fixture
//   POST {action:"resetTourney", tid, rev}         -> { ok, t, mt, kt }   every result cleared; the first round starts again
//   POST {action:"delTourney", tid, rev}           -> { ok, mt, kt }      played matches stay as ordinary matches
const crypto = require("node:crypto");
const { EKS, K, redis, loadState, withLock, publish, readBody, send, parse } = require("./_lib/store.js");
const EKM = require("../public/js/sports.js");
const EKB = require("../public/js/bracket.js");
const newId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
/* the Redis commands for a fixture's settled matches (bracket.js settle()); orig = the matches as stored before this request.
   Every changed match gets the next rev; new ones get an id. Returns [commands, the saved version of each written match by its id in res] */
function settleCmds(res, orig) {
  const was = new Map(orig.map((m) => [m.id, m])), now = Date.now(), cmds = [], saved = {};
  res.removed.forEach((id) => cmds.push(["HDEL", K.mt, id]));
  res.write.forEach((m, i) => {
    const o = EKM.clean(m); if (!o) return;
    const w = was.get(m.id), id = w ? m.id : newId("m");
    Object.assign(o, { id, c: (w && w.c) || now + i, rev: ((w && w.rev) || 0) + 1, at: now });
    cmds.push(["HSET", K.mt, id, JSON.stringify(o)]); saved[m.id] = o;
  });
  return [cmds, saved];
}
/* the played matches a change would clear, as the scoring site lists them: "Semi-final 1 (Kyros vs Valerians)" */
const confirmList = (plan, mts) => plan.reset.map((m) => { const o = mts.find((x) => x.id === m.id) || m; return (o.name || "A match") + (o.a && o.b ? " (" + o.a + " vs " + o.b + ")" : ""); });

const same = (a, b) => {
  const x = crypto.createHash("sha256").update(String(a)).digest(), y = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ID = /^(e[0-9a-z]{1,10}|x[0-9a-z]{1,16}|a[0-9a-z]{1,30})$/;   // e… = event from data.js, x… = points entry made in the scoring site, a… = award card (rules.js)
const AID = /^j[0-9a-z]{4,30}$/, NID = /^n[0-9a-z]{4,30}$/, MID = /^m[0-9a-z]{4,30}$/, TID = EKB.TID;

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  const pass = process.env.ADMIN_PASSCODE || "";
  if (!pass) return send(res, 503, { error: "The scoring passcode is not set up yet. Add ADMIN_PASSCODE in Vercel → Settings → Environment Variables, then redeploy." });
  if (!same(req.headers["x-admin-key"] || "", pass)) { await wait(800); return send(res, 401, { error: "Wrong passcode." }); }
  try {
    if (req.method === "GET") return send(res, 200, await loadState());
    if (req.method !== "POST") return send(res, 405, { error: "Method not allowed." });
    const b = await readBody(req);
    const a = b && b.action;
    if (a === "check") return send(res, 200, { ok: true });

    if (a === "saveEvent" || a === "clearEvent") {
      if (!ID.test(String(b.id))) return send(res, 400, { error: "Unknown event." });
      const [raw] = await redis([["HGET", K.ev, b.id]]);
      const cur = parse(raw, null), curRev = cur ? cur.rev || 0 : 0;
      if (curRev !== (+b.rev || 0)) return send(res, 409, { conflict: true, rec: cur });
      if (a === "clearEvent") {
        await redis([["HDEL", K.ev, b.id]]);
        await publish(await loadState());
        return send(res, 200, { ok: true });
      }
      const rec = EKS.cleanEvent(b.rec);
      rec.rev = curRev + 1; rec.at = Date.now();
      await redis([["HSET", K.ev, b.id, JSON.stringify(rec)]]);
      await publish(await loadState());
      return send(res, 200, { ok: true, rec });
    }

    if (a === "addAdj") {
      const adj = EKS.cleanAdj(b.adj);
      if (!adj) return send(res, 400, { error: "An adjustment needs a team and points (not 0)." });
      adj.id = "j" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      adj.at = Date.now();
      await redis([["HSET", K.adj, adj.id, JSON.stringify(adj)]]);
      await publish(await loadState());
      return send(res, 200, { ok: true, adj });
    }
    if (a === "delAdj") {
      if (!AID.test(String(b.aid))) return send(res, 400, { error: "Unknown adjustment." });
      await redis([["HDEL", K.adj, b.aid]]);
      await publish(await loadState());
      return send(res, 200, { ok: true });
    }

    if (a === "addNote") {
      const note = EKS.cleanNote(b.note);
      if (!note) return send(res, 400, { error: "Write the notice first." });
      note.id = "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      note.at = Date.now();
      await redis([["HSET", K.nb, note.id, JSON.stringify(note)]]);
      await publish(await loadState());
      return send(res, 200, { ok: true, note });
    }
    if (a === "editNote") {
      if (!NID.test(String(b.nid))) return send(res, 400, { error: "Unknown notice." });
      const note = EKS.cleanNote(b.note);
      if (!note) return send(res, 400, { error: "Write the notice first." });
      const [was] = await redis([["HGET", K.nb, b.nid]]);
      const old = parse(was, null);
      if (!old) return send(res, 404, { error: "This notice was deleted on another device." });
      Object.assign(note, { id: b.nid, at: old.at || Date.now(), ed: Date.now() });
      await redis([["HSET", K.nb, note.id, JSON.stringify(note)]]);
      await publish(await loadState());
      return send(res, 200, { ok: true, note });
    }
    if (a === "delNote") {
      if (!NID.test(String(b.nid))) return send(res, 400, { error: "Unknown notice." });
      await redis([["HDEL", K.nb, b.nid]]);
      await publish(await loadState());
      return send(res, 200, { ok: true });
    }

    if (a === "saveMatch" || a === "delMatch") {
      const id = a === "delMatch" ? String(b.mid) : String((b.m && b.m.id) || "");
      if (id && !MID.test(id)) return send(res, 400, { error: "Unknown match." });
      let cur = null;
      if (id) { const [raw] = await redis([["HGET", K.mt, id]]); cur = parse(raw, null); }
      if (id && (cur ? cur.rev || 0 : -1) !== (+b.rev || 0)) return send(res, 409, { conflict: true, m: cur });   // changed or deleted meanwhile
      if (a === "delMatch") {
        if (cur && cur.kt && (await loadState()).kt.some((t) => t.id === cur.kt)) return send(res, 400, { error: "This match is part of the knockout fixture, so it cannot be deleted. To clear its result, use Reset match in the fixture." });
        await redis([["HDEL", K.mt, id]]);
        await publish(await loadState());
        return send(res, 200, { ok: true });
      }
      const m = EKM.clean(b.m);
      if (!m) return send(res, 400, { error: "This match could not be saved: unknown sport or event." });
      if (cur && cur.kt) { m.kt = cur.kt; m.kg = cur.kg; } else { delete m.kt; delete m.kg; }   // only the server links a match to a fixture
      if (m.kt) return await withLock(async () => {   // a game of a knockout fixture: the next rounds follow from its result
        const st = await loadState(), now = st.mt.find((x) => x.id === id) || null;
        if ((now ? now.rev || 0 : -1) !== (+b.rev || 0)) return send(res, 409, { conflict: true, m: now });
        const T = st.kt.find((t) => t.id === m.kt);
        if (!T) { delete m.kt; delete m.kg; }
        else {
          const g = EKB.resolve(T, st.mt).byKey[m.kg];
          if (!g || !(g.A.t && g.B.t)) return send(res, 400, { error: "This game of the fixture does not have two teams any more. Open the fixture again.", mt: st.mt, kt: st.kt });
          if (!EKB.same(m, g.A.t, g.B.t)) { m.a = g.A.t; m.b = g.B.t; }   // the fixture decides who plays
          m.fin = g.rn === "Final";
        }
        Object.assign(m, { id, c: now.c || Date.now(), at: Date.now() });
        const mts = st.mt.map((x) => (x.id === id ? m : x));
        const r = T ? EKB.settle(T, mts) : { mts, write: [m], removed: [], reset: [] };
        if (!r.write.some((x) => x.id === id)) r.write.push(m);
        const clears = r.reset.filter((x) => x.id !== id);
        if (clears.length && !b.cascade) return send(res, 409, { confirm: confirmList({ reset: clears }, st.mt) });
        const [cmds, saved] = settleCmds(r, st.mt);
        await redis(cmds);
        const s2 = await loadState(); await publish(s2);
        return send(res, 200, { ok: true, m: saved[id] || m, mt: s2.mt, kt: s2.kt });
      });
      m.id = id || "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      m.c = cur ? cur.c || Date.now() : Date.now();   // when it was added: keeps the order of matches
      m.rev = (cur ? cur.rev || 0 : 0) + 1; m.at = Date.now();
      await redis([["HSET", K.mt, m.id, JSON.stringify(m)]]);
      await publish(await loadState());
      return send(res, 200, { ok: true, m });
    }

    if (a === "saveTourney" || a === "resetTourney" || a === "delTourney") {
      const id = a === "saveTourney" ? String((b.t && b.t.id) || "") : String(b.tid || "");
      if (id && !TID.test(id)) return send(res, 400, { error: "Unknown fixture." });
      if (!id && a !== "saveTourney") return send(res, 400, { error: "Unknown fixture." });
      return await withLock(async () => {
        const st = await loadState(), cur = id ? st.kt.find((t) => t.id === id) || null : null;
        if (id && (cur ? cur.rev || 0 : -1) !== (+b.rev || 0)) return send(res, 409, { conflict: true, t: cur, mt: st.mt, kt: st.kt });
        if (a === "delTourney") {   // played matches stay as ordinary matches; the others go
          const cmds = [["HDEL", K.kt, id]];
          st.mt.filter((m) => m.kt === id).forEach((m) => {
            if (!EKB.hasScore(m)) return cmds.push(["HDEL", K.mt, m.id]);
            const o = Object.assign({}, m, { rev: (m.rev || 0) + 1, at: Date.now() }); delete o.kt; delete o.kg;
            cmds.push(["HSET", K.mt, m.id, JSON.stringify(o)]);
          });
          await redis(cmds); const s2 = await loadState(); await publish(s2);
          return send(res, 200, { ok: true, mt: s2.mt, kt: s2.kt });
        }
        let T, mts = st.mt;
        if (a === "resetTourney") { T = Object.assign({}, cur); mts = st.mt.filter((m) => m.kt !== id); }   // every result cleared: the first round starts again
        else {
          const t = EKB.clean(b.t);
          if (!t) return send(res, 400, { error: "This fixture could not be saved: it needs a sport, an event and at least two teams." });
          T = Object.assign(t, { id: id || newId("t"), c: cur ? cur.c || Date.now() : Date.now() });
          if (st.kt.some((x) => x.id !== T.id && x.ev === T.ev && (x.div || "") === (T.div || ""))) return send(res, 400, { error: "This event already has a fixture" + (T.div ? " for " + T.div : "") + "." });
          if (cur && JSON.stringify(cur.slots) !== JSON.stringify(T.slots) && EKB.resolve(cur, st.mt).started) return send(res, 400, { error: "This fixture has started, so its teams and their order are fixed. Reset the fixture to change them." });
        }
        const r = EKB.settle(T, mts);
        if (a === "saveTourney" && r.reset.length && !b.cascade) return send(res, 409, { confirm: confirmList(r, st.mt) });
        const cmds = a === "resetTourney" ? st.mt.filter((m) => m.kt === id).map((m) => ["HDEL", K.mt, m.id]) : [];
        T.rev = (cur ? cur.rev || 0 : 0) + 1; T.at = Date.now();
        cmds.push(["HSET", K.kt, T.id, JSON.stringify(T)], ...settleCmds(r, mts)[0]);
        await redis(cmds); const s2 = await loadState(); await publish(s2);
        return send(res, 200, { ok: true, t: T, mt: s2.mt, kt: s2.kt });
      });
    }

    if (a === "saveConfig") {
      const [raw] = await redis([["GET", K.cfg]]);
      const cur = parse(raw, {}), curRev = cur.rev || 0;
      if (curRev !== (+b.rev || 0)) return send(res, 409, { conflict: true, cfg: cur });
      const cfg = EKS.cleanCfg(b.cfg);
      cfg.rev = curRev + 1;
      await redis([["SET", K.cfg, JSON.stringify(cfg)]]);
      await publish(await loadState());
      return send(res, 200, { ok: true, cfg });
    }
    return send(res, 400, { error: "Unknown action." });
  } catch (e) {
    if (e.code === "NOSTORE") return send(res, 503, { error: "Score storage is not connected yet. " + e.hint });
    if (e.code === "BUSY") return send(res, 503, { error: e.message });
    return send(res, 500, { error: "Server error: " + e.message });
  }
};
