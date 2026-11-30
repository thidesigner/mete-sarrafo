// Mais chefes e mais coisas da pescaria: chefe com corações (rodadas), Isca do Chefe, 2 chefes ao mesmo tempo, Forja, Bancada de iscas,
// radar de cardumes, totens de clima, estações do ano e o Rei das Ondas (arpão do barco).
// Uso: na raiz do repositório, rode `python3 -m http.server 8767` e depois `node ferramentas/teste/teste-chefes2.js <pasta-para-fotos>`.
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2]; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
  await pg.evaluate(() => { window.PRACA_HORA_TESTE = 12; G.perfil = "Andre"; G.banco.Andre = 10000; G.pescaXp = { Andre: xpPara(10) }; G.historias = { vistas: historiasAgora().map(h => h.id) }; salvar(); ir("lobby"); });
  await pg.evaluate(() => { window.PESCA_INICIO_TESTE = "pier"; }); await pg.click('[data-a="pescaria"]'); await pg.waitForTimeout(1500); const r = {};
  r.chefes = await pg.evaluate(() => ({ total: CHEFES_PESCA.length, agora: chefesAgora().length, prox: !!proximoChefe() }));
  // chefe com 3 corações (Dragão de Magma) e a Isca do Chefe
  await pg.evaluate(() => { window.PESCA_CHEFE_TESTE = "dragaomagma"; const inv = invPesca("Andre"); inv.iscas.chefe = 5; inv.isca = "chefe"; const p = pontoIlha("vulcao"), e = PRACA.eu; e.x = p.x; e.z = p.z; e.y = .2; PRACA.yaw = .4; PRACA.alt = .4; });
  await pg.waitForTimeout(600); await pg.screenshot({ path: S + '/c2-sombra.png' });
  r.fisgou = await pg.evaluate(() => { comecarPesca(); const P = PRACA.pesca; P.vara = varaDe("Andre"); P.isca = iscaDe("Andre"); P.alvo = new THREE.Vector3(PRACA.eu.x, .06, PRACA.eu.z - 3); P.fase = "espera"; morderPeixe(P); return { px: P.px.k, chefe: !!P.chefe, vidas: P.vidaChefe }; });
  await pg.waitForTimeout(500); await pg.screenshot({ path: S + '/c2-briga.png' }); r.hud = await pg.evaluate(() => $("pp-txt").textContent);
  r.rodadas = await pg.evaluate(() => { const P = PRACA.pesca, v = []; pegarPeixe(P); v.push(P.vidaChefe, P.fase); pegarPeixe(P); v.push(P.vidaChefe, P.fase); pegarPeixe(P); v.push(PRACA.pesca && PRACA.pesca.fase); return v; });
  r.varaMagma = await pg.evaluate(() => invPesca("Andre").varas.includes("magma"));
  await pg.waitForTimeout(700); await pg.screenshot({ path: S + '/c2-pegou.png' }); await pg.evaluate(() => { pararPesca(); window.PESCA_CHEFE_TESTE = null; });
  // Forja e Bancada
  r.forja = await pg.evaluate(() => { const mo = mochilaDe("Andre"); mo.length = 0; [["cirurgiao", 3], ["anjo", 2], ["papagaio", 1], ["bota", 3]].forEach(([k, n]) => { for (let i = 0; i < n; i++) mo.push({ k, tam: 20, esp: null, v: 5 }); });
    abrirPainelPraca("🔨", () => npcIlhaHTML("vulcao")); return !!document.querySelector('[data-a="forjar"][data-i="0"]:not([disabled])'); });
  await pg.waitForTimeout(300); await pg.screenshot({ path: S + '/c2-forja.png' });
  await pg.click('[data-a="forjar"][data-i="0"]'); await pg.waitForTimeout(300);
  r.forjou = await pg.evaluate(() => ({ coral: invPesca("Andre").varas.includes("coral"), mochila: mochilaDe("Andre").length }));
  await pg.evaluate(() => { fecharPainelPraca(); abrirPainelPraca("🧺", () => npcIlhaHTML("pantano")); }); await pg.waitForTimeout(300);
  const m0 = await pg.evaluate(() => invPesca("Andre").iscas.minhoca || 0); await pg.click('[data-a="bancada"][data-i="0"]'); await pg.waitForTimeout(300);
  r.bancada = await pg.evaluate(m0 => ({ minhocas: (invPesca("Andre").iscas.minhoca || 0) - m0, mochila: mochilaDe("Andre").length }), m0); await pg.screenshot({ path: S + '/c2-bancada.png' });
  // radar, totens e estações
  await pg.evaluate(() => { fecharPainelPraca(); PRACA.pescaAba = "radar"; abrirPainelPraca("🏪", lojaPescaHTML); }); await pg.waitForTimeout(200); await pg.click('[data-a="pescaRadar"]'); await pg.waitForTimeout(300);
  r.radar = await pg.evaluate(() => ({ tem: invPesca("Andre").radar, cardumes: cardumesAgora().length, estacao: estacaoAtual().nome })); await pg.screenshot({ path: S + '/c2-radar.png' });
  await pg.click('[data-a="pescaAba"][data-k="totens"]'); await pg.waitForTimeout(200); await pg.click('[data-a="pescaTotem"][data-k="tempestade"]'); await pg.waitForTimeout(200); await pg.click('[data-a="usarTotem"][data-k="tempestade"]'); await pg.waitForTimeout(300);
  r.totem = await pg.evaluate(() => climaPesca().k); await pg.screenshot({ path: S + '/c2-totem.png' });
  r.cardumeMais = await pg.evaluate(() => { const c = cardumesAgora()[0]; PRACA.pesca = { zona: c.zona, base: { x: c.x, z: c.z + 4 } }; let n = 0; for (let i = 0; i < 3000; i++) if (sortearPeixe(c.zona, 0).k === c.px.k) n++; PRACA.pesca = null; let m = 0; for (let i = 0; i < 3000; i++) if (sortearPeixe(c.zona, 0).k === c.px.k) m++; return { com: n, sem: m }; });
  // Rei das Ondas
  await pg.evaluate(() => { fecharPainelPraca(); window.MONSTRO_TESTE = 0; G.totemPesca = null; PRACA.eu.x = CAIS_PIER.x; PRACA.eu.z = CAIS_PIER.z; entrarBarco({ x: BARCO_PIER.x, z: BARCO_PIER.z, r: 0 }); const m = MONSTRO.lugares[0], e = PRACA.eu; e.x = m.x + 4; e.z = m.z + 22; e.r = 0; PRACA.yaw = 0; PRACA.barco.v = 0; });
  await pg.waitForTimeout(800); r.botaoArpao = await pg.evaluate(() => $("pr-acao").hidden ? null : $("pr-acao").textContent); await pg.screenshot({ path: S + '/c2-monstro.png' });
  await pg.click('#pr-acao', { force: true }); await pg.waitForTimeout(900); r.dano1 = await pg.evaluate(() => G.monstro.dano);
  await pg.evaluate(() => { G.monstro.dano = MONSTRO.vida - 1; }); const mm = await pg.evaluate(() => G.banco.Andre); await pg.waitForTimeout(1300); await pg.click('#pr-acao', { force: true }); await pg.waitForTimeout(1000);
  r.venceu = await pg.evaluate(mm => ({ dano: G.monstro.dano, ganhou: G.banco.Andre - mm, tridente: invPesca("Andre").varas.includes("reiondas"), aviso: $("pr-monstro").textContent }), mm);
  await pg.screenshot({ path: S + '/c2-venceu.png' });
  r.errs = errs; console.log(JSON.stringify(r, null, 1)); await b.close(); })();
