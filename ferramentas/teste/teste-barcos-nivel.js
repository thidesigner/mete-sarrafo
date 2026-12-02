// Barcos com status (velocidade, direção, aceleração e nível) e a plaquinha de nível em cima da cabeça.
// Uso: na raiz do repositório, rode `python3 -m http.server 8767` e depois `node ferramentas/teste/teste-barcos-nivel.js <pasta-para-fotos>`.
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2]; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
  await pg.evaluate(() => { window.PRACA_HORA_TESTE = 12; window.PESCA_CLIMA_TESTE = "sol"; window.PESCA_CHEFE_TESTE = "nenhum"; window.EVENTO_TESTE = "nenhum"; window.MONSTRO_TESTE = null; G.perfil = "Andre"; G.banco.Andre = 30000; G.pescaXp = { Andre: xpPara(7) }; G.historias = { vistas: historiasAgora().map(h => h.id) }; salvar(); ir("lobby"); });
  await pg.evaluate(() => { window.PESCA_INICIO_TESTE = "pier"; }); await pg.click('[data-a="pescaria"]'); await pg.waitForTimeout(1800); const r = {};
  r.barcos = await pg.evaluate(() => BARCOS.map(b => `${b.k}:${b.nivel}`));
  await pg.evaluate(() => { PRACA.pescaAba = "barcos"; abrirPainelPraca("⛵ Estaleiro", lojaPescaHTML); }); await pg.waitForTimeout(300); await pg.screenshot({ path: S + '/bn-loja.png' });
  await pg.evaluate(() => $("pr-painel-c").scrollTop = 9999); await pg.waitForTimeout(200); await pg.screenshot({ path: S + '/bn-loja2.png' });
  r.trava = await pg.evaluate(() => { const m0 = G.banco.Andre; acoes.barcoComprar({ dataset: { k: "foguete" } }); return { gastou: m0 - G.banco.Andre, tem: (invPesca("Andre").barcos || []).includes("foguete") }; });
  r.acel = {};
  for (const k of ["bote", "prancha", "patinho", "aerobarco", "raia", "foguete"]) {
    if (k === "foguete" || k === "raia") await pg.evaluate(() => { G.pescaXp.Andre = xpPara(12); });
    await pg.evaluate(k => { acoes.barcoComprar({ dataset: { k } }); fecharPainelPraca(); if (PRACA.barco) descerBarco(CAIS_PIER, ""); PRACA.eu.x = CAIS_PIER.x; PRACA.eu.z = CAIS_PIER.z; entrarBarco({ x: BARCO_PIER.x, z: BARCO_PIER.z, r: 0 }); PRACA.barco.v = 0; PRACA.keys.w = true; }, k);
    await pg.waitForTimeout(1000);
    r.acel[k] = await pg.evaluate(() => ({ v: +PRACA.barco.v.toFixed(1), tipo: PRACA.eu.m.barcoM && PRACA.eu.m.barcoM.userData.tipo }));
    await pg.evaluate(() => { PRACA.keys.w = false; PRACA.yaw = PRACA.eu.r + .5; PRACA.alt = .3; }); await pg.waitForTimeout(400); await pg.screenshot({ path: S + `/bn-${k}.png` });
  }
  await pg.evaluate(() => { descerBarco(CAIS_PIER, ""); }); await pg.waitForTimeout(300);
  r.plaquinha = await pg.evaluate(() => { const t = PRACA.eu.m.nvTag; return t ? t.userData.nv : null; });
  await pg.evaluate(() => { pracaOutro("x1", { nome: "Amigo", skin: "classico", nv: 16 }); pracaPos("x1", PRACA.eu.x + 2, PRACA.eu.z - 2, 0, 0, 0); PRACA.yaw = PRACA.eu.r + Math.PI; PRACA.alt = .15; }); await pg.waitForTimeout(1200);
  r.plaquinhaAmigo = await pg.evaluate(() => { const o = PRACA.outros.get("x1"); return o.m.nvTag && o.m.nvTag.userData.nv; });
  await pg.screenshot({ path: S + '/bn-plaquinha.png' });
  r.errs = errs; console.log(JSON.stringify(r, null, 1)); await b.close(); })();
