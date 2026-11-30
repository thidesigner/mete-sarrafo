// Peixes de evento (só vêm durante o evento) e chefes sem corações.
// Uso: na raiz do repositório, rode `python3 -m http.server 8767` e depois `node ferramentas/teste/teste-peixes-evento.js <pasta-para-fotos>`.
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2]; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
  await pg.evaluate(() => { window.PRACA_HORA_TESTE = 12; window.PESCA_CLIMA_TESTE = "sol"; window.PESCA_CHEFE_TESTE = "nenhum"; window.EVENTO_TESTE = "nenhum"; window.MONSTRO_TESTE = null; G.perfil = "Andre"; G.historias = { vistas: historiasAgora().map(h => h.id) }; salvar(); ir("lobby"); });
  await pg.click('[data-a="pescaria"]'); await pg.waitForTimeout(1800); const r = {};
  // sorteia muitas vezes: sem evento nunca vem; no evento vem
  r.sorteio = await pg.evaluate(() => { const conta = k => { let n = 0; for (let i = 0; i < 6000; i++) if (sortearPeixe("mar", .5).k === k) n++; return n; }; const o = {};
    window.EVENTO_TESTE = "nenhum"; o.semEvento = conta("peixetrofeu") + conta("peixemeteoro");
    window.EVENTO_TESTE = "torneio"; o.trofeu = conta("peixetrofeu"); window.EVENTO_TESTE = "meteoro"; o.meteoro = conta("peixemeteoro"); window.EVENTO_TESTE = "nenhum";
    window.PESCA_CLIMA_TESTE = "tempestade"; o.tempestade = conta("enguiatempestade"); window.PESCA_CLIMA_TESTE = "neblina"; o.neblina = conta("peixenevoa"); window.PESCA_CLIMA_TESTE = "sol"; o.solSemNevoa = conta("peixenevoa");
    o.semArte = PEIXES.filter(p => !ARTE_PEIXE[p.k] && !ARTE_OUTROS[p.k] && p.k !== "enguia").map(p => p.k); return o; });
  // chefe sem corações: enche a barra uma vez e pega
  r.chefe = await pg.evaluate(() => { window.PESCA_CHEFE_TESTE = "polvocolosso"; comecarPesca(); const P = PRACA.pesca; P.zona = "mar"; P.vara = varaDe("Andre"); P.alvo = new THREE.Vector3(PRACA.eu.x, .06, PRACA.eu.z - 3); P.fase = "espera";
    morderPeixe(P); const v = { chefe: !!P.chefe, coracoes: P.vidaChefe, k: P.px.k }; P.prog = 1.2; pegarPeixe(P); v.pegou = PRACA.pesca !== P || P.fase === "fim"; v.livro = !!((G.peixes.Andre || {}).polvocolosso); window.PESCA_CHEFE_TESTE = "nenhum"; return v; });
  await pg.evaluate(() => { const p = $("pp-pegou"); if (p) p.hidden = true; pararPesca(); });
  r.livro = await pg.evaluate(() => { const h = aquarioHTML(); return { trofeu: h.includes("🏆 Torneio"), estrelasErrado: (h.match(/Chuva de estrelas/g) || []).length }; });
  await pg.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#123;display:flex;flex-wrap:wrap;gap:6px;padding:6px'; d.innerHTML = PEIXES.filter(p => ["torneio","meteoro","chuvapeixes","noitechefes","mutacao","tempestade","monstro","aurora","neblina"].includes(p.evento)).map(p => `<div style="color:#fff;font:11px sans-serif;text-align:center"><img src="${urlPeixe(p.k)}" style="width:170px;height:85px;display:block">${p.nome}</div>`).join(""); document.body.appendChild(d); }); await pg.waitForTimeout(300);
  await pg.screenshot({ path: S + '/pe-peixes.png' });
  r.errs = errs; console.log(JSON.stringify(r, null, 1)); await b.close(); })();
