// Mais varas: 10 novas (Relicário feita no Altar com relíquias) e 5 limitadas (as que saíram aparecem como "Saiu da loja"; as que vão chegar ficam escondidas).
// Uso: na raiz do repositório, rode `python3 -m http.server 8767` e depois `node ferramentas/teste/teste-mais-varas.js <pasta-para-fotos>`.
const { chromium } = require('playwright'); const fs = require('fs'); const T = '/home/user/mete-sarrafo/ferramentas/teste/';
(async () => { const S = process.argv[2]; const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 });
  await ctx.route('**/peerjs.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'mockpeer.js'), contentType: 'application/javascript' }));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: fs.readFileSync(T + 'vendor/three.min.js'), contentType: 'application/javascript' }));
  await ctx.route(u => u.pathname.endsWith('/avisos.json'), r => r.fulfill({ contentType: 'application/json', body: '{"avisos":[]}' }));
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => { const agora = Date.parse("2026-12-05T15:00:00Z"), D = Date; Date.now = () => agora; });
  await pg.goto('http://localhost:8767/teste/'); { const ab = await pg.$('#abertura'); if (ab) await ab.click(); }
  await pg.evaluate(() => { window.PRACA_HORA_TESTE = 12; window.PESCA_CLIMA_TESTE = "sol"; window.PESCA_CHEFE_TESTE = "nenhum"; window.EVENTO_TESTE = "nenhum"; window.ANUNCIADO_TESTE = "nenhum"; G.perfil = "Andre"; G.banco.Andre = 90000; G.pescaXp = { Andre: xpPara(15) }; G.historias = { vistas: historiasAgora().map(h => h.id) }; salvar(); ir("lobby"); });
  await pg.click('[data-a="pescaria"]'); await pg.waitForTimeout(2000); const r = {};
  r.loja = await pg.evaluate(() => { PRACA.pescaAba = "varas"; abrirPainelPraca("🎣 Varas", lojaPescaHTML); const btn = k => { const b = document.querySelector(`#pr-painel [data-a="pescaVara"][data-k="${k}"]`); return b ? (b.disabled ? "desligado:" : "") + b.textContent : null; };
    return { abobora: btn("abobora"), colheita: btn("colheita"), flocoNeve: btn("flocoNeve"), presente: btn("presente"), galactica: btn("galactica"), carbono: btn("carbono"), kraken: btn("kraken"), relicario: btn("relicario") }; });
  await pg.evaluate(() => { const b = document.querySelector('#pr-painel [data-k="abobora"]'); if (b) b.scrollIntoView(); }); await pg.waitForTimeout(300); await pg.screenshot({ path: S + '/mv-saiu.png' });
  r.compraSaiu = await pg.evaluate(() => { acoes.pescaVara({ dataset: { k: "colheita" } }); return invPesca("Andre").varas.includes("colheita"); });
  r.compraFloco = await pg.evaluate(() => { acoes.pescaVara({ dataset: { k: "flocoNeve" } }); return invPesca("Andre").vara; });
  r.compraFora = await pg.evaluate(() => { acoes.pescaVara({ dataset: { k: "galactica" } }); return invPesca("Andre").varas.includes("galactica"); });
  r.relicario = await pg.evaluate(() => { const inv = invPesca("Andre"); inv.reliquias = 3; acoes.forjarRelicario(); return { tem: inv.varas.includes("relicario"), sobrou: inv.reliquias }; });
  await pg.evaluate(() => fecharPainelPraca());
  for (const k of ["galactica", "kraken", "vulcanica", "flocoNeve", "solar"]) { await pg.evaluate(k => { const inv = invPesca("Andre"); if (!inv.varas.includes(k)) inv.varas.push(k); inv.vara = k; PRACA.yaw = Math.PI * .85; PRACA.alt = .1; }, k); await pg.waitForTimeout(700); await pg.screenshot({ path: `${S}/mv-${k}.png` }); }
  r.errs = errs; console.log(JSON.stringify(r, null, 1)); await b.close(); })();
