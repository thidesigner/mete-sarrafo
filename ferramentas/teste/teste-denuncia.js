// Denunciar e bloquear: na Praça (👥 lista de pessoas), a denúncia chega no celular do ADM, o bloqueado some e não fala;
// amigo bloqueado é ignorado; mundo bloqueado some; menu ☰ e tela "Denunciar ou bloquear"; limite de 10 por dia.
// Uso: python3 -m http.server 8767 na raiz e node ferramentas/teste/teste-denuncia.js <pasta-para-fotos>
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => {
  const S = process.argv[2] || __dirname; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 820 }, deviceScaleFactor: 1 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  await ctx.addInitScript(() => { window.__falas = []; Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => [], cancel() {}, speak(u) { window.__falas.push(u.text); } } }); window.SpeechSynthesisUtterance = function (t) { this.text = t; }; });
  const errs = [];
  const abre = async (pref, nome) => {
    const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(pref + e.message)); pg.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|Failed to load resource/.test(m.text())) errs.push(pref + m.text()); });
    await pg.addInitScript(p => { for (const m of ['getItem', 'setItem', 'removeItem']) { const o = Storage.prototype[m]; Storage.prototype[m] = function (k, ...r) { return o.call(this, p + k, ...r); }; } }, pref);
    await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
    await pg.evaluate(n => { G.perfil = n; G.banco[n] = 100; G.inv = G.inv || {}; G.inv[n] = { vidas: 0 }; G.historias = { vistas: historiasAgora().map(h => h.id) }; G.tela = 'lobby'; salvar(); render(); }, nome); await pg.waitForTimeout(500);
    return pg;
  };
  const P = await abre('P:', 'Pai'), A = await abre('A:', 'Andre'), L = await abre('L:', 'Leo');
  await P.evaluate(() => { ajustesAbertos = true; ADM.aba = 'den'; ir('adm'); }); await P.waitForTimeout(1500);
  const r = {};
  r.admLigado = await P.evaluate(() => G.admAparelho === true && !!EST.adm);
  // Andre e Leo na Praça; Leo fala uma frase
  await A.evaluate(() => acoes.praca()); await A.waitForTimeout(1500); await L.evaluate(() => acoes.praca()); await L.waitForTimeout(2500);
  await A.evaluate(() => { PRACA.eu.x = 0; PRACA.eu.z = 2; }); await L.evaluate(() => { PRACA.eu.x = 0; PRACA.eu.z = 6; }); await A.waitForTimeout(1500);
  await L.evaluate(() => { PR.ultFala = 0; pracaFalar({ f: 3 }); }); await A.waitForTimeout(1000);
  r.ouviuAntes = await A.evaluate(() => window.__falas.length);
  // 👥 lista de pessoas -> 🚩
  await A.click('#pr-gente'); await A.waitForTimeout(500); await A.screenshot({ path: S + '/den-gente.png' });
  r.botaoNaLista = await A.$$eval('#pr-painel [data-a="denAbrir"]', l => l.map(e => e.dataset.n));
  await A.click('#pr-painel [data-a="denAbrir"]'); await A.waitForTimeout(300);
  await A.click('.den-mot[data-i="0"]'); await A.waitForTimeout(200); await A.screenshot({ path: S + '/den-janela.png' });
  await A.click('.den-ok'); await A.waitForTimeout(500);
  r.minha = await A.evaluate(() => ({ den: G.denuncias.map(d => [d.nome, d.m, d.fr, d.onde]), bloq: G.bloq.map(b => b.t + ':' + b.k) }));
  await A.evaluate(() => entregarDenuncias()); await A.waitForTimeout(2500);
  r.chegouNoAdm = await P.evaluate(() => (G.denAdm || []).map(d => [d.de, d.nome, d.tipo, d.m, d.fr]));
  r.estado = await A.evaluate(() => G.denuncias[0].est);
  await P.evaluate(() => render()); await P.waitForTimeout(500); await P.screenshot({ path: S + '/den-adm.png', fullPage: true });
  r.abaAdm = await P.$$eval('[data-aba="den"]', l => l.map(e => e.textContent));
  // Leo some e não fala mais
  await A.waitForTimeout(1200); await A.evaluate(() => { window.__falas = []; }); await L.evaluate(() => { PR.ultFala = 0; pracaFalar({ f: 4 }); }); await A.waitForTimeout(1000);
  r.depois = await A.evaluate(() => { const o = [...PRACA.outros.values()].find(x => x.info && x.info.nome === 'Leo'); return { visivel: o ? o.m.g.visible : null, balao: !!(o && o.m.balaoFala), falas: window.__falas.length }; });
  await A.evaluate(() => fecharPraca(false)); await A.waitForTimeout(500);
  // amigo bloqueado é ignorado
  r.amigo = await A.evaluate(() => { G.amigos = [{ nome: 'Bia', codigo: 'BBB222' }]; bloquear('amigo', 'BBB222', 'Bia'); const antes = conversa('BBB222').length;
    amigoRecebe({ send() {} }, { t: 'msg', de: 'BBB222', nome: 'Bia', itens: [{ f: 1 }] }); amigoRecebe({ send() {} }, { t: 'pedido', de: 'BBB222', nome: 'Bia' });
    return { amigos: amigos().length, msgs: conversa('BBB222').length - antes, pedidos: pedidos().length }; });
  // mundo publicado: botão 🚩 na lista e bloqueado some
  r.mundo = await A.evaluate(() => { receberMundoPub({ a: 'Zeca', id: 'mz1', em: Date.now(), v: 2, b: [[0, 0, 0, 1, 3]], f: [], modo: 'livre', tempo: 60 }); G.tela = 'mundos'; render();
    const bt = !!document.querySelector('[data-a="denAbrir"][data-tipo="mundo"]'); bloquear('mundo', 'Zeca|mz1', 'Mundo de Zeca'); render();
    return { botao: bt, depois: pubAtivos(true).some(e => e.a === 'Zeca') }; });
  // menu ☰ e tela
  await A.evaluate(() => { G.tela = 'lobby'; render(); }); await A.waitForTimeout(500);
  await A.click('.mm-menu-bt'); await A.waitForTimeout(300); r.menu = await A.$$eval('.mmn-it[data-a="denunciar"]', l => l.length);
  await A.click('.mmn-it[data-a="denunciar"]'); await A.waitForTimeout(500); await A.screenshot({ path: S + '/den-tela.png', fullPage: true });
  r.tela = await A.evaluate(() => ({ t: G.tela, bloq: document.querySelectorAll('[data-a="denDesbloquear"]').length, vistos: (G.denVistos || []).map(v => v.n) }));
  await A.click('[data-a="denDesbloquear"][data-i="0"]'); await A.waitForTimeout(300); r.desbloq = await A.evaluate(() => G.bloq.length);
  // limite de 10 por dia
  r.limite = await A.evaluate(() => { for (let i = 0; i < 12; i++) { abrirDenuncia({ tipo: 'jogador', nome: 'X' + i, ref: '', onde: 'Praça' }); DEN.motivo = 1; DEN.bloquear = false; mandarDenuncia(); } fecharDenuncia(); return denunciasHoje(); });
  // denúncia falsa do lado do ADM é descartada
  r.falsa = await P.evaluate(() => [denLimpa({ id: 'a', tipo: 'hack', m: 1 }), denLimpa({ id: 'b', tipo: 'jogador', m: 99 }), denLimpa({ id: 'c', tipo: 'jogador', m: 2, nome: 'Oi', fr: [1, 999, 'x'] }).fr]);
  console.log(JSON.stringify(r)); console.log('errs', JSON.stringify(errs)); await b.close();
})();
