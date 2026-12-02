// Loja diária, bestiário por lugar, cartões das varas, título em cima da cabeça, +XP perto de amigos e Novidades.
// Uso: na raiz do repositório, rode `python3 -m http.server 8767` e depois `node ferramentas/teste/teste-loja-diaria.js <pasta-para-fotos>`.
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2]; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
  await pg.evaluate(() => { window.NOVIDADES_TESTE = 1; window.PRACA_HORA_TESTE = 12; window.PESCA_CLIMA_TESTE = "sol"; window.PESCA_CHEFE_TESTE = "nenhum"; window.EVENTO_TESTE = "nenhum"; window.MONSTRO_TESTE = null; G.perfil = "Andre"; G.banco.Andre = 20000; G.pescaXp = { Andre: xpPara(9) };
    G.titulosPesca = { Andre: ["Caçador de Chefes", "Mestre: Porto"] }; G.peixes = { Andre: Object.fromEntries(PEIXES.filter(p => p.z === "porto" || p.z === "lago").map(p => [p.k, 1])) }; G.historias = { vistas: historiasAgora().map(h => h.id) }; salvar(); ir("lobby"); });
  await pg.click('[data-a="pescaria"]'); await pg.waitForTimeout(4500); const r = {};
  r.novidadesAbriu = await pg.evaluate(() => !$("pr-painel").hidden && $("pr-painel-t").textContent); await pg.screenshot({ path: S + '/ld-novidades.png' });
  await pg.evaluate(() => fecharPainelPraca());
  r.itens = await pg.evaluate(() => [...document.querySelectorAll("#pr-itens button")].map(b => b.dataset.k));
  await pg.keyboard.press('6'); await pg.waitForTimeout(200); r.tecla6 = await pg.evaluate(() => $("pr-painel-t").textContent); await pg.evaluate(() => fecharPainelPraca());
  await pg.evaluate(() => acoes.hotItem({ dataset: { k: "diaria" } })); await pg.waitForTimeout(300); await pg.screenshot({ path: S + '/ld-loja.png' });
  r.loja = await pg.evaluate(() => { const of1 = ofertasLojaDia("Andre").map(o => o.nome), m0 = G.banco.Andre, rl = invPesca("Andre").reliquias || 0;
    acoes.lojaDiaComprar({ dataset: { i: "0" } }); const comprou = { gastou: m0 - G.banco.Andre, rel: (invPesca("Andre").reliquias || 0) - rl };
    acoes.lojaDiaComprar({ dataset: { i: "0" } }); const deNovo = m0 - G.banco.Andre;
    const m1 = G.banco.Andre; acoes.lojaDiaTrocar(); const of2 = ofertasLojaDia("Andre").map(o => o.nome);
    return { n: of1.length, comprou, deNovo, trocaCusta: m1 - G.banco.Andre, mudou: JSON.stringify(of1) !== JSON.stringify(of2), comp: estadoLojaDia("Andre").comp.length }; });
  await pg.evaluate(() => { PRACA.pescaAba = "varas"; abrirPainelPraca("🎣 Varas", lojaPescaHTML); }); await pg.waitForTimeout(300); await pg.screenshot({ path: S + '/ld-varas.png' });
  r.barrasVara = await pg.evaluate(() => document.querySelectorAll("#pr-painel-c .bs-l").length);
  await pg.evaluate(() => { fecharPainelPraca(); acoes.hotItem({ dataset: { k: "livro" } }); }); await pg.waitForTimeout(400); await pg.screenshot({ path: S + '/ld-bestiario.png' });
  r.best = await pg.evaluate(() => bestiarioLugares("Andre").filter(x => x.pct === 100).map(x => x.z));
  await pg.evaluate(() => { acoes.usarTitulo({ dataset: { t: "Caçador de Chefes" } }); fecharPainelPraca(); }); await pg.waitForTimeout(800);
  r.titulo = await pg.evaluate(() => PRACA.eu.m.nvTag && PRACA.eu.m.nvTag.userData.ch);
  r.valido = await pg.evaluate(() => [tituloValido("Caçador de Chefes"), tituloValido(`Mestre: ${nomeLugarPesca("porto").replace(/^\S+ /, "")}`), tituloValido("qualquer coisa")]);
  await pg.evaluate(() => { pracaOutro("x1", { nome: "Amigo", skin: "classico", nv: 14, tt: "Amigo das Baleias" }); pracaPos("x1", PRACA.eu.x + 2, PRACA.eu.z - 2, 0, 0, 0); PRACA.yaw = PRACA.eu.r + Math.PI; PRACA.alt = .15; }); await pg.waitForTimeout(1500);
  r.amigo = await pg.evaluate(() => ({ tag: PRACA.outros.get("x1").m.nvTag && PRACA.outros.get("x1").m.nvTag.userData.ch, xp: $("pr-xpb").textContent, bonus: bonusXpAmigos() }));
  r.xp = await pg.evaluate(() => { const a = xpPescaDe("Andre"); ganharXpPesca("Andre", 100); return xpPescaDe("Andre") - a; });
  await pg.screenshot({ path: S + '/ld-plaquinha.png' });
  r.errs = errs; console.log(JSON.stringify(r, null, 1)); await b.close(); })();
