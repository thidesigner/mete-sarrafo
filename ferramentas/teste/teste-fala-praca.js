// Falar na Praça: botão 💬, frase pronta vira balão em cima do bonequinho no outro celular, emoji, voz de robô (speechSynthesis imitado) e limite de 1 por segundo.
// Uso: na raiz do repositório, rode `python3 -m http.server 8767` e depois `node ferramentas/teste/teste-fala-praca.js <pasta-para-fotos>`.
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2]; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  await ctx.addInitScript(() => { window.__falas = []; Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => [], cancel() {}, speak(u) { window.__falas.push({ t: u.text, p: u.pitch }); } } }); window.SpeechSynthesisUtterance = function (t) { this.text = t; }; });
  const errs = [], abrir = async (nome, banco, skin, ex) => { const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(nome + ': ' + e.message));
    await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
    await pg.evaluate(([n, bb, sk, ex]) => { G.perfil = n; G.banco[n] = bb; G.inv = G.inv || {}; G.inv[n] = G.inv[n] || { vidas: 0 }; if (sk) { G.inv[n].skins = [sk]; G.inv[n].skin = sk; } if (ex) G.evRank = { sem: semanaEvento().id, j: ex }; G.historias = { vistas: historiasAgora().map(h => h.id) }; salvar(); ir("lobby"); }, [nome, banco, skin, ex]); await pg.waitForTimeout(300); return pg; };
  const a = await abrir("Andre", 900, "sol"); await a.click('[data-a="praca"]'); await a.waitForTimeout(1500);
  const m = await abrir("Maria", 400, "lua"); await m.click('[data-a="praca"]'); await m.waitForTimeout(2000);
  await a.evaluate(() => { PRACA.eu.x = 0; PRACA.eu.z = 2; PRACA.yaw = 0; }); await m.evaluate(() => { PRACA.eu.x = 0; PRACA.eu.z = 6; PRACA.yaw = 0; PRACA.alt = .3; }); await a.waitForTimeout(1500);
  const r = {};
  r.botao = await a.evaluate(() => !!$("pr-fala"));
  await a.click('#pr-fala'); await a.waitForTimeout(300); r.frases = await a.$$eval('#pr-painel [data-a="pracaFrase"]', l => l.length); await a.screenshot({ path: S + '/fp-painel.png' });
  await a.click('#pr-painel [data-a="pracaFrase"][data-f="16"]'); await a.waitForTimeout(1200);
  r.meuBalao = await a.evaluate(() => !!PRACA.eu.m.balaoFala);
  r.mariaVe = await m.evaluate(() => { const o = [...PRACA.outros.values()].find(x => x.info && x.info.nome === "Andre"); return { balao: !!(o && o.m.balaoFala), falas: window.__falas }; });
  await m.screenshot({ path: S + '/fp-maria-ve.png' });
  // spam: duas frases seguidas, só a primeira passa
  await m.evaluate(() => { window.__falas = []; }); await a.evaluate(() => { PR.ultFala = 0; pracaFalar({ f: 0 }); pracaFalar({ f: 1 }); }); await a.waitForTimeout(800);
  r.limite = await m.evaluate(() => window.__falas.map(x => x.t));
  // Maria responde (ela não é dona) e Andre (dono) ouve com voz fininha
  await a.evaluate(() => { G.vozChat = "fina"; window.__falas = []; }); await m.evaluate(() => pracaFalar({ f: 20 })); await a.waitForTimeout(800);
  r.andreOuve = await a.evaluate(() => ({ falas: window.__falas, balao: [...PRACA.outros.values()].some(o => o.m.balaoFala) }));
  // frase que não existe não passa
  await a.evaluate(() => { window.__falas = []; }); await m.evaluate(() => { PR.ultFala = 0; enviar(PR.hostConn, { t: "fala", f: 999 }); }); await a.waitForTimeout(600); r.frase999 = await a.evaluate(() => window.__falas.length);
  r.errs = errs; console.log(JSON.stringify(r, null, 1)); await b.close(); })();
