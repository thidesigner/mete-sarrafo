// Ranking online do Jogo de Pergunta no Cloudflare (Worker + banco D1 "jogo-andre-ranking", ligado como DB).
// Fala do mesmo jeito que o jogo já falava com o Firebase:
//   GET  /rank.json        -> { chave: {n, g, t, v, b, m, em}, ... }  (até 400, os que mais venceram primeiro)
//   PUT  /rank/<chave>.json -> grava os números de um perfil
// Regras (iguais às de regras.json): só apelido e números; os números só sobem, e cada envio sobe no máximo um tanto
// (vitórias +500, gastou +100000, segundos +604800, bosses +50). Não dá para apagar nem diminuir ninguém.
const SOBE = { v: 500, g: 100000, t: 604800, b: 50 };
const MAX_LINHAS = 5000;
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, PUT, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400" };
const resp = (corpo, status = 200, extra = {}) => new Response(typeof corpo === "string" ? corpo : JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...CORS, ...extra } });
const num = x => (typeof x === "number" && isFinite(x) ? Math.max(0, Math.round(x)) : null);

export async function tratar(req, env) {
  const url = new URL(req.url);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method === "GET" && url.pathname === "/rank.json") {
    const { results } = await env.DB.prepare("SELECT k, n, g, t, v, b, m, em FROM rank ORDER BY v DESC, t DESC LIMIT 400").all();
    const out = {}; for (const r of results || []) { const { k, ...e } = r; out[k] = e; }
    return resp(out, 200, { "Cache-Control": "public, max-age=20" });
  }
  const mt = url.pathname.match(/^\/rank\/([a-z0-9_-]{1,24})\.json$/);
  if (req.method === "PUT" && mt) {
    const k = mt[1], txt = await req.text(); if (txt.length > 500) return resp({ erro: "grande demais" }, 413);
    let d; try { d = JSON.parse(txt); } catch { return resp({ erro: "json" }, 400); }
    if (!d || typeof d.n !== "string" || !d.n.trim() || d.n.length > 20) return resp({ erro: "nome" }, 400);
    const novo = {}; for (const c of ["g", "t", "v", "b", "m"]) { const x = num(d[c]); if (x === null) return resp({ erro: c }, 400); novo[c] = x; }
    if (novo.m > 1e7) return resp({ erro: "m" }, 400);
    const velho = await env.DB.prepare("SELECT g, t, v, b FROM rank WHERE k = ?").bind(k).first();
    if (!velho) { const { total } = await env.DB.prepare("SELECT COUNT(*) AS total FROM rank").first(); if (total >= MAX_LINHAS) return resp({ erro: "cheio" }, 507); }
    const ant = velho || { g: 0, t: 0, v: 0, b: 0 }, fim = {};
    for (const c of ["g", "t", "v", "b"]) fim[c] = Math.min(Math.max(ant[c], novo[c]), ant[c] + SOBE[c]);   // nunca desce, sobe no máximo SOBE
    await env.DB.prepare("INSERT INTO rank (k, n, g, t, v, b, m, em) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(k) DO UPDATE SET n = excluded.n, g = excluded.g, t = excluded.t, v = excluded.v, b = excluded.b, m = excluded.m, em = excluded.em")
      .bind(k, d.n.trim(), fim.g, fim.t, fim.v, fim.b, novo.m, Date.now()).run();
    return resp({ ok: true, ...fim });
  }
  return resp({ erro: "não achei" }, 404);
}
export default { fetch: (req, env) => tratar(req, env).catch(() => resp({ erro: "falhou" }, 500)) };
