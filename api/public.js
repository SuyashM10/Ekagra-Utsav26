// GET /api/public - the scores everyone may see (Enigma-hidden numbers already removed).
// Vercel's CDN keeps each answer for a few seconds (Vercel-CDN-Cache-Control: only Vercel's cache reads it), so thousands of
// visitors cost only a handful of database reads; browsers are told not to reuse it (Cache-Control), so a reload is never older.
const { EKS, K, redis, loadState, publish, send, parse } = require("./_lib/store.js");

module.exports = async (req, res) => {
  try {
    const [raw] = await redis([["GET", K.pub]]);
    let view = parse(raw, null);
    if (!view || view.cv !== EKS.CV) view = await publish(await loadState());
    res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    res.setHeader("Vercel-CDN-Cache-Control", "max-age=8, stale-while-revalidate=30");
    return send(res, 200, view);
  } catch (e) {
    res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    res.setHeader("Vercel-CDN-Cache-Control", "max-age=20");
    return send(res, 503, { error: e.code === "NOSTORE" ? "not-connected" : "unavailable" });
  }
};
