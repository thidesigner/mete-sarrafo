// Evento de pesca do ADM: aba Eventos do ADM liga (gravarSite imitado), avisos.json com "pescas" chega no jogo, peixes só do evento, pesca mais fácil e aviso na Pescaria.
// Uso: na raiz do repositório, rode `python3 -m http.server 8767` e depois `node ferramentas/teste/teste-pesca-adm.js <pasta-para-fotos>`.
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2]; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  const agora = Date.now(), av = { avisos: [], pescas: [{ id: "fteste", tema: "doce", de: new Date(agora - 60000).toISOString(), ate: new Date(agora + 3600000).toISOString() }] };
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(av) }));
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
  await pg.evaluate(() => { window.PRACA_HORA_TESTE = 12; window.PESCA_CLIMA_TESTE = "sol"; window.PESCA_CHEFE_TESTE = "nenhum"; window.EVENTO_TESTE = "nenhum"; window.MONSTRO_TESTE = null; G.perfil = "Andre"; G.historias = { vistas: historiasAgora().map(h => h.id) }; salvar(); ir("lobby"); });
  await pg.waitForTimeout(1500); const r = {};
  r.chegou = await pg.evaluate(() => ({ ativo: pescaAdmAtiva() && pescaAdmAtiva().tema, badge: avisosPescaLobby() }));
  r.sorteio = await pg.evaluate(() => { const conta = k => { let n = 0; for (let i = 0; i < 6000; i++) if (sortearPeixe("mar", .3).k === k) n++; return n; };
    const o = { bala: conta("peixebala"), chiclete: conta("tubaraochiclete"), robo: conta("peixerobo"), sorte: climaPesca().sorte, vel: climaPesca().vel };
    const guarda = EVT.pescas; EVT.pescas = []; o.semEvento = conta("peixebala"); o.sorteSem = climaPesca().sorte; EVT.pescas = guarda; return o; });
  await pg.evaluate(() => { window.PESCA_INICIO_TESTE = "pier"; }); await pg.click('[data-a="pescaria"]'); await pg.waitForTimeout(1800);
  r.aviso = await pg.evaluate(() => $("pr-eventos").textContent.slice(0, 90)); await pg.screenshot({ path: S + '/padm-pescaria.png' });
  // briga mais fácil (peixe normal 20% mais fraco)
  r.briga = await pg.evaluate(() => { comecarPesca(); const P = PRACA.pesca; P.vara = varaDe("Andre"); P.alvo = new THREE.Vector3(PRACA.eu.x, .06, PRACA.eu.z - 3); P.fase = "espera"; morderPeixe(P); const orig = PEIXES.find(p => p.k === P.px.k); const v = { k: P.px.k, f: +P.px.f.toFixed(2), fOrig: orig.f }; pararPesca(); return v; });
  await pg.evaluate(() => fecharPraca());
  // painel do ADM: aba Eventos com o evento de pesca
  await pg.evaluate(() => { window.__gravado = null; chaveGitHub = () => "chave-de-mentira"; gravarSite = async (muda) => { const d = muda({ avisos: [], eventos: [], promos: [], presentes: [], brindes: [], voltas: [], vidas: [], historias: [], pescas: [] }); window.__gravado = d; EVT.pescas = d.pescas; }; ajustesAbertos = true; ADM.aba = "eventos"; ir("adm"); });
  await pg.waitForTimeout(400); r.temSecao = await pg.evaluate(() => !!$("adm-pe-tema"));
  await pg.selectOption('#adm-pe-tema', 'robos'); await pg.click('[data-a="admCriarPesca"]'); await pg.waitForTimeout(500);
  r.gravou = await pg.evaluate(() => window.__gravado && window.__gravado.pescas.map(x => x.tema)); r.agora = await pg.evaluate(() => pescaAdmAtiva().tema);
  await pg.evaluate(() => { const el = $("adm-pe-tema"); if (el) el.scrollIntoView(); }); await pg.screenshot({ path: S + '/padm-adm.png' });
  await pg.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#123;display:flex;flex-wrap:wrap;gap:6px;padding:6px'; d.innerHTML = PEIXES.filter(p => String(p.evento).startsWith("adm:")).map(p => `<div style="color:#fff;font:11px sans-serif;text-align:center"><img src="${urlPeixe(p.k)}" style="width:170px;height:85px;display:block">${p.nome}</div>`).join(""); document.body.appendChild(d); }); await pg.waitForTimeout(300);
  await pg.screenshot({ path: S + '/padm-peixes.png' });
  r.errs = errs; console.log(JSON.stringify(r, null, 1)); await b.close(); })();
