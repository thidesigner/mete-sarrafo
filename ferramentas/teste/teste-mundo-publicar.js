// Construir melhor e Publicar: barra com abas, blocos com textura, pincel 3x3, construção pronta, desfazer/refazer, céu e chão,
// pergunta "Publicar?" ao sair, mundo publicado passando de um celular para outro pela Praça, vistas e telão do mais visto.
// Uso: na raiz do repositório, rode `python3 -m http.server 8767` e depois `node ferramentas/teste/teste-mundo-publicar.js <pasta-para-fotos>`.
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2]; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const errs = [], abrir = async n => { const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(n + ': ' + e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(n + ' console: ' + m.text()); });
    await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
    await pg.evaluate(n => { if (n !== "Andre") { G.mundosPub = []; G.mundos = {}; G.mundosVistos = {}; } G.perfil = n; G.banco[n] = 500; G.historias = { vistas: historiasAgora().map(h => h.id) }; salvar(); ir("lobby"); }, n); return pg; };
  const a = await abrir("Andre"), r = {};
  await a.evaluate(() => { ir("mundos"); $("mb-nome").value = "Castelo"; acoes.mundoNovo(); }); await a.waitForTimeout(1200);
  await a.screenshot({ path: S + '/mp-barra.png' });
  // tocar no meio da tela põe blocos: pincel 3x3 de pedra, depois uma casinha pronta
  const toque = async (x, y) => { await a.mouse.move(x, y); await a.mouse.down(); await a.mouse.up(); await a.waitForTimeout(150); };
  await a.evaluate(() => { MB.yaw = 0; MB.alt = .6; }); await a.waitForTimeout(300);
  await a.click('[data-cat="blocos"]');
  await a.evaluate(() => { MB.tipo = MB_TIPOS.findIndex(t => t.k === "pedra"); MB.pincel = 3; mbPaleta(); });
  const n0 = await a.evaluate(() => MB.blocos.size); await toque(195, 560); const n1 = await a.evaluate(() => MB.blocos.size);
  r.pincel = n1 - n0;
  await a.evaluate(() => mbDesfazer()); r.desfez = await a.evaluate(() => MB.blocos.size); await a.evaluate(() => mbRefazer()); r.refez = await a.evaluate(() => MB.blocos.size);
  await a.click('[data-cat="prontos"]'); await a.click('[data-pr="0"]'); await toque(195, 470); r.casinha = await a.evaluate(() => MB.blocos.size);
  await a.evaluate(() => { MB.mundo.ceu = "tarde"; MB.mundo.chao = "areia"; mbAplicarCena(); MB.yaw = .6; MB.alt = .5; MB.eu.y = 3; }); await a.waitForTimeout(500);
  await a.screenshot({ path: S + '/mp-construido.png' });
  await a.click('[data-cat="especiais"]'); await a.waitForTimeout(150); await a.screenshot({ path: S + '/mp-especiais.png' });
  await a.click('#mb-ajustes'); await a.waitForTimeout(200); await a.evaluate(() => $("mb-painel-c").scrollTop = 9999); await a.screenshot({ path: S + '/mp-ajustes.png' }); await a.click('#mb-fechar');
  await a.click('#mb-sair'); await a.waitForTimeout(500);
  r.pergunta = await a.evaluate(() => !!document.querySelector(".mb-pergunta")); await a.screenshot({ path: S + '/mp-pergunta.png' });
  await a.click('.mb-pergunta [data-a="mundoPublicar"]'); await a.waitForTimeout(300);
  r.publicado = await a.evaluate(() => mundosPub().map(e => [e.a, e.b.length, e.ceu]));
  // Andre vai para a Praça; Maria chega e recebe o mundo
  await a.evaluate(() => ir("lobby")); await a.click('[data-a="praca"]'); await a.waitForTimeout(1500);
  const m = await abrir("Maria"); await m.click('[data-a="praca"]'); await m.waitForTimeout(13000);
  r.mariaRecebeu = await m.evaluate(() => pubAtivos(true).map(e => [e.a, e.b.length, e.v]));
  // Maria joga: conta 1 vista, e a vista volta para o Andre
  await m.evaluate(() => { fecharPraca(true); jogarPub(pubAtivos(true)[0]); }); await m.waitForTimeout(1200); await m.screenshot({ path: S + '/mp-maria-joga.png' });
  r.mariaVistas = await m.evaluate(() => pubAtivos(true)[0].v); await m.evaluate(() => { mundoFechar(); }); await m.waitForTimeout(300);
  await m.screenshot({ path: S + '/mp-lista.png', fullPage: true });
  await m.evaluate(() => { ir("lobby"); }); await m.click('[data-a="praca"]'); await m.waitForTimeout(13000);
  r.andreVistas = await a.evaluate(() => mundosPub().map(e => [e.a, e.v, !!e.dono, e.x || 0]));
  await a.evaluate(() => { PRACA.eu.x = TELAO_MUNDO.x * .82; PRACA.eu.z = TELAO_MUNDO.z * .82; PRACA.yaw = Math.atan2(-TELAO_MUNDO.x, -TELAO_MUNDO.z); PRACA.alt = .25; }); await a.waitForTimeout(3500);
  r.telao = await a.evaluate(() => !!PRACA.telaoMundo); r.botao = await a.evaluate(() => $("pr-acao").hidden ? null : $("pr-acao").textContent);
  await a.screenshot({ path: S + '/mp-telao.png' });
  // segurança: mundo com coisa estranha é limpo
  r.limpo = await a.evaluate(() => { receberMundoPub({ a: "<b>X</b>", id: "zz9", em: Date.now(), v: 5, b: [[999, 0, 0, 0, 0], [1, 1, 1, 99, 0], [2, 0, 2, 0, 1]], nome: "palavrão" }); const e = acharPub("bX/b", "zz9"); return e ? { a: e.a, b: e.b.length, nome: mundoDoPub(e).nome } : null; });
  r.errs = errs; console.log(JSON.stringify(r, null, 1)); await b.close(); })();
