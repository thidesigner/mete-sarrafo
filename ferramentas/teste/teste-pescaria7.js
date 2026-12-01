// Pescaria 7: começa na Ilha do Porto (maior, com farol, Estaleiro, Peixaria e arco), Ilha no Céu de balão com pesca nas nuvens e Competição de pesca do dia.
// Uso: na raiz do repositório, rode `python3 -m http.server 8767` e depois `node ferramentas/teste/teste-pescaria7.js <pasta-para-fotos>`.
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2]; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
  await pg.evaluate(() => { window.PRACA_HORA_TESTE = 12; window.PESCA_CLIMA_TESTE = "sol"; window.PESCA_CHEFE_TESTE = "nenhum"; window.EVENTO_TESTE = "nenhum"; window.MONSTRO_TESTE = null; G.perfil = "Andre"; G.banco.Andre = 1000; G.pescaXp = { Andre: xpPara(4) }; G.historias = { vistas: historiasAgora().map(h => h.id) }; salvar(); ir("lobby"); });
  await pg.click('[data-a="pescaria"]'); await pg.waitForTimeout(2000); const r = {};
  const botao = () => pg.evaluate(() => $("pr-acao").hidden ? null : $("pr-acao").textContent);
  r.inicio = await pg.evaluate(() => ({ naPorto: Math.hypot(PRACA.eu.x - ILHAS.porto.x, PRACA.eu.z - ILHAS.porto.z) < ILHAS.porto.r, r: ILHAS.porto.r }));
  await pg.screenshot({ path: S + '/p7-inicio.png' });
  await pg.evaluate(() => { const p = posPorto(PORTO_NOVO.farol), e = PRACA.eu; e.x = p.x - 6; e.z = p.z + 6; e.y = .2; PRACA.yaw = -2.4; PRACA.alt = .3; }); await pg.waitForTimeout(600); await pg.screenshot({ path: S + '/p7-farol.png' });
  await pg.evaluate(() => { const p = posPorto(PORTO_NOVO.estaleiro), e = PRACA.eu; e.x = p.x - 1.6; e.z = p.z; e.y = .2; PRACA.yaw = -Math.PI / 2; PRACA.alt = .35; }); await pg.waitForTimeout(500);
  r.estaleiro = await botao(); await pg.screenshot({ path: S + '/p7-estaleiro.png' });
  await pg.evaluate(() => { const p = posPorto(PORTO_NOVO.placa), e = PRACA.eu; e.x = p.x; e.z = p.z + 1.3; e.y = .2; PRACA.yaw = 0; }); await pg.waitForTimeout(400); r.placa = await botao();
  // competição: pega um peixe grande e confere o lugar; depois vira o dia
  r.comp = await pg.evaluate(() => { const c = compEstado(); c.por.Andre = { k: "atum", tam: 9999 }; const l1 = lugarComp("Andre"); const m0 = G.banco.Andre; c.dia = "2000-01-01"; acertarComp(); return { lugar: l1, ganhou: G.banco.Andre - m0, rivais: rivaisComp(diaBR()).length, ultimo: !!G.compPesca.ultimo }; });
  await pg.evaluate(() => { compEstado().por.Andre = { k: "salmao", tam: 50 }; abrirPainelPraca("🏆 Competição do dia", compHTML); }); await pg.waitForTimeout(300); await pg.screenshot({ path: S + '/p7-competicao.png' }); await pg.evaluate(() => fecharPainelPraca());
  // balão para a Ilha no Céu
  await pg.evaluate(() => { const p = posPorto(PORTO_NOVO.balao), e = PRACA.eu; e.x = p.x; e.z = p.z + 1.6; e.y = .2; PRACA.yaw = 0; }); await pg.waitForTimeout(400); r.balaoBotao = await botao();
  await pg.evaluate(() => viagemBalao(true)); await pg.waitForTimeout(3500); r.subindo = await pg.evaluate(() => ({ y: Math.round(PRACA.eu.y), balao: !!PRACA.balao })); await pg.screenshot({ path: S + '/p7-balao.png' });
  await pg.waitForFunction(() => !PRACA.balao, null, { timeout: 40000 }); await pg.waitForTimeout(300); r.ceu = await pg.evaluate(() => ({ y: +PRACA.eu.y.toFixed(1), noCeu: noCeu(), nado: !!PRACA.nado, balao: !!PRACA.balao }));
  await pg.evaluate(() => { PRACA.yaw = 2.8; PRACA.alt = .3; }); await pg.waitForTimeout(400); await pg.screenshot({ path: S + '/p7-ceu.png' });
  // andar até a beirada não deixa cair; pescar nas nuvens
  r.beirada = await pg.evaluate(() => ({ dentro: pracaLivre(CEU.x, CEU.z), fora: pracaLivre(CEU.x + CEU.r + 1, CEU.z) }));
  await pg.evaluate(() => { const e = PRACA.eu; e.x = CEU.x; e.z = CEU.z - CEU.r - 2.2; e.y = CEU.y; e.r = 0; PRACA.yaw = 0; PRACA.alt = .3; }); await pg.waitForTimeout(600);
  r.pescarBotao = await botao(); r.pesca = await pg.evaluate(() => { pescarNuvens(); const P = PRACA.pesca; if (!P) return null; P.forca = .9; lancarPesca(P); return { zona: P.zona, alvoY: +P.alvo.y.toFixed(1) }; });
  await pg.waitForTimeout(1200); await pg.evaluate(() => { const P = PRACA.pesca; if (P && P.fase === "espera") morderPeixe(P); }); await pg.waitForTimeout(800);
  r.briga = await pg.evaluate(() => ({ fase: PRACA.pesca && PRACA.pesca.fase, peixe: PRACA.pesca && PRACA.pesca.px && PRACA.pesca.px.z, boiaY: +PRACA.bosque.boia.position.y.toFixed(1) })); await pg.screenshot({ path: S + '/p7-pesca-nuvens.png' });
  r.pegou = await pg.evaluate(() => { const P = PRACA.pesca; P.prog = 1.2; return true; }); await pg.waitForTimeout(800); r.depois = await pg.evaluate(() => ({ livro: Object.keys((G.peixes || {}).Andre || {}).filter(k => PEIXES.some(p => p.k === k && p.z === "ceu")), comp: compEstado().por.Andre }));
  await pg.evaluate(() => { const p = $("pp-pegou"); if (p) p.hidden = true; });
  // voltar de balão
  await pg.evaluate(() => { const e = PRACA.eu; e.x = CEU.x + CEU_BALAO.dx; e.z = CEU.z + CEU_BALAO.dz - 2.4; e.y = CEU.y; }); await pg.waitForTimeout(400); r.descerBotao = await botao();
  await pg.evaluate(() => viagemBalao(false)); await pg.waitForTimeout(500); await pg.waitForFunction(() => !PRACA.balao, null, { timeout: 40000 }); await pg.waitForTimeout(300); r.voltou = await pg.evaluate(() => ({ y: +PRACA.eu.y.toFixed(1), naPorto: Math.hypot(PRACA.eu.x - ILHAS.porto.x, PRACA.eu.z - ILHAS.porto.z) < ILHAS.porto.r, nado: !!PRACA.nado }));
  // peixes do céu desenhados
  await pg.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#5aa0d8;display:flex;flex-wrap:wrap;gap:6px;padding:6px'; d.innerHTML = PEIXES.filter(p => p.z === "ceu").map(p => `<div style="color:#fff;font:11px sans-serif;text-align:center"><img src="${urlPeixe(p.k)}" style="width:170px;height:85px;display:block">${p.nome}</div>`).join(""); document.body.appendChild(d); }); await pg.waitForTimeout(300);
  await pg.screenshot({ path: S + '/p7-peixes-ceu.png' });
  r.errs = errs; console.log(JSON.stringify(r, null, 1)); await b.close(); })();
