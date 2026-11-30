// Pescaria 6: barcos novos, Ilha dos Piratas, peixes novos, morros e altitude em todas as ilhas, aquário na casinha e pescar em qualquer lugar.
// Uso: na raiz do repositório, rode `python3 -m http.server 8767` e depois `node ferramentas/teste/teste-pescaria6.js <pasta-para-fotos>`.
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2]; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
  await pg.evaluate(() => { window.PRACA_HORA_TESTE = 12; window.PESCA_CLIMA_TESTE = "sol"; window.PESCA_CHEFE_TESTE = "nenhum"; window.EVENTO_TESTE = "nenhum"; window.MONSTRO_TESTE = null; G.perfil = "Andre"; G.banco.Andre = 20000; G.pescaXp = { Andre: xpPara(9) }; G.historias = { vistas: historiasAgora().map(h => h.id) }; salvar(); ir("lobby"); });
  await pg.evaluate(() => { window.PESCA_INICIO_TESTE = "pier"; }); await pg.click('[data-a="pescaria"]'); await pg.waitForTimeout(1800); const r = {};
  r.peixes = await pg.evaluate(() => ({ total: PEIXES.length, piratas: PEIXES.filter(p => p.z === "piratas").length, semArte: PEIXES.filter(p => !ARTE_PEIXE[p.k] && !ARTE_OUTROS[p.k] && p.k !== "enguia").map(p => p.k) }));
  r.morros = await pg.evaluate(() => Object.fromEntries(Object.entries(ILHA_MORROS).filter(([, l]) => l.length).map(([k, l]) => [k, +alturaChaoPraca(ILHAS[k].x + l[0].dx, ILHAS[k].z + l[0].dz, 5).toFixed(2)])));
  // barcos
  await pg.evaluate(() => { PRACA.pescaAba = "barcos"; abrirPainelPraca("🏪 Loja", lojaPescaHTML); }); await pg.waitForTimeout(300); await pg.screenshot({ path: S + '/p6-loja-barcos.png' });
  r.barco = await pg.evaluate(() => { const m0 = G.banco.Andre; acoes.barcoComprar({ dataset: { k: "pirata" } }); fecharPainelPraca(); return { gastou: m0 - G.banco.Andre, usa: invPesca("Andre").barco, vel: velBarco() }; });
  await pg.evaluate(() => { PRACA.eu.x = CAIS_PIER.x; PRACA.eu.z = CAIS_PIER.z; entrarBarco({ x: BARCO_PIER.x, z: BARCO_PIER.z, r: 0 }); PRACA.keys.w = true; }); await pg.waitForTimeout(2500);
  r.barcoAndando = await pg.evaluate(() => ({ v: +PRACA.barco.v.toFixed(1), tipo: PRACA.eu.m.barcoM && PRACA.eu.m.barcoM.userData.tipo })); await pg.evaluate(() => { PRACA.keys.w = false; PRACA.yaw = .4; PRACA.alt = .3; }); await pg.waitForTimeout(400);
  await pg.screenshot({ path: S + '/p6-barco-pirata.png' });
  // ilha dos piratas
  await pg.evaluate(() => { const i = ILHAS.piratas, e = PRACA.eu; e.x = i.x; e.z = i.z + i.r + 6; descerNaIlha("piratas"); PRACA.yaw = 0; PRACA.alt = .45; }); await pg.waitForTimeout(900);
  r.piratas = await pg.evaluate(() => ({ naIlha: naIlha(PRACA.eu.x, PRACA.eu.z), barco: !!PRACA.barco, altura: !$("pr-altura").hidden && $("pr-altura").textContent }));
  await pg.screenshot({ path: S + '/p6-piratas.png' });
  await pg.evaluate(() => { const i = ILHAS.piratas, m = ILHA_CFG.piratas.morro, e = PRACA.eu; e.x = i.x + m.dx + 1; e.z = i.z + m.dz + 1; e.y = .2 + alturaIlha(e.x, e.z); PRACA.yaw = 2.5; PRACA.alt = .35; }); await pg.waitForTimeout(700);
  r.alturaMorro = await pg.evaluate(() => $("pr-altura").textContent); await pg.screenshot({ path: S + '/p6-pedra-caveira.png' });
  // pescar em qualquer lugar: na beira da Ilha do Porto, olhando para o mar (leste)
  await pg.evaluate(() => { const i = ILHAS.porto, e = PRACA.eu; e.x = i.x + i.r - 1.2; e.z = i.z + 2; e.y = .2; e.r = -Math.PI / 2; PRACA.yaw = -Math.PI / 2; }); await pg.waitForTimeout(500);
  r.livre = await pg.evaluate(() => ({ alvo: !!lugarPescaLivre(), botao: $("pr-acao").hidden ? null : $("pr-acao").textContent }));
  r.pescou = await pg.evaluate(() => { pescarAqui(); const P = PRACA.pesca; if (!P) return null; P.forca = .9; lancarPesca(P); return { zona: P.zona, dirR: +P.dirR.toFixed(2), alvoX: +(P.alvo.x - PRACA.eu.x).toFixed(1) }; });
  await pg.waitForTimeout(1200); await pg.evaluate(() => { const P = PRACA.pesca; if (P && P.fase === "espera") morderPeixe(P); }); await pg.waitForTimeout(700);
  r.briga = await pg.evaluate(() => ({ fase: PRACA.pesca && PRACA.pesca.fase, r: +PRACA.eu.r.toFixed(2), boiaDx: +(PRACA.bosque.boia.position.x - PRACA.eu.x).toFixed(1) })); await pg.screenshot({ path: S + '/p6-pescar-aqui.png' });
  await pg.evaluate(() => pararPesca());
  // aquário da casinha (Praça)
  await pg.evaluate(() => { G.peixes = G.peixes || {}; G.peixes.Andre = Object.assign(G.peixes.Andre || {}, { palhaco: { n: 1, max: 20 }, peixemoeda: { n: 1, max: 20 }, atum: { n: 1, max: 100 }, borboleta: { n: 1, max: 10 } }); casaDe("Andre").aquario = ["palhaco", "peixemoeda", "atum", "borboleta"]; salvar(); fecharPraca(); ir("lobby"); });
  await pg.click('[data-a="praca"]'); await pg.waitForTimeout(1800);
  await pg.evaluate(() => { const e = PRACA.eu; e.x = CASA.x - 5.5; e.z = CASA.z - 1.2; e.y = 0; PRACA.yaw = -Math.PI / 2 - .35; PRACA.alt = .2; if (PRACA.hist) acabarHistoria(); }); await pg.waitForTimeout(800);
  r.aquario = await pg.evaluate(() => PRACA.casaAq && PRACA.casaAq.peixes.length); await pg.screenshot({ path: S + '/p6-aquario-casa.png' });
  await pg.evaluate(() => { abrirPainelPraca("🏠 Minha casinha", casaHTML); }); await pg.waitForTimeout(300); await pg.screenshot({ path: S + '/p6-casa-painel.png' });
  // arte dos peixes novos
  await pg.evaluate(() => { const d = document.createElement('div'); d.id = 'gal'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#123;display:flex;flex-wrap:wrap;gap:4px;padding:4px';
    d.innerHTML = PEIXES.slice(-25).map(p => `<div style="color:#fff;font:10px sans-serif;text-align:center"><img src="${urlPeixe(p.k)}" style="width:120px;height:60px;display:block">${p.nome}</div>`).join(""); document.body.appendChild(d); }); await pg.waitForTimeout(300);
  await pg.screenshot({ path: S + '/p6-peixes.png' });
  r.errs = errs; console.log(JSON.stringify(r, null, 1)); await b.close(); })();
