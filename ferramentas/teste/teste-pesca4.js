// Pescaria 4: torneio, meteoro (relíquia), caçada, migração, aurora, equipamentos (tanque, nadadeiras, planador, lanterna, GPS, mochila),
// encanto com relíquia, poderes das varas, maestria, lugar completo, títulos, mercador viajante e skin de vara.
// Uso: na raiz do repositório, rode `python3 -m http.server 8767` e depois `node ferramentas/teste/teste-pesca4.js <pasta-para-fotos>`.
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2]; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
  await pg.evaluate(() => { window.PRACA_HORA_TESTE = 12; window.PESCA_CLIMA_TESTE = "sol"; G.perfil = "Andre"; G.banco.Andre = 20000; G.pescaXp = { Andre: xpPara(10) }; G.peixes = {}; G.mochila = {}; G.historias = { vistas: historiasAgora().map(h => h.id) }; salvar(); ir("lobby"); });
  await pg.evaluate(() => { window.PESCA_INICIO_TESTE = "pier"; }); await pg.click('[data-a="pescaria"]'); await pg.waitForTimeout(1500); const r = {};
  // equipamentos
  await pg.evaluate(() => { PRACA.pescaAba = "equip"; abrirPainelPraca("🏪", lojaPescaHTML); }); await pg.waitForTimeout(200);
  for (const k of ["tanque1", "tanque2", "nadadeiras", "planador", "lanterna", "gps", "mochila1"]) { await pg.click(`[data-a="comprarEquip"][data-k="${k}"]`); await pg.waitForTimeout(80); }
  await pg.click('[data-a="skinVara"][data-k="arco"]'); await pg.waitForTimeout(200); await pg.screenshot({ path: S + '/p4-equip.png' });
  r.equip = await pg.evaluate(() => ({ ar: arMax(), mochila: mochilaMax("Andre"), skin: invPesca("Andre").skinVara }));
  // mercador
  await pg.evaluate(() => { fecharPainelPraca(); const mp = posIlha("porto", [MERCADOR.dx, MERCADOR.dz]), e = PRACA.eu; e.x = mp.x; e.z = mp.z + 1.5; e.y = .2; PRACA.yaw = 0; }); await pg.waitForTimeout(500);
  r.botaoMercador = await pg.evaluate(() => $("pr-acao").textContent); await pg.click('#pr-acao', { force: true }); await pg.waitForTimeout(300); await pg.click('[data-a="mercadorComprar"][data-i="0"]'); await pg.waitForTimeout(200);
  await pg.screenshot({ path: S + '/p4-mercador.png' }); r.reliquias = await pg.evaluate(() => invPesca("Andre").reliquias);
  // encanto com relíquia
  await pg.evaluate(() => { fecharPainelPraca(); PRACA.pescaAba = "encantar"; abrirPainelPraca("🏪", lojaPescaHTML); }); await pg.waitForTimeout(200); await pg.click('[data-a="encantoReliquia"][data-k="titanico"]'); await pg.waitForTimeout(200);
  r.encanto = await pg.evaluate(() => ({ tam: varaDe("Andre").tamMult, rel: invPesca("Andre").reliquias })); await pg.screenshot({ path: S + '/p4-encanto.png' }); await pg.evaluate(() => fecharPainelPraca());
  // torneio + maestria + títulos + duplo
  await pg.evaluate(() => { window.EVENTO_TESTE = "torneio"; }); await pg.waitForTimeout(300);
  r.torneio = await pg.evaluate(() => { const px = PEIXES.find(p => p.k === "tainha"); comecarPesca(); for (let i = 0; i < 10; i++) { const P = PRACA.pesca = { fase: "briga", zona: "porto", vara: varaDe("Andre"), px, tam: 40, esp: null, prog: 1 }; PRACA.bosque.boia.position.set(PRACA.eu.x, 0, PRACA.eu.z - 3); pegarPeixe(P); }
    return { pts: G.torneio.pts, maestria: maestriaTxt(G.peixes.Andre.tainha), pegos: G.peixes.Andre.tainha }; });
  await pg.waitForTimeout(400); await pg.screenshot({ path: S + '/p4-torneio.png' });
  r.fimTorneio = await pg.evaluate(() => { const m0 = G.banco.Andre; window.EVENTO_TESTE = null; checarFimTorneio(); return { ganhou: G.banco.Andre - m0, premiado: G.torneio.premiado }; });
  r.lugar = await pg.evaluate(() => { PEIXES.filter(p => p.z === "porto" && p.r >= 1 && !p.chefe && !p.evento).forEach(p => (G.peixes.Andre[p.k] = 1)); const px = PEIXES.find(p => p.k === "robalo"), P = PRACA.pesca = { fase: "briga", zona: "porto", vara: varaDe("Andre"), px, tam: 40, prog: 1 }; pegarPeixe(P); return { completos: G.lugarCompleto.Andre, titulos: titulosDe("Andre") }; });
  // meteoro
  await pg.evaluate(() => { pararPesca(); window.EVENTO_TESTE = "meteoro"; }); await pg.waitForTimeout(600);
  r.meteoro = await pg.evaluate(() => { const L = PRACA.bosque.ev.meteoroLugar; const e = PRACA.eu; e.x = L.x + 6; e.z = L.z + 6; e.y = .2 + alturaIlha(e.x, e.z); PRACA.yaw = .8; return L.il; }); await pg.waitForTimeout(500); await pg.screenshot({ path: S + '/p4-meteoro.png' });
  await pg.evaluate(() => { const L = PRACA.bosque.ev.meteoroLugar, e = PRACA.eu; e.x = L.x; e.z = L.z + .5; }); await pg.waitForTimeout(500); r.meteoroPegou = await pg.evaluate(() => invPesca("Andre").reliquias);
  // caçada e migração (do barco)
  await pg.evaluate(() => { window.EVENTO_TESTE = "cacada"; PRACA.eu.x = CAIS_PIER.x; PRACA.eu.z = CAIS_PIER.z; entrarBarco({ x: BARCO_PIER.x, z: BARCO_PIER.z, r: 0 }); const l = lugarCacada(), e = PRACA.eu; e.x = l.x + 3; e.z = l.z + 10; e.r = 0; PRACA.yaw = 0; PRACA.barco.v = 0; }); await pg.waitForTimeout(800);
  await pg.screenshot({ path: S + '/p4-cacada.png' });
  r.cacada = await pg.evaluate(() => { let k = null; for (let i = 0; i < 40 && k !== "tigredourado"; i++) { pescarDoBarco(); const P = PRACA.pesca; P.vara = varaDe("Andre"); P.alvo = new THREE.Vector3(PRACA.eu.x, .06, PRACA.eu.z - 3); morderPeixe(P); k = P.px.k; pararPesca(); } return k; });
  await pg.evaluate(() => { window.EVENTO_TESTE = "migracao"; const bb = baleiasPos(.5)[0], e = PRACA.eu; e.x = bb.x + 4; e.z = bb.z + 12; e.r = 0; PRACA.yaw = 0; }); await pg.waitForTimeout(800); await pg.screenshot({ path: S + '/p4-migracao.png' });
  r.migracao = await pg.evaluate(() => { let k = null; for (let i = 0; i < 40 && k !== "baleiaazul"; i++) { pescarDoBarco(); const P = PRACA.pesca; P.vara = varaDe("Andre"); P.alvo = new THREE.Vector3(PRACA.eu.x, .06, PRACA.eu.z - 3); morderPeixe(P); k = P.px.k; pararPesca(); } return k; });
  // aurora e lanterna (de noite)
  await pg.evaluate(() => { window.EVENTO_TESTE = null; descerBarco(CAIS_PIER); window.PRACA_HORA_TESTE = 23; window.PESCA_CLIMA_TESTE = "aurora"; const i = ILHAS.porto, e = PRACA.eu; e.x = i.x; e.z = i.z + 10; e.y = .2; PRACA.yaw = 0; PRACA.alt = .1; }); await pg.waitForTimeout(1200);
  r.aurora = await pg.evaluate(() => ({ aurora: PRACA.bosque.ev.aurora.visible, luz: PRACA.bosque.ev.luz.intensity })); await pg.screenshot({ path: S + '/p4-aurora.png' });
  // planador do topo da montanha
  await pg.evaluate(() => { window.PRACA_HORA_TESTE = 12; window.PESCA_CLIMA_TESTE = "sol"; const i = ILHAS.montanha, m = ILHA_CFG.montanha.morro, e = PRACA.eu; e.x = i.x + m.dx; e.z = i.z + m.dz + 5; e.y = 30; e.vy = -5; e.r = Math.PI; PRACA.yaw = Math.PI; PRACA.alt = .3; }); await pg.waitForTimeout(500);
  r.planador = await pg.evaluate(() => ({ asa: !!(PRACA.bosque.ev.asa && PRACA.bosque.ev.asa.visible), vy: +PRACA.eu.vy.toFixed(1) })); await pg.screenshot({ path: S + '/p4-planador.png' });
  r.errs = errs; console.log(JSON.stringify(r, null, 1)); await b.close(); })();
