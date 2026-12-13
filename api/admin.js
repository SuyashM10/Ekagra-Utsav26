// /api/admin - used only by the scoring site (/admin). Every request must carry the passcode
// (Vercel environment variable ADMIN_PASSCODE) in the x-admin-key header.
//   GET                                   -> { ev: {id: record}, cfg, adj, notes }   everything, including Enigma-hidden scores
//   POST {action:"check"}                 -> { ok }                      passcode test
//   POST {action:"saveEvent", id, rec, rev}  -> { ok, rec }   409 { conflict, rec } if someone saved this event since rev
//   POST {action:"clearEvent", id, rev}   -> { ok }                      deletes the event's scores and details
//   POST {action:"saveConfig", cfg, rev}  -> { ok, cfg }     409 { conflict, cfg }
//   POST {action:"addAdj", adj:{ev, n, pts, note}} -> { ok, adj }   adjustment (Adjust scores page); counts at once
//   POST {action:"delAdj", aid}           -> { ok }
//   POST {action:"addNote", note:{text, imp}} -> { ok, note }   notice board on the main site (the 5 newest are shown)
//   POST {action:"delNote", nid}          -> { ok }
//   POST {action:"saveMatch", m, rev}    -> { ok, m }       409 { conflict, m }   a match scoreboard (sports.js); no m.id = new match
//   POST {action:"delMatch", mid, rev}    -> { ok }          409 { conflict, m }
const crypto = require("node:crypto");
const { EKS, K, redis, loadState, publish, readBody, send, parse } = require("./_lib/store.js");
const EKM = require("../public/js/sports.js");

const same = (a, b) => {
  const x = crypto.createHash("sha256").update(String(a)).digest(), y = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ID = /^(e[0-9a-z]{1,10}|x[0-9a-z]{1,16}|a[0-9a-z]{1,30})$/;   // e… = event from data.js, x… = points entry made in the scoring site, a… = award card (rules.js)
const AID = /^j[0-9a-z]{4,30}$/, NID = /^n[0-9a-z]{4,30}$/, MID = /^m[0-9a-z]{4,30}$/;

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
        await redis([["HDEL", K.mt, id]]);
        await publish(await loadState());
        return send(res, 200, { ok: true });
      }
      const m = EKM.clean(b.m);
      if (!m) return send(res, 400, { error: "This match could not be saved: unknown sport or event." });
      m.id = id || "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      m.c = cur ? cur.c || Date.now() : Date.now();   // when it was added: keeps the order of matches
      m.rev = (cur ? cur.rev || 0 : 0) + 1; m.at = Date.now();
      await redis([["HSET", K.mt, m.id, JSON.stringify(m)]]);
      await publish(await loadState());
      return send(res, 200, { ok: true, m });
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
    return send(res, 500, { error: "Server error: " + e.message });
  }
};
