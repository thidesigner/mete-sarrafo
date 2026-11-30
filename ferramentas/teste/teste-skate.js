// Pescaria separada e Pista de skate: na Praça o mar fica fechado e tem a pista; na Pescaria só píer, praia, mar e ilhas.
// Skate: pegar, andar mais rápido, ollie, manobra no ar (pontos e combo), corrimão, cair no meio da manobra, prêmio do dia.
// Uso: na raiz do repositório, rode `python3 -m http.server 8767` e depois `node ferramentas/teste/teste-skate.js <pasta-para-fotos>`.
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2]; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
  await pg.evaluate(() => { window.PRACA_HORA_TESTE = 12; window.EVENTO_TESTE = "nenhum"; window.PESCA_CHEFE_TESTE = "nenhum"; G.perfil = "Andre"; G.banco.Andre = 0; G.historias = { vistas: historiasAgora().map(h => h.id) }; salvar(); ir("lobby"); });
  await pg.click('[data-a="praca"]'); await pg.waitForTimeout(1500); const r = {};
  r.praca = await pg.evaluate(() => ({ modo: PRACA.modo, titulo: document.querySelector(".pr-titulo").textContent, pier: pracaLivre(PIER_MAR.x, -20), mar: pracaLivre(-40, -40), pista: pracaLivre(-36, -12), lagoaVelha: pracaLivre(LAGO.x, LAGO.z) }));
  await pg.evaluate(() => { PRACA.eu.x = SKATE.rack.x; PRACA.eu.z = SKATE.rack.z + 1.2; PRACA.yaw = -.6; PRACA.alt = .55; }); await pg.waitForTimeout(600);
  r.botao = await pg.evaluate(() => $("pr-acao").textContent); await pg.screenshot({ path: S + '/sk-pista.png' });
  await pg.click('#pr-acao', { force: true }); await pg.waitForTimeout(300);
  r.pegou = await pg.evaluate(() => ({ skate: !!PRACA.skate, bit: efeitosPraca() & 64, manobra: !$("pr-manobra").hidden }));
  // anda rápido
  await pg.evaluate(() => { PRACA.eu.x = -30; PRACA.eu.z = -12.5; PRACA.yaw = Math.PI / 2; }); const x0 = await pg.evaluate(() => PRACA.eu.x);
  await pg.keyboard.down('w'); await pg.waitForTimeout(500); await pg.keyboard.up('w'); r.andou = await pg.evaluate(x0 => +(x0 - PRACA.eu.x).toFixed(1), x0);
  // sobe no funbox pela rampa
  r.funbox = await pg.evaluate(() => [alturaSkate(-38.5, -8), alturaSkate(-35, -8), alturaSkate(-32.5, -8), pracaLivre(-35, -6.6)]);
  // ollie + manobra = pontos
  await pg.evaluate(() => { PRACA.eu.x = -36; PRACA.eu.z = -12.5; PRACA.eu.y = 0; PRACA.eu.vy = 0; }); await pg.waitForTimeout(200);
  await pg.evaluate(() => pularPraca()); await pg.waitForFunction(() => PRACA.eu.y > .6); await pg.evaluate(() => manobraSkate()); await pg.waitForTimeout(250);
  await pg.screenshot({ path: S + '/sk-manobra.png' }); await pg.waitForTimeout(1200);
  r.manobra = await pg.evaluate(() => ({ pts: PRACA.skate.pts, combo: PRACA.skate.combo, ultimo: PRACA.skate.ultimo }));
  // cai se aterrissar no meio da manobra
  r.caiu = await pg.evaluate(() => { const S = PRACA.skate, e = PRACA.eu; e.y = 1; S.ar = .2; S.truque = { nome: "Kickflip", eixo: "z", t: .1 }; e.y = 0; e.vy = 0; return null; }); await pg.waitForTimeout(300);
  r.caiu = await pg.evaluate(() => ({ ultimo: PRACA.skate.ultimo, combo: PRACA.skate.combo }));
  // corrimão
  await pg.evaluate(() => { const e = PRACA.eu; e.x = -31.8; e.z = SK_RAIL.z; e.y = SK_RAIL.h; e.vy = 0; PRACA.yaw = Math.PI / 2; PRACA.alt = .35; }); const p0 = await pg.evaluate(() => PRACA.skate.pts);
  await pg.keyboard.down('w'); await pg.waitForTimeout(900); await pg.screenshot({ path: S + '/sk-corrimao.png' }); await pg.keyboard.up('w'); await pg.waitForTimeout(400);
  r.corrimao = await pg.evaluate(p0 => PRACA.skate.pts - p0, p0);
  r.premio = await pg.evaluate(() => { const m0 = G.banco.Andre; ganharPontosSkate(1200, "teste"); return { ganhou: G.banco.Andre - m0, rec: G.skateRec.Andre }; });
  await pg.evaluate(() => largarSkate()); r.largou = await pg.evaluate(() => !PRACA.skate);
  // pescaria separada
  await pg.evaluate(() => fecharPraca(true)); await pg.waitForTimeout(500); await pg.evaluate(() => { window.PESCA_INICIO_TESTE = "pier"; }); await pg.click('[data-a="pescaria"]'); await pg.waitForTimeout(1500);
  r.pesca = await pg.evaluate(() => ({ modo: PRACA.modo, titulo: document.querySelector(".pr-titulo").textContent, praia: pracaLivre(-30, -17.8), bosque: pracaLivre(-35, -5), praca: pracaLivre(0, 5), pista: pracaLivre(-36, -12) }));
  await pg.evaluate(() => { const e = PRACA.eu; e.x = -27; e.z = -17.8; PRACA.yaw = 2.8; PRACA.alt = .4; }); await pg.waitForTimeout(600); await pg.screenshot({ path: S + '/sk-praia.png' });
  r.praiaBotoes = await pg.evaluate(() => { const out = []; for (const [x, z] of [[LOJA_PESCA.x, LOJA_PESCA.z + 1.4], [AQUARIO.x, AQUARIO.z]]) { PRACA.eu.x = x; PRACA.eu.z = z; out.push(lugaresPraca().find(l => Math.hypot(x - l.x, z - l.z) < l.r).txt); } return out; });
  r.lagoa = await pg.evaluate(() => { const e = PRACA.eu; e.x = PESCA_LUGAR.x; e.z = PESCA_LUGAR.z; return lugaresPraca().find(l => Math.hypot(e.x - l.x, e.z - l.z) < l.r).txt; });
  await pg.evaluate(() => { PRACA.yaw = 0; PRACA.alt = .5; }); await pg.waitForTimeout(600); await pg.screenshot({ path: S + '/sk-lagoa.png' });
  r.errs = errs; console.log(JSON.stringify(r, null, 1)); await b.close(); })();
