// Pescaria 8: mar maior com Dunas e Selva, elevador para o Santuário das Relíquias (altar e lago), peixe anunciado, Totem do Dragão, aura da vara, bússola, lista de pessoas e aviso pela rede.
// Uso: na raiz do repositório, rode `python3 -m http.server 8767` e depois `node ferramentas/teste/teste-pescaria8.js <pasta-para-fotos>`.
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2]; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const errs = [], abrir = async nome => { const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(nome + ': ' + e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(nome + ' console: ' + m.text()); });
    await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
    await pg.evaluate(n => { window.PRACA_HORA_TESTE = 21; window.PESCA_CLIMA_TESTE = "sol"; window.PESCA_CHEFE_TESTE = "nenhum"; window.EVENTO_TESTE = "nenhum"; window.MONSTRO_TESTE = null; window.ANUNCIADO_TESTE = "nenhum";
      G.perfil = n; G.banco[n] = 9000; G.pescaXp = { [n]: xpPara(9) }; G.historias = { vistas: historiasAgora().map(h => h.id) }; salvar(); ir("lobby"); }, nome);
    await pg.click('[data-a="pescaria"]'); await pg.waitForTimeout(2000); return pg; };
  const a = await abrir("Andre"), m = await abrir("Maria"); const r = {}, botao = () => a.evaluate(() => $("pr-acao").hidden ? null : $("pr-acao").textContent);
  r.mapa = await a.evaluate(() => ({ mar: [MAR.x0, MAR.z1], ilhas: Object.keys(ILHAS).length, rumo: !$("pr-rumo").hidden && $("pr-rumo").textContent, gente: (() => { $("pr-gente").click(); const n = document.querySelectorAll('#pr-painel .pp-item').length; fecharPainelPraca(); return n; })() }));
  for (const k of ["dunas", "selva"]) { await a.evaluate(k => { const c = chegadaIlha(k), e = PRACA.eu; e.x = c.x; e.z = c.z + 1; e.y = .2; PRACA.yaw = 0; PRACA.alt = .45; }, k); await a.waitForTimeout(900); await a.screenshot({ path: `${S}/p8-${k}.png` }); }
  // elevador e santuário
  await a.evaluate(() => { const e = PRACA.eu; e.x = ELEV.x; e.z = ELEV.z + 1; e.y = .2; PRACA.yaw = 0; PRACA.alt = .35; }); await a.waitForTimeout(600); r.botaoElev = await botao(); await a.screenshot({ path: S + '/p8-templo.png' });
  await a.evaluate(() => viagemElevador(true)); await a.waitForTimeout(1500); await a.waitForFunction(() => !PRACA.elev, null, { timeout: 40000 }); await a.waitForTimeout(500);
  r.sant = await a.evaluate(() => ({ y: PRACA.eu.y, noSant: noSant(), nado: !!PRACA.nado, livre: pracaLivre(SANT.x - 5, SANT.z), parede: pracaLivre(SANT.x - 20, SANT.z), lago: pracaLivre(SANT.x + 8, SANT.z - 7) }));
  await a.evaluate(() => { const e = PRACA.eu; e.x = SANT.x - 2; e.z = SANT.z + 7; PRACA.yaw = .3; PRACA.alt = .3; }); await a.waitForTimeout(800); await a.screenshot({ path: S + '/p8-santuario.png' });
  await a.evaluate(() => { const e = PRACA.eu; e.x = SANT_ALTAR.x; e.z = SANT_ALTAR.z + 3.2; }); await a.waitForTimeout(400); r.botaoAltar = await botao(); await a.click('#pr-acao', { force: true }); await a.waitForTimeout(400); await a.screenshot({ path: S + '/p8-altar.png' }); await a.evaluate(() => fecharPainelPraca());
  r.pescaSant = await a.evaluate(() => { pescarSantuario(); const P = PRACA.pesca; P.forca = .9; lancarPesca(P); return P.zona; }); await a.waitForFunction(() => PRACA.pesca && PRACA.pesca.fase === "espera", null, { timeout: 20000 });
  await a.evaluate(() => { const P = PRACA.pesca; if (P && P.fase === "espera") morderPeixe(P); }); await a.waitForTimeout(700);
  r.brigaSant = await a.evaluate(() => ({ fase: PRACA.pesca && PRACA.pesca.fase, z: PRACA.pesca && PRACA.pesca.px && PRACA.pesca.px.z, boiaY: Math.round(PRACA.bosque.boia.position.y) })); await a.screenshot({ path: S + '/p8-lago.png' });
  await a.evaluate(() => { pararPesca(); const e = PRACA.eu; e.x = ELEV.x; e.z = ELEV.z; }); await a.waitForTimeout(400); r.botaoSubir = await botao();
  await a.evaluate(() => viagemElevador(false)); await a.waitForTimeout(1500); await a.waitForFunction(() => !PRACA.elev, null, { timeout: 40000 }); r.subiu = await a.evaluate(() => Math.round(PRACA.eu.y * 10) / 10);
  // peixe anunciado: aviso, coluna de luz e o 1º a pegar
  await a.evaluate(() => { window.ANUNCIADO_TESTE = true; }); await m.evaluate(() => { window.ANUNCIADO_TESTE = true; });
  r.anun = await a.evaluate(() => { const an = anunciadoAgora(); const e = PRACA.eu; e.x = an.x + 6; e.z = an.z + 6; return { k: an.px.k, perto: an.perto.nome }; });
  await a.evaluate(() => { const an = anunciadoAgora(); entrarBarco({ x: an.x + 8, z: an.z + 8, r: Math.atan2(8, 8) }); PRACA.yaw = Math.atan2(8, 8); PRACA.alt = .25; }); await a.waitForTimeout(1200);
  r.faixa = await a.evaluate(() => !$("pr-anuncio").hidden && $("pr-anuncio").textContent); await a.screenshot({ path: S + '/p8-anunciado.png' });
  r.pegouAnun = await a.evaluate(() => { const an = anunciadoAgora(); for (let i = 0; i < 40; i++) { comecarPesca(); const P = PRACA.pesca; P.base = { x: an.x, z: an.z }; P.vara = varaDe("Andre"); P.fase = "espera"; P.alvo = new THREE.Vector3(an.x, .06, an.z); morderPeixe(P); if (P.anunciado) { P.prog = 1; pegarPeixe(P); return { tentativas: i + 1, k: P.px.k, marcado: anunPego(an.id) }; } pararPesca(); } return null; });
  await a.waitForTimeout(1500); r.mariaSoube = await m.evaluate(() => ({ faixa: $("pr-anuncio").textContent, marcado: anunPego(anunciadoAgora().id) }));
  await a.evaluate(() => { const p = $("pp-pegou"); if (p) p.hidden = true; });
  // totem do dragão
  r.dragao = await a.evaluate(() => { const inv = invPesca("Andre"); inv.totens = { dragao: 1 }; acoes.usarTotem({ dataset: { k: "dragao" } }); const d = dragaoAtivo(); for (let i = 0; i < 30; i++) { comecarPesca(); const P = PRACA.pesca; P.vara = varaDe("Andre"); P.fase = "espera"; P.alvo = new THREE.Vector3(PRACA.eu.x, .06, PRACA.eu.z - 3); morderPeixe(P); if (P.dragao) { const k = P.px.k; pararPesca(); return { k, totem: d && d.k, tent: i + 1 }; } pararPesca(); } return null; });
  r.abaTotens = await a.evaluate(() => { PRACA.pescaAba = "totens"; abrirPainelPraca("🗿", lojaPescaHTML); const n = document.querySelectorAll('#pr-painel [data-a="pescaTotem"]').length, d = !!document.querySelector('#pr-painel [data-a="pescaTotem"][data-k="dragao"]'); fecharPainelPraca(); return { n, dragao: d }; });
  await a.waitForTimeout(1200); r.mariaDragao = await m.evaluate(() => $("pr-anuncio").textContent);
  // aura da vara cara
  r.aura = await a.evaluate(() => { PRACA.barco = null; tirarBarco(PRACA.eu.m); const i = ILHAS.porto, e = PRACA.eu; e.x = i.x; e.z = i.z + 10; e.y = .2; const inv = invPesca("Andre"); inv.varas.push("ouro"); inv.vara = "ouro"; return true; }); await a.waitForTimeout(900);
  r.aura = await a.evaluate(() => !!PRACA.eu.m.aura); await a.screenshot({ path: S + '/p8-aura.png' });
  await a.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#123;display:flex;flex-wrap:wrap;gap:4px;padding:4px'; d.innerHTML = PEIXES.slice(-22).map(p => `<div style="color:#fff;font:10px sans-serif;text-align:center"><img src="${urlPeixe(p.k)}" style="width:120px;height:60px;display:block">${p.nome}</div>`).join(""); document.body.appendChild(d); }); await a.waitForTimeout(300); await a.screenshot({ path: S + '/p8-peixes.png' });
  r.errs = errs; console.log(JSON.stringify(r, null, 1)); await b.close(); })();
