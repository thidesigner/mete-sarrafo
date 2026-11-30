// Eventos 5 e o Abismo: Lua de sangue, Festa de Natal (presentes, Papai Noel), Chuva de peixes, Noite dos chefes e o submarino do Abismo.
// Uso: na raiz do repositório, rode `python3 -m http.server 8767` e depois `node ferramentas/teste/teste-eventos5.js <pasta-para-fotos>`.
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2]; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
  await pg.evaluate(() => { window.PRACA_HORA_TESTE = 12; window.PESCA_CHEFE_TESTE = null; G.perfil = "Andre"; G.banco.Andre = 1000; G.pescaXp = { Andre: xpPara(9) }; G.historias = { vistas: historiasAgora().map(h => h.id) }; salvar(); ir("lobby"); });
  await pg.evaluate(() => { window.PESCA_INICIO_TESTE = "pier"; }); await pg.click('[data-a="pescaria"]'); await pg.waitForTimeout(1500); const r = {};
  // Lua de sangue
  await pg.evaluate(() => { window.EVENTO_TESTE = "sangue"; window.PRACA_HORA_TESTE = 23; const p = pontoIlha("porto"), e = PRACA.eu; e.x = p.x; e.z = p.z + 2; e.y = .2; PRACA.yaw = .3; }); await pg.waitForTimeout(1500);
  r.sangue = await pg.evaluate(() => { let n = 0; for (let i = 0; i < 2000; i++) if (sortearPeixe("mar", .5).evento === "sangue") n++; return { clima: climaPesca().k, sombrios: n, tela: $("praca").classList.contains("pr-sangue") }; });
  await pg.screenshot({ path: S + '/e5-sangue.png' });
  // Noite dos chefes
  r.noite = await pg.evaluate(() => { window.EVENTO_TESTE = "noitechefes"; return chefesAgora().length; });
  // Natal
  await pg.evaluate(() => { window.EVENTO_TESTE = "natal"; window.PRACA_HORA_TESTE = 12; const np = posIlha("porto", [NOEL.dx, NOEL.dz]), e = PRACA.eu; e.x = np.x + 1; e.z = np.z + 2; e.y = .2; PRACA.yaw = 2.6; PRACA.alt = .4; }); await pg.waitForTimeout(1200);
  r.botaoNoel = await pg.evaluate(() => $("pr-acao").hidden ? null : $("pr-acao").textContent); await pg.screenshot({ path: S + '/e5-natal.png' });
  r.natalPeixes = await pg.evaluate(() => { let n = 0; for (let i = 0; i < 2000; i++) if (sortearPeixe("mar", .3).evento === "natal") n++; return n; });
  r.presente = await pg.evaluate(() => { const q = presentesNatal()[0], e = PRACA.eu; PRACA.eu.x = CAIS_PIER.x; PRACA.eu.z = CAIS_PIER.z; entrarBarco({ x: q.x, z: q.z + 1, r: 0 }); return null; }); await pg.waitForTimeout(700);
  r.presente = await pg.evaluate(() => ({ pegos: presentesPegos("Andre").length, missao: missaoNoel("Andre") })); await pg.screenshot({ path: S + '/e5-presente.png' });
  r.noel = await pg.evaluate(() => { const s = missaoNoel("Andre"); s.n = 3; const m0 = G.banco.Andre; acoes.noelPremio(); return { ganhou: G.banco.Andre - m0, etapa: missaoNoel("Andre").e }; });
  // chuva de peixes
  await pg.evaluate(() => { descerBarco(CAIS_PIER); window.EVENTO_TESTE = "chuva"; PRACA.eu.x = 0; PRACA.eu.z = 8; PRACA.eu.y = 0; PRACA.yaw = 0; PRACA.alt = .5; }); await pg.waitForTimeout(3500);
  await pg.screenshot({ path: S + '/e5-chuva.png' });
  r.chuva = await pg.evaluate(() => { const F = PRACA.bosque.festa, m0 = G.banco.Andre; const c = F.cai.find(q => q.chao != null); if (c) { PRACA.eu.x = c.x; PRACA.eu.z = c.z; } return { caindo: F.cai.length, m0 }; }); await pg.waitForTimeout(500);
  r.chuva.pegou = await pg.evaluate(() => chuvaEstado().n);
  // Abismo de submarino
  await pg.evaluate(() => { window.EVENTO_TESTE = "nenhum"; PRACA.eu.x = CAIS_PIER.x; PRACA.eu.z = CAIS_PIER.z; entrarBarco({ x: ABISMO.x, z: ABISMO.z + 5, r: 0 }); PRACA.yaw = 0; }); await pg.waitForTimeout(600);
  r.botaoAbismo = await pg.evaluate(() => $("pr-acao").textContent); await pg.click('#pr-acao', { force: true }); await pg.waitForTimeout(400);
  await pg.evaluate(() => { PRACA.subDesce = true; }); await pg.waitForTimeout(3000); await pg.evaluate(() => { PRACA.subDesce = false; PRACA.sub.y = -50; }); await pg.waitForTimeout(800);
  r.sub = await pg.evaluate(() => ({ sub: !!PRACA.sub, y: Math.round(PRACA.eu.y), botao: $("pr-acao").textContent, hud: $("pr-sub").textContent })); await pg.screenshot({ path: S + '/e5-abismo.png' });
  r.pescaAbismo = await pg.evaluate(() => { pescarDoSub(); const P = PRACA.pesca; P.vara = varaDe("Andre"); P.alvo = new THREE.Vector3(PRACA.eu.x, .06, PRACA.eu.z - 3); P.fase = "espera"; morderPeixe(P); return { zona: P.zona, peixe: P.px.k, z: P.px.z }; });
  await pg.waitForTimeout(400); await pg.screenshot({ path: S + '/e5-abismo-pesca.png' });
  await pg.evaluate(() => { pararPesca(); PRACA.sub.y = -1.5; }); await pg.waitForTimeout(500); r.subir = await pg.evaluate(() => $("pr-acao").textContent);
  await pg.click('#pr-acao', { force: true }); await pg.waitForTimeout(400); r.saiu = await pg.evaluate(() => ({ sub: !!PRACA.sub, barco: !!PRACA.barco, corpo: PRACA.eu.m.corpo.visible }));
  r.errs = errs; console.log(JSON.stringify(r, null, 1)); await b.close(); })();
