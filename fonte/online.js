/* ================= Online: cada um no seu celular =================
   O celular de quem cria a sala ("anfitrião") roda a partida e manda o estado para os outros.
   Os outros mandam só o que fazem: chute, palavra secreta, tiro, movimento, voto, compra e sugestão. */
const ON = { on: false, host: false, peer: null, code: "", sala: [], robos: 2, fp: true, timer: null, hostConn: null, myIdx: 0,
  meuNome: "", salaNomes: [], pedido: null, esperaTxt: "", actKey: "", fimVisto: false, movT: 0, movUlt: "", conectando: false };
const PREFIXO = "metesarrafo-v1-";
const SALA_DO_ANDRE = "ANDREK7Q";
ON.time = G.timeTam || 0;   // times no online (0 = cada um por si)   // código fixo: é o que está no QR impresso (materiais/)
const onHost = () => ON.on && ON.host;
const onCli = () => ON.on && !ON.host;
function gerarCodigo() { const L = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; let c = ""; for (let i = 0; i < 4; i++) c += L[Math.floor(Math.random() * L.length)]; return c; }
function linkSala(code) { return location.origin + location.pathname + "?sala=" + code; }
function enviar(conn, msg) { try { if (conn && conn.open) conn.send(msg); } catch {} }
function agir(msg) { if (onHost()) entrada(A.P[ON.myIdx], msg); else if (ON.hostConn) enviar(ON.hostConn, msg); }
TELAS_COM_MUSICA.push("salaHost", "esperando", "entrar", "criandoSala");

/* ---------- Anfitrião: criar sala ---------- */
function usarSalaFixa() { return G.salaFixa ?? (perfil().toLowerCase() === "andre"); }
/* auto: nome de quem chegou pelo QR e achou a sala fechada; essa pessoa abre a sala */
function criarSala(fixa = usarSalaFixa(), auto = null, codigoFixo = SALA_DO_ANDRE) {
  if (typeof Peer === "undefined") { toast("A conexão online não carregou. Confira a internet."); return; }
  if (ON.peer) { try { ON.peer.destroy(); } catch {} }
  ON.host = true; ON.on = false; ON.code = fixa ? codigoFixo : gerarCodigo(); ON.sala = [];
  const peer = new Peer(PREFIXO + ON.code, { debug: 0 });
  ON.peer = peer;
  ir("criandoSala");
  peer.on("open", () => {
    if (G.tela === "criandoSala") ir("salaHost");
    if (auto) toast("A sala estava fechada, então você abriu! Chame a turma e toque em Começar.");
  });
  peer.on("error", e => {
    if (e.type === "unavailable-id" && auto) { entrarSala(ON.code, auto, true); return; }   // alguém abriu ao mesmo tempo
    if (e.type === "unavailable-id") {
      if (fixa) { toast(codigoFixo === SALA_EVENTO ? "A Partida do Evento já está aberta. Entrando nela…" : "A Sala do Andre já está aberta. Entrando nela…"); ON.codeEntrar = codigoFixo; entrarSala(codigoFixo, perfil(), true); return; }
      criarSala(false); return;
    }
    if (e.type === "peer-unavailable") return;
    toast("Problema na conexão: " + e.type);
    if (G.tela === "criandoSala") ir("lobby");
  });
  peer.on("connection", conn => {
    conn.on("data", d => hostRecebe(conn, d));
    conn.on("close", () => hostSaiu(conn));
    conn.on("error", () => hostSaiu(conn));
  });
}
function enviarSala() {
  const nomes = [perfil(), ...ON.sala.map(s => s.nome)];
  const codigos = { [perfil()]: meuCodigoAmigo() }; ON.sala.forEach(s => { if (s.codigo) codigos[s.nome] = s.codigo; });
  const rank = rankAtual(), mo = moedasPraca(), bg = ON.code === SALA_EVENTO ? bossGParaEnviar() : undefined;
  ON.sala.forEach(s => enviar(s.conn, { t: "sala", nomes, robos: ON.robos, code: ON.code, codigos, rank, mo, bg }));
}
TELAS.criandoSala = () => `
  <section data-fundo="${fundoAtual()}" class="bgf lobby"><h1 class="lb-title" style="font-size:40px">Criando sala…</h1><p class="lb-sub">Conectando ao servidor.</p>
  <button class="lb-pill" data-a="encerrarSala" style="align-self:center">Cancelar</button></section>`;
TELAS.salaHost = () => {
  const total = 1 + ON.sala.length + ON.robos;
  const ok = total >= 3 && total <= 20;
  depoisFn = () => {
    const box = $("qr-sala"); if (!box) return; box.innerHTML = "";
    try { new QRCode(box, { text: linkSala(ON.code), width: 400, height: 400, colorDark: "#0f3057", colorLight: "#ffffff", correctLevel: QRCode.CorrectLevel.M }); } catch { box.textContent = ON.code; }
  };
  return `
  <section data-fundo="${fundoAtual()}" class="bgf lobby" aria-label="Sala online">
    <div class="lb-top"><button class="lb-pill" data-a="encerrarSala">← Fechar sala</button><span class="lb-pill">Sala <b style="font-family:var(--display);font-size:20px;margin-left:6px">${esc(ON.code)}</b></span></div>
    <h1 class="lb-title" style="font-size:38px">${ON.code === SALA_EVENTO ? "Partida do Evento" : "Chame os amigos"}</h1>
    <p class="lb-sub">Eles escaneiam o QR code ou abrem o link no celular deles. Ninguém precisa de conta.</p>
    ${ON.sala.length || ON.code === SALA_EVENTO ? "" : `<button class="lb-cont" data-a="trocarSala">${ON.code === SALA_DO_ANDRE ? "Usar um código sorteado" : "Usar a Sala do Andre (QR impresso)"}</button>`}
    <div class="qr" id="qr-sala" role="img" aria-label="QR code da sala"></div>
    <div class="url" style="color:#fff">${esc(linkSala(ON.code))}</div>
    <div class="card" style="background:rgba(11,27,51,.6)">
      <h3>Na sala (${1 + ON.sala.length} ${1 + ON.sala.length === 1 ? "pessoa" : "pessoas"})</h3>
      <div class="chips"><span class="chip">${esc(perfil())} (você)</span>${ON.sala.map(s => `<span class="chip">${esc(s.nome)}</span>`).join("")}</div>
      ${ON.sala.length ? "" : `<p class="dim">Esperando os amigos entrarem…</p>`}
      <h3>Robôs</h3>
      <div class="stepper"><button class="btn ghost" type="button" data-a="robosMenos" aria-label="Menos um robô">−</button><b>${ON.robos}</b><button class="btn ghost" type="button" data-a="robosMais" aria-label="Mais um robô">+</button></div>
      <h3>Times</h3>
      <div class="seg2 time-pick" role="group" aria-label="Jogar em times">${[[0, "Cada um por si"], [2, "2 por time"], [3, "3 por time"], [4, "4 por time"]].map(([v, t]) => `<button type="button" data-a="timeOnline" data-v="${v}" aria-pressed="${(ON.time || 0) === v}">${t}</button>`).join("")}</div>
      ${ON.time ? `<p class="dim" style="font-size:14px">Os times são sorteados quando você tocar em Começar. Se faltar gente, robôs completam.</p>` : ""}
      <h3>Sua visão</h3>
      <span class="seg2" role="group" aria-label="Visão do jogo" style="align-self:flex-start">
        <button type="button" data-a="visaoFp" aria-pressed="${ON.fp !== false}">3D</button><button type="button" data-a="visaoCima" aria-pressed="${ON.fp === false}">De cima</button>
      </span>
      <p class="dim" style="font-size:14px">Total: ${total} jogadores (de 3 a 20). Cada amigo escolhe a visão no celular dele.</p>
    </div>
    <button class="lb-jogar" data-a="comecarOnline" ${ok ? "" : "disabled"} style="flex:none;min-height:70px">${ok ? "Começar" : "Precisa de 3"}</button>
  </section>`;
};
Object.assign(acoes, {
  encerrarSala() { encerrarOnline(); },
  trocarSala() { const fixa = ON.code !== SALA_DO_ANDRE; G.salaFixa = fixa; salvar(); criarSala(fixa); },
  timeOnline(el) { ON.time = +el.dataset.v; G.timeTam = ON.time; salvar(); render(); },
  robosMenos() { ON.robos = Math.max(0, ON.robos - 1); enviarSala(); render(); },
  robosMais() { if (1 + ON.sala.length + ON.robos < 20) ON.robos++; enviarSala(); render(); },
  visaoFp() { guardarDigitado(); ON.fp = true; G.visaoOnline = true; salvar(); render(); },
  visaoCima() { guardarDigitado(); ON.fp = false; G.visaoOnline = false; salvar(); render(); },
  comecarOnline() { comecarOnline(); },
});
function guardarDigitado() { const n = $("en-nome"), c = $("en-code"); if (n) ON.nomeDigitado = n.value; if (c) ON.codeDigitado = c.value; }
function hostRecebe(conn, d) {
  if (!d || typeof d !== "object") return;
  if (d.t === "hello") {
    if (ON.on) { enviar(conn, { t: "fora", msg: "A partida já começou. Espere a próxima rodada e entre de novo." }); return; }
    if (1 + ON.sala.length + ON.robos >= 20) { enviar(conn, { t: "fora", msg: "A sala está cheia." }); return; }
    if (ON.sala.some(s => s.conn === conn)) return;
    const base = String(d.nome || "Amigo").replace(/\s+/g, " ").trim().slice(0, 20) || "Amigo";
    const usados = [perfil(), ...ON.sala.map(s => s.nome)];
    let nome = base, k = 2; while (usados.some(u => u.toLowerCase() === nome.toLowerCase())) nome = base + " " + (k++);
    ON.sala.push({ conn, nome, moedas: Math.max(0, +d.moedas || 0), vidasInv: Math.max(0, Math.floor(+d.vidas || 0)), skin: skinInfo(d.skin).k, ficha: limparFicha(d.ficha), codigo: limparCodigoAmigo(d.amigo), arremesso: arremessoInfo(String(d.arremesso || "")).k, selo: [1, 2, 3].includes(d.selo) ? d.selo : 0, pet: petInfo(String(d.pet || "")) ? String(d.pet) : null });
    mesclarRank(d.rank, d.mo); if (ON.code === SALA_EVENTO) mesclarBossG(d.bg);   // a classificação vai em toda sala
    enviar(conn, { t: "bemvindo", nome, code: ON.code });
    enviarSala(); toast(`${nome} entrou na sala`); bip(880, .08);
    if (G.tela === "salaHost") render();
    return;
  }
  if (!ON.on) return;
  const p = A.P.find(q => q.conn === conn);
  if (p) entrada(p, d);
}
function hostSaiu(conn) {
  if (!ON.host) return;
  if (!ON.on) {
    const s = ON.sala.find(x => x.conn === conn); if (!s) return;
    ON.sala = ON.sala.filter(x => x.conn !== conn); enviarSala(); toast(`${s.nome} saiu da sala`);
    if (G.tela === "salaHost") render();
    return;
  }
  const p = A.P.find(q => q.conn === conn); if (!p || !p.remoto) return;
  p.remoto = false; p.humano = false; p.conn = null; p.ctrl = false;
  if (p.vivo && p.modo !== "casa" && p.modo !== "mira") { p.alvo = { ...p.home }; p.modo = "voltando"; }
  toast(`${p.nome} saiu. Um robô joga no lugar.`);
  const ph = A.ph || {};
  if (ON.pedido && ON.pedido.idx === p.i) {
    const tipo = ON.pedido.tipo; ON.pedido = null; ON.esperaTxt = ""; fecharOv();
    if (tipo === "segredo") novaPalavraA(p); else eliminarA(p);
  }
  if (ph.k === "pergunta" && ph.ordem[ph.idx] === p) ph.pensa = 1;
}

/* ---------- Anfitrião: começar ---------- */
function comecarOnline() {
  const lista = [{ nome: perfil(), local: true }].concat(ON.sala.filter(s => s.conn.open).map(s => ({ nome: s.nome, conn: s.conn, moedas: s.moedas, vidasInv: s.vidasInv, skin: s.skin, ficha: s.ficha, arremesso: s.arremesso, selo: s.selo || 0, pet: s.pet || null })));
  for (let k = 1; k <= ON.robos; k++) lista.push({ nome: "Robô " + k, robo: true });
  if (lista.length < 3) { toast("Precisa de pelo menos 3 jogadores"); return; }
  // times: sorteia e completa com robôs; cada time fica junto na roda
  const sorteada = sortearTimes(lista.map(o => ({ ...o, humano: !o.robo })), ON.time || 0, true).map(o => ({ ...o, robo: !o.humano }));
  lista.length = 0; lista.push(...sorteada); A.times = !!ON.time;
  const n = lista.length;
  A.cfg = { ...G.cfg };
  A.P = lista.map((o, i) => {
    const a = -Math.PI / 2 + i * 2 * Math.PI / n;
    const home = { x: AC + AH * Math.cos(a), y: AC + AH * Math.sin(a) };
    return { i, nome: o.nome, humano: !o.robo, remoto: !!o.conn, conn: o.conn || null, vidasInv: o.vidasInv || 0, mov: { x: 0, y: 0 },
      cor: A_CORES[i % A_CORES.length], pele: A_PELE[i % A_PELE.length],
      vidas: A.cfg.vidas, vivo: true, moedas: 0, guardado: o.robo ? 0 : o.local ? (G.banco[o.nome] || 0) : (o.moedas || 0), ganho: 0, compradas: 0,
      home, x: home.x, y: home.y, alvo: null, modo: "casa", vel: A_VEL * aRnd(.88, 1.12), habil: aRnd(-.08, .08),
      flash: 0, passo: 0, ctrl: false, tocou: false, saiuEm: null, arremesso: o.robo ? "bola" : o.local ? arremessoDe(o.nome) : (o.arremesso || "bola"), pet: o.robo ? null : o.local ? petDe(o.nome) : (o.pet || null), time: o.time };
  });
  vestirRobos(A.P);
  A.P.forEach(p => { const pt = p.humano && petInfo(p.pet); if (pt && pt.vel) p.vel *= pt.vel; });   // poder do pet (Coelho)
  A.P.forEach((p, i) => { if (!p.humano) return; p.selo = lista[i].local ? nivelSelo(p.nome) : (lista[i].selo || 0); vestir(p, lista[i].local ? skinDe(p.nome) : lista[i].skin); const f = lista[i].local ? personagemDe(p.nome) : lista[i].ficha; if (f) p.ficha = f; });
  A.cel = ON.myIdx = Math.max(0, lista.findIndex(o => o.local)); A.balls = []; A.fx = []; A.t = 0; A.fim = null; A.ptr = null; A.inicio = Date.now();
  A.st = { palavras: 0, acertos: 0, erros: 0, timeouts: 0, votos: 0, votosOk: 0, arremessos: 0, acertosBola: 0, rodadas: 0, compras: 0, moedas: {}, eventos: [] };
  ON.on = true; ON.pedido = null; ON.esperaTxt = ""; ON.fimVisto = false;
  $("app").hidden = true; $("arena").hidden = false; $("a-setup").hidden = true; $("a-game").hidden = false;
  window.scrollTo(0, 0);
  const estatico = A.P.map(p => ({ nome: p.nome, cor: p.cor, pele: p.pele, skin: p.skin || "classico", ficha: p.ficha || null, arremesso: p.arremesso || "bola", selo: p.selo || 0, pet: p.pet || null, time: p.time, humano: p.humano, hx: Math.round(p.home.x), hy: Math.round(p.home.y) }));
  A.P.forEach(p => { if (p.conn) enviar(p.conn, { t: "start", P: estatico, eu: p.i, cfg: A.cfg, times: A.times }); });
  A.fp = false;
  iniciarLoop();
  ligarVisao(ON.fp !== false);
  if (A.times) {
    abrirOv(`<h2>Times sorteados!</h2>${htmlTimes(A.P)}<p class="dim">A bola só acerta os outros times. Quem é do time de quem pergunta não chuta.</p><button class="btn" id="ov-ok" type="button">Começar</button>`,
      ov => ov.querySelector("#ov-ok").addEventListener("click", () => { fecharOv(); novaPalavraA(aPick(A.P)); }));
  } else novaPalavraA(aPick(A.P));
  clearInterval(ON.timer); ON.timer = setInterval(enviarEstado, 70);
}
function estadoAtual() {
  const ph = A.ph || {}, idx = p => (p ? p.i : -1);
  const masc = ph.palavra && ph.rev ? [...ph.palavra].map((c, i) => (c === " " ? " " : ph.rev.has(i) ? c : "_")).join("") : "";
  return {
    t: "st", tt: +A.t.toFixed(2), msg: $("a-sub").textContent, espera: ON.esperaTxt || "",
    fim: A.fim ? { v: A.fim.vencedor.i } : null,
    P: A.P.map(p => [Math.round(p.x), Math.round(p.y), p.vidas, p.vivo ? 1 : 0, Math.round(p.moedas * 10) / 10, +p.flash.toFixed(2), p.modo, p.ctrl ? 1 : 0, p.tocou ? 1 : 0, p.humano ? 1 : 0, Math.round(p.ganho * 10) / 10]),
    B: A.balls.map(b => [Math.round(b.from.x), Math.round(b.from.y), Math.round(b.to.x), Math.round(b.to.y), +b.t.toFixed(3), +b.T.toFixed(3), b.k || "bola"]),
    Gs: (A.ges || []).filter(e => e.ate > performance.now()).map(e => [e.i, e.k, Math.round(performance.now() - e.ini)]),
    E: (A.emo || []).filter(e => e.ate > performance.now()).map(e => [e.i, e.k, Math.round(e.ate - performance.now())]),
    fx: A.fx.filter(f => !f.env).map(f => { f.env = true; return [Math.round(f.x), Math.round(f.y), f.txt, f.cor]; }),
    ph: { k: ph.k || "", perg: idx(ph.perg), atir: idx(ph.atir), ordem: (ph.ordem || []).map(p => p.i), idx: ph.idx || 0, voltas: ph.voltas || 0,
      tema: ph.tema || "", masc, palavra: ph.k === "bola" ? ph.palavra : "", prazo: ph.k === "pergunta" && ph.prazo ? Math.max(0, +(ph.prazo - A.t).toFixed(2)) : 0,
      espera: !!ph.espera, cd: +(ph.cd || 0).toFixed(2), pronto: !!ph.pronto, votou: !!ph.votou,
      voto: ph.voto ? { ate: Math.max(0, Math.ceil((ph.voto.ate - Date.now()) / 1000)), sim: ph.voto.sim.size + ph.voto.robos, total: ph.ordem.length, votaram: [...ph.voto.sim, ...ph.voto.nao] } : null },
  };
}
function enviarEstado() {
  if (!onHost()) return;
  const s = estadoAtual();
  A.P.forEach(p => { if (p.conn && p.remoto) enviar(p.conn, s); });
}

/* ---------- O que cada jogador faz (anfitrião confere tudo) ---------- */
function entrada(p, d) {
  if (!p || !d) return;
  const ph = A.ph || {};
  switch (d.t) {
    case "chute":
      if (ph.k === "pergunta" && !ph.voto && !A.ov && ph.ordem[ph.idx] === p) {
        const c = norm(String(d.texto || "").slice(0, 30));
        if (c) chuteA(p, c === norm(ph.palavra), c, false);
      }
      break;
    case "segredo":
      if (ON.pedido && ON.pedido.idx === p.i && ON.pedido.tipo === "segredo") {
        const pal = norm(String(d.palavra || "").slice(0, 24)), letra = norm(String(d.letra || "")).slice(0, 1);
        const tema = String(d.tema || "").replace(/\s+/g, " ").trim().slice(0, 30) || "Tema";
        if (pal && letra && pal.includes(letra)) { ON.pedido = null; ON.esperaTxt = ""; fecharOv(); comecarPerguntaA(p, tema, pal, letra); }
      }
      break;
    case "tiro":
      if (ph.k === "bola" && ph.pronto && ph.atir === p && p.modo === "mira" && ph.cd <= 0 && aCorrendo().length) {
        arremessarA({ x: Math.max(0, Math.min(AW, +d.x || 0)), y: Math.max(0, Math.min(AW, +d.y || 0)) });
      }
      break;
    case "mov":
      if (p.ctrl && p.remoto) { const x = +d.x || 0, y = +d.y || 0, m = Math.hypot(x, y); p.mov = m > 1 ? { x: x / m, y: y / m } : { x, y }; }
      break;
    case "gesto":
      if (p.vivo) fazerGesto(p, String(d.k || ""));
      break;
    case "emoji":
      if (p.vivo) mostrarEmoji(p, String(d.k || ""));
      break;
    case "dificil":
      if (ph.k === "pergunta" && !ph.votou && !ph.voto && !A.ov && ph.ordem.includes(p)) abrirVoto(false);
      break;
    case "voto":
      if (ph.voto && ph.ordem.includes(p) && p.humano) { ph.voto.sim.delete(p.i); ph.voto.nao.delete(p.i); (d.sim ? ph.voto.sim : ph.voto.nao).add(p.i); }
      break;
    case "compra":
      if (ON.pedido && ON.pedido.idx === p.i && ON.pedido.tipo === "compra") {
        ON.pedido = null; ON.esperaTxt = ""; fecharOv();
        if (d.escolha === "usar" && p.compradas < A.cfg.maxCompra && (!p.remoto || p.vidasInv > 0)) {
          if (p.remoto) p.vidasInv--;
          p.compradas++; p.vidas = 1; A.st.compras++;
          aEvento("usouVida", { quem: p.nome }); aFx(p.x, p.y - 60, "+1 vida", "#ffd23f"); aMsg(`${p.nome} usou uma vida extra.`);
        } else if (d.escolha === "comprar" && saldoCompra(p) >= A.cfg.preco && p.compradas < A.cfg.maxCompra) comprarA(p);
        else eliminarA(p);
      }
      break;
    case "lojaEv":
      comprarEvento(p, String(d.k || ""));
      break;
    case "sug": {
      const nota = [1, 2, 3, 4, 5].includes(d.nota) ? d.nota : null;
      const doc = { nome: p.nome, nota, legal: String(d.legal || "").slice(0, 500), mudaria: String(d.mudaria || "").slice(0, 800), em: Date.now(), partidaId: null, online: true };
      if (doc.nota || doc.legal.trim() || doc.mudaria.trim()) { guardarLocal(doc); if (p.i !== ON.myIdx) toast(`Sugestão de ${p.nome} recebida`); }
      break;
    }
  }
}
function pedir(p, dados) {
  ON.pedido = { idx: p.i, tipo: dados.tipo };
  if (p.i === ON.myIdx) { mostrarPedido(dados); return; }
  ON.esperaTxt = dados.tipo === "segredo" ? `${p.nome} está escolhendo a palavra secreta…` : `${p.nome} está decidindo se volta pro jogo…`;
  abrirOv(`<h2>Esperando…</h2><p class="dim">${esc(ON.esperaTxt)}</p>`);
  enviar(p.conn, { t: "pede", ...dados });
}

/* ---------- Telas de pedido (palavra secreta e última vida), iguais no anfitrião e nos amigos ---------- */
function mostrarPedido(d) {
  if (d.tipo === "segredo") {
    let tema = "", letra = "";
    const temas = Object.keys(AP).concat(["Times", "Filmes e desenhos", "Cores"]);
    const desenhar = () => {
      const palavra = norm(($("ov-pal") || {}).value || "");
      const letras = [...new Set(palavra.replace(/ /g, ""))];
      abrirOv(`
        <h2>Sua palavra secreta</h2>
        <p class="dim">Só você está vendo esta tela.</p>
        <div class="chips">${temas.map(t => `<button type="button" class="chip pick" data-tema="${esc(t)}" aria-pressed="${t === tema}">${esc(t)}</button>`).join("")}</div>
        <input id="ov-pal" maxlength="24" autocapitalize="characters" spellcheck="false" placeholder="Escreva a palavra" value="${esc(palavra)}" aria-label="Palavra secreta">
        ${letras.length ? `<p class="dim">Qual letra todo mundo vai ver?</p><div class="chips">${letras.map(l => `<button type="button" class="chip pick" data-letra="${l}" aria-pressed="${l === letra}">${l}</button>`).join("")}</div>` : `<p class="dim">Depois de escrever, escolha a letra que vai aparecer.</p>`}
        <button class="btn" id="ov-go" type="button" ${palavra && tema && letras.includes(letra) ? "" : "disabled"}>Pronto</button>`, ov => {
        const inp = ov.querySelector("#ov-pal");
        inp.addEventListener("input", () => { const pos = inp.selectionStart; inp.value = inp.value.toUpperCase(); try { inp.setSelectionRange(pos, pos); } catch {} });
        inp.addEventListener("change", desenhar);
        ov.querySelectorAll("[data-tema]").forEach(b => b.addEventListener("click", () => { tema = b.dataset.tema; desenhar(); }));
        ov.querySelectorAll("[data-letra]").forEach(b => b.addEventListener("click", () => { letra = b.dataset.letra; desenhar(); }));
        ov.querySelector("#ov-go").addEventListener("click", () => {
          const pal = norm(inp.value);
          if (!pal || !tema || !letra || !pal.includes(letra)) return;
          fecharOv(); agir({ t: "segredo", tema, palavra: pal, letra });
        });
      });
      setTimeout(() => { const i = $("ov-pal"); if (i && !i.value) i.focus(); }, 30);
    };
    desenhar();
    return;
  }
  if (d.tipo === "compra") {
    const nome = ON.meuNome || perfil(), inv = invVidas(nome);
    abrirOv(`<h2>Você perdeu a última vida</h2><p>Você tem <b class="coin">${fmtM(d.moedas)}</b> moedas guardadas${inv ? ` e <b class="hearts">${inv} ${inv === 1 ? "vida extra guardada" : "vidas extras guardadas"}</b>` : ""}.</p>
      ${inv && d.podeMais ? `<button class="btn ok" id="ov-usar" type="button">Usar vida extra guardada</button>` : ""}
      ${d.moedas >= d.preco && d.podeMais ? `<button class="btn ${inv ? "ghost" : "ok"}" id="ov-sim" type="button">Comprar vida extra agora (${d.preco})</button>` : ""}
      <button class="btn no" id="ov-nao" type="button">Sair do jogo</button>`, ov => {
      const usar = ov.querySelector("#ov-usar"), comprar = ov.querySelector("#ov-sim");
      if (usar) usar.addEventListener("click", () => { fecharOv(); mudarInv(nome, -1); if (onHost()) salvarPlacar(); else salvar(); agir({ t: "compra", escolha: "usar" }); });
      if (comprar) comprar.addEventListener("click", () => {
        fecharOv();
        if (!onHost()) { G.banco[nome] = Math.round(((G.banco[nome] || 0) - d.preco) * 10) / 10; salvar(); }   // o anfitrião desconta o dele em pagarVida
        agir({ t: "compra", escolha: "comprar" });
      });
      ov.querySelector("#ov-nao").addEventListener("click", () => { fecharOv(); agir({ t: "compra", escolha: "sair" }); });
    });
  }
}

/* ---------- Ganchos no motor da partida (só valem no modo online) ---------- */
const _prepararVez = prepararVez;
prepararVez = function () {
  if (!onHost()) return _prepararVez();
  const ph = A.ph, p = ph.ordem[ph.idx];
  ph.espera = false;
  if (!p.humano) ph.pensa = aRnd(1.5, 4); else ph.prazo = A.t + A.cfg.tempo;
  renderAct();
};
const _mostrarSegredo = mostrarSegredo;
mostrarSegredo = function () { if (!onHost()) return _mostrarSegredo(); pedir(A.ph.perg, { tipo: "segredo" }); };
const _iniciarBolaA = iniciarBolaA;
iniciarBolaA = function (atir) {
  if (!onHost()) return _iniciarBolaA(atir);
  A.ph = { k: "bola", atir, cd: .6, atingidos: new Set(), palavra: A.ph.palavra, pronto: true, t0: A.t };
  atir.alvo = { x: AC, y: AC }; atir.modo = "centro";
  for (const p of aVivos()) {
    if (p === atir) continue;
    p.tocou = false; p.mov = { x: 0, y: 0 };
    p.ctrl = p.humano;
    if (p.ctrl) { p.modo = "fugindo"; p.alvo = null; continue; }
    const a = Math.atan2(p.home.y - AC, p.home.x - AC) + Math.PI + aRnd(-.5, .5);
    p.alvo = { x: AC + AH * Math.cos(a), y: AC + AH * Math.sin(a) }; p.modo = "fugindo";
  }
  renderAct();
};
const _moverControlado = moverControlado;
moverControlado = function (p, dt) {
  if (!(onHost() && p.remoto)) return _moverControlado(p, dt);
  const m = p.mov || { x: 0, y: 0 }, v = A_VEL * 1.05;
  p.vx = m.x * v; p.vy = m.y * v;
  p.x = Math.min(AW - 30, Math.max(30, p.x + m.x * v * dt)); p.y = Math.min(AW - 30, Math.max(30, p.y + m.y * v * dt));
  if (m.x || m.y) p.passo += Math.hypot(m.x, m.y) * v * dt;
  const oposto = { x: 2 * AC - p.home.x, y: 2 * AC - p.home.y };
  if (!p.tocou && aDist(p, oposto) < 150) { p.tocou = true; p.modo = "voltando"; }
  if (p.tocou && aDist(p, p.home) < 34) { p.x = p.home.x; p.y = p.home.y; p.modo = "casa"; p.ctrl = false; p.mov = { x: 0, y: 0 }; }
};
const _mostrarCompra = mostrarCompra;
mostrarCompra = function (p) {
  if (!onHost()) return _mostrarCompra(p);
  pedir(p, { tipo: "compra", moedas: Math.round(saldoCompra(p) * 10) / 10, preco: A.cfg.preco, podeMais: p.compradas < A.cfg.maxCompra });
};
const _invVidas = invVidas;
invVidas = function (n) {
  if (onHost()) { const p = A.P.find(q => q.nome === n && q.remoto); if (p) return p.vidasInv || 0; }
  return _invVidas(n);
};
const _abrirVoto = abrirVoto;
abrirVoto = function (soRobos) {
  if (!onHost()) return _abrirVoto(soRobos);
  const ph = A.ph; ph.votou = true; A.st.votos++;
  const frac = ph.rev.size / ph.palavra.length;
  const robos = ph.ordem.filter(q => !q.humano && Math.random() < .8 - frac * .6).length;
  const humanos = ph.ordem.filter(q => q.humano);
  ph.voto = { sim: new Set(), nao: new Set(), robos, ate: Date.now() + (humanos.length ? 10000 : 0) };
  aMsg('Votação "tá difícil"! Cada um vota no seu celular.');
  renderAct();
};
function checarVoto() {
  const ph = A.ph; if (!ph || !ph.voto) return;
  const v = ph.voto, humanos = ph.ordem.filter(q => q.humano);
  const todos = humanos.every(q => v.sim.has(q.i) || v.nao.has(q.i));
  if (!todos && Date.now() < v.ate) return;
  ph.voto = null;
  const votos = v.sim.size + v.robos, total = ph.ordem.length, perg = ph.perg;
  if (votos > total / 2) {
    A.st.votosOk++;
    const perda = perg.moedas * A.cfg.perdaVoto / 100; perg.moedas -= perda; perg.ganho -= perda;
    aEvento("votoPassou", { votos, total, perg: perg.nome });
    const novo = aPick(aVivos().filter(q => q !== perg));
    aMsg(`Votação passou (${votos} de ${total}). ${perg.nome} perde ${fmtM(perda)} moedas e ${novo.nome} pergunta agora.`);
    novaPalavraA(novo);
  } else {
    aEvento("votoNaoPassou", { votos, total });
    const l = revelarMaisA(ph);
    aMsg(`Votação não passou (${votos} de ${total}).${l ? ` Dica: tem a letra ${l}.` : ""}`);
    prepararVez();
  }
  renderAct();
}
const _passoA = passoA;
passoA = function (dt) {
  if (onCli()) return passoCliente(dt);
  if (onHost() && A.ph && A.ph.voto) { checarVoto(); for (const f of A.fx) f.t += dt; A.fx = A.fx.filter(f => f.t < 1.4); return; }
  return _passoA(dt);
};
const _arremessarA = arremessarA;
arremessarA = function (to) {
  if (onCli()) { agir({ t: "tiro", x: Math.round(to.x), y: Math.round(to.y) }); bip(500, .06); return; }
  return _arremessarA(to);
};
const _renderAct = renderAct;
renderAct = function () { if (ON.on) return renderActOnline(); return _renderAct(); };
const _mostrarFim = mostrarFim;
mostrarFim = function () { if (ON.on) return mostrarFimOnline(); return _mostrarFim(); };
const _fecharArena = fecharArena;
fecharArena = function () { if (ON.on || ON.peer) { if (ON.host) encerrarOnline(); else sairOnline(); return; } return _fecharArena(); };

/* ---------- Painel de ações no modo online ---------- */
function renderActOnline() {
  const box = $("a-act"), ph = A.ph || {}, me = A.P[ON.myIdx];
  if (!me) return;
  if (A.fim) { box.innerHTML = `<p>${esc(A.fim.vencedor.nome)} venceu!</p>`; return; }
  const btnDificil = podeVotar => podeVotar ? `<button class="btn ghost small" id="a-dif" type="button">Tá difícil!</button>` : "";
  if (ph.k === "pergunta") {
    const vez = ph.ordem[ph.idx], souResp = ph.ordem.includes(me);
    if (ph.voto) {
      const votou = ph.voto.votaram ? ph.voto.votaram.includes(me.i) : (ph.voto.sim.has(me.i) || ph.voto.nao.has(me.i));
      box.innerHTML = `<h3>Votação: tá difícil?</h3>` + (souResp && !votou
        ? `<div class="grid2"><button class="btn no" id="v-sim" type="button">Tá difícil</button><button class="btn ok" id="v-nao" type="button">Dá pra acertar</button></div>`
        : `<p class="dim">${souResp ? "Voto enviado. Esperando os outros…" : "A turma está votando…"}</p>`);
      const vs = $("v-sim"), vn = $("v-nao");
      const votar = sim => { agir({ t: "voto", sim }); box.innerHTML = `<h3>Votação: tá difícil?</h3><p class="dim">Voto enviado. Esperando os outros…</p>`; };
      if (vs) vs.addEventListener("click", () => votar(true));
      if (vn) vn.addEventListener("click", () => votar(false));
      return;
    }
    if (vez === me && !ph.espera) {
      box.innerHTML = `
        <div class="top"><h3>Sua vez!</h3><b id="a-secs" style="font-family:var(--display);font-size:22px"></b></div>
        <form id="a-guess" class="row" autocomplete="off"><input id="a-chute" maxlength="30" autocapitalize="characters" spellcheck="false" placeholder="Seu chute" aria-label="Seu chute"><button class="btn small" style="flex:0 0 auto;width:auto" type="submit">Chutar</button></form>
        ${btnDificil(!ph.votou)}`;
      $("a-guess").addEventListener("submit", e => { e.preventDefault(); const inp = $("a-chute"), c = inp.value.trim(); if (!c) return; inp.value = ""; inp.disabled = true; agir({ t: "chute", texto: c }); });
      setTimeout(() => { const i = $("a-chute"); if (i) i.focus(); }, 30);
    } else if (ph.perg === me) {
      box.innerHTML = `<h3>Você está perguntando</h3><p class="dim">Agora é a vez de ${esc(vez ? vez.nome : "…")}. Cada erro te dá moedas!</p>`;
    } else {
      box.innerHTML = `<h3>Vez de ${esc(vez ? vez.nome : "…")}${vez && !vez.humano ? " 🤖" : ""}</h3>${btnDificil(souResp && !ph.votou)}`;
    }
    const d = $("a-dif"); if (d) d.addEventListener("click", () => { agir({ t: "dificil" }); d.disabled = true; });
    return;
  }
  if (ph.k === "bola") {
    const atir = ph.atir;
    if (atir === me) {
      box.innerHTML = A.fp ? `<h3>Você está com a bola!</h3><p class="dim">Arraste a tela para mirar. O círculo laranja mostra onde a bola cai. Toque em ATIRAR (no PC: espaço).</p>`
        : `<h3>Você está com a bola!</h3><div class="bar"><i id="a-rec"></i></div><p class="dim" id="a-rec-t"></p><p class="dim" style="font-size:14px">Toque na quadra para jogar. Mire na frente de quem corre.</p>`;
    } else if (me.vivo && me.ctrl) {
      box.innerHTML = A.fp ? `<h3>Corre!</h3><p class="dim">Polegar esquerdo: correr. Vá até o círculo amarelo do outro lado e volte pro seu lugar. No PC: WASD e mouse.</p>`
        : `<h3>Corre!</h3><p class="dim">Segure o dedo na quadra e o seu bonequinho vai atrás. Vá até a marca amarela e volte pro seu lugar. No PC: setas.</p>`;
    } else if (!me.vivo) box.innerHTML = `<h3>Você saiu desta partida</h3><p class="dim">Assistindo até o fim…</p>`;
    else box.innerHTML = `<h3>${esc(atir.nome)} está com a bola</h3><p class="dim">${me.modo === "casa" ? "Você está salvo no seu lugar." : "Olha a correria!"}</p>`;
    return;
  }
  if (ph.k === "segredo") { box.innerHTML = `<h3>${ph.perg === me ? "Escolha a palavra secreta" : esc(ph.perg ? ph.perg.nome : "Alguém") + " está escolhendo a palavra…"}</h3>`; return; }
  if (ph.k === "troca") { box.innerHTML = `<h3>${A.boss && !A.boss.morto && BOSSES[A.boss.k] ? `${esc(BOSSES[A.boss.k].nome)} vai perguntar de novo` : `${esc(ph.atir.nome)} vai perguntar agora`}</h3>`; return; }
  box.innerHTML = "";
}

/* ---------- Fim de partida online ---------- */
function mostrarFimOnline() {
  const v = A.fim.vencedor, me = A.P[ON.myIdx];
  if ((A.fim.ganhadores || [v]).some(p => skinBase(p.skin) === "buraconegro")) explosaoEstrelas();
  else if ((A.fim.ganhadores || [v]).some(p => skinBase(p.skin) === "cristal")) { explosaoEstrelas("cristal"); somEmoji("cristal"); }
  const ord = [...A.P].sort((a, b) => (b.vivo - a.vivo) || (b.moedas - a.moedas));
  let nota = 0;
  const desenhar = enviado => abrirOv(`
    <p class="dim">${A.fim.cor ? "O time que sobrou" : "Quem sobrou por último"}</p><div class="big-name"${A.fim.cor ? ` style="color:${A.fim.cor}"` : ""}>${esc(A.fim.titulo || v.nome)}</div><h2>${(A.fim.ganhadores || [v]).includes(me) ? (A.fim.cor ? "Seu time venceu!" : "Você venceu!") : "venceu!"}</h2>
    <table class="score"><thead><tr><th>Jogador</th><th class="num">Ganhou</th></tr></thead><tbody>${ord.map(p => `<tr class="${p.vivo ? "" : "out"}"><td style="text-align:left">${esc(p.nome)}${p.humano ? "" : " 🤖"}${p === me ? " (você)" : ""}</td><td class="num coin">+${fmtM(p.ganho || 0)}</td></tr>`).join("")}</tbody></table>
    ${enviado ? `<div class="card" style="background:var(--court-2)"><h3>Valeu pela ideia!</h3></div>` : `
    <div class="card" style="background:var(--court-2);text-align:left">
      <h3>Quão divertido foi?</h3>
      <div class="stars">${NOTAS.map(([e, t], i) => `<button type="button" data-n="${i + 1}" aria-pressed="${nota === i + 1}" aria-label="${t}">${e}<small>${t}</small></button>`).join("")}</div>
      <label for="fo-legal">O que foi mais legal?</label><textarea id="fo-legal" maxlength="500"></textarea>
      <label for="fo-mud">O que você mudaria no jogo?</label><textarea id="fo-mud" maxlength="800"></textarea>
      <button class="btn" id="fo-env" type="button">Enviar sugestão</button>
    </div>`}
    ${ON.host ? `<button class="btn ok" id="fo-nova" type="button">Nova partida com a mesma turma</button><button class="btn ghost small" id="fo-fim" type="button">Fechar a sala</button>`
      : `<p class="dim">Esperando quem criou a sala começar outra partida…</p><button class="btn ghost small" id="fo-sair" type="button">Sair da sala</button>`}`, ov => {
    const legal = ov.querySelector("#fo-legal"), mud = ov.querySelector("#fo-mud");
    ov.querySelectorAll("[data-n]").forEach(b => b.addEventListener("click", () => {
      nota = +b.dataset.n; ov.querySelectorAll("[data-n]").forEach(x => x.setAttribute("aria-pressed", String(+x.dataset.n === nota)));
    }));
    const env = ov.querySelector("#fo-env");
    if (env) env.addEventListener("click", () => {
      if (!nota && !legal.value.trim() && !mud.value.trim()) { toast("Toque numa carinha ou escreva alguma coisa"); return; }
      agir({ t: "sug", nota: nota || null, legal: legal.value, mudaria: mud.value }); desenhar(true);
    });
    const nova = ov.querySelector("#fo-nova"); if (nova) nova.addEventListener("click", novaRodadaSala);
    const fim = ov.querySelector("#fo-fim"); if (fim) fim.addEventListener("click", encerrarOnline);
    const sair = ov.querySelector("#fo-sair"); if (sair) sair.addEventListener("click", sairOnline);
  });
  desenhar(false);
}
function novaRodadaSala() {
  clearInterval(ON.timer); fecharOv(); pararLoop();
  ON.sala = A.P.filter(p => p.remoto && p.conn && p.conn.open).map(p => ({ conn: p.conn, nome: p.nome, moedas: Math.round(((p.guardado || 0) + Math.max(0, p.moedas)) * 10) / 10, vidasInv: p.vidasInv || 0, skin: p.skin || "classico", ficha: p.ficha || null, arremesso: p.arremesso || "bola", selo: p.selo || 0, pet: p.pet || null }));
  ON.sala.forEach(s => enviar(s.conn, { t: "voltaSala" }));
  ON.on = false; A.P = []; A.fim = null;
  $("arena").hidden = true; $("app").hidden = false;
  ir("salaHost"); enviarSala();
}
function limparOnline() {
  clearInterval(ON.timer); ON.timer = null;
  try { if (ON.hostConn) ON.hostConn.close(); } catch {}
  try { if (ON.peer) ON.peer.destroy(); } catch {}
  ON.peer = null; ON.hostConn = null; ON.on = false; ON.host = false; ON.sala = []; ON.pedido = null;
  pararLoop(); fecharOv(); A.fim = null;
  $("arena").hidden = true; $("app").hidden = false;
  if (location.search) { try { history.replaceState(null, "", location.pathname); } catch {} }
  ir("lobby");
}
function encerrarOnline() {
  (ON.on ? A.P.filter(p => p.conn).map(p => p.conn) : ON.sala.map(s => s.conn)).forEach(c => enviar(c, { t: "fora", msg: "A sala foi fechada. Valeu por jogar!" }));
  setTimeout(limparOnline, 150);
}
function sairOnline() { limparOnline(); }

/* ---------- Amigo: entrar numa sala ---------- */
const codigoUrl = (new URLSearchParams(location.search).get("sala") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
if (codigoUrl) { ON.codeEntrar = codigoUrl; G.tela = "entrar"; }
TELAS.entrar = () => `
  <section data-fundo="${fundoAtual()}" class="bgf lobby" aria-label="Entrar na sala">
    <div class="lb-top"><button class="lb-pill" data-a="voltarLobby">← Início</button><span class="lb-pill">Sala <b style="font-family:var(--display);font-size:20px;margin-left:6px">${esc(ON.codeEntrar || "")}</b></span></div>
    <h1 class="lb-title" style="font-size:40px">Entrar no jogo</h1>
    <form class="card" data-a="entrarSala" autocomplete="off" style="background:rgba(11,27,51,.6)">
      <label for="en-nome">Seu nome</label>
      <input id="en-nome" maxlength="20" value="${esc(ON.nomeDigitado ?? G.perfil ?? "")}" placeholder="Como te chamam?" required>
      ${ON.codeEntrar ? "" : `<label for="en-code">Código da sala</label><input id="en-code" maxlength="8" autocapitalize="characters" placeholder="Ex.: K7QM" value="${esc(ON.codeDigitado || "")}">`}
      <label>Visão</label>
      <span class="seg2" role="group" aria-label="Visão do jogo" style="align-self:flex-start">
        <button type="button" data-a="visaoFp" aria-pressed="${G.visaoOnline !== false}">3D</button><button type="button" data-a="visaoCima" aria-pressed="${G.visaoOnline === false}">De cima</button>
      </span>
      <button class="lb-jogar" type="submit" style="flex:none;min-height:64px;font-size:28px" ${ON.conectando ? "disabled" : ""}>${ON.conectando ? "Entrando…" : "Entrar"}</button>
      ${ON.conectando ? `<p class="dim" style="text-align:center;margin:0" role="status">${esc(ON.etapa || "")}</p><button type="button" class="lb-pill" data-a="cancelarEntrar" style="align-self:center">Cancelar</button>` : ""}
    </form>
  </section>`;
TELAS.esperando = () => `
  <section data-fundo="${fundoAtual()}" class="bgf lobby" aria-label="Esperando começar">
    <div class="lb-top"><button class="lb-pill" data-a="sairSala">← Sair</button><span class="lb-pill">Sala <b style="font-family:var(--display);font-size:20px;margin-left:6px">${esc(ON.codeEntrar || "")}</b></span></div>
    <h1 class="lb-title" style="font-size:38px">Você entrou!</h1>
    <p class="lb-sub">Esperando ${esc(ON.salaNomes[0] || "quem abriu a sala")} começar a partida.</p>
    <div class="card" style="background:rgba(11,27,51,.6)">
      <h3>Na sala</h3>
      <div class="chips">${ON.salaNomes.map(n => `<span class="chip">${esc(n)}${n === ON.meuNome ? " (você)" : ""}</span>`).join("")}${ON.robos ? `<span class="chip">+ ${ON.robos} ${ON.robos === 1 ? "robô" : "robôs"}</span>` : ""}</div>
      <label>Sua visão</label>
      <span class="seg2" role="group" aria-label="Visão do jogo" style="align-self:flex-start">
        <button type="button" data-a="visaoFp" aria-pressed="${G.visaoOnline !== false}">3D</button><button type="button" data-a="visaoCima" aria-pressed="${G.visaoOnline === false}">De cima</button>
      </span>
    </div>
  </section>`;
Object.assign(acoes, {
  entrarSala() {
    const nome = $("en-nome").value.replace(/\s+/g, " ").trim().slice(0, 20);
    if (!nome) { toast("Escreva seu nome"); return; }
    const code = ON.codeEntrar || ($("en-code") ? $("en-code").value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8) : "");
    if (code.length < 4) { toast("Confira o código da sala"); return; }
    G.perfil = nome; salvar(); ON.codeEntrar = code;
    entrarSala(code, nome);
  },
  sairSala() { sairOnline(); },
  cancelarEntrar() { clearTimeout(ON.desiste); ON.conectando = false; ON.etapa = ""; try { if (ON.peer) ON.peer.destroy(); } catch {} ON.peer = null; ON.hostConn = null; render(); },
});
/* passos da entrada, para saber onde parou (aparecem embaixo do botão "Entrando…") */
function etapaEntrar(n, txt) { ON.etapaN = n; ON.etapa = `Passo ${n} de 3: ${txt}`; if (G.tela === "entrar" && !$("app").hidden) { const y = window.scrollY; render(); window.scrollTo(0, y); } }
const MOTIVO_ENTRAR = {
  1: "Não consegui falar com o servidor de conexão. Pode ser a internet deste celular ou o servidor fora do ar agora. Tente de novo daqui a pouco.",
  2: "O servidor não respondeu sobre a sala. Tente de novo.",
  3: "Achei a sala, mas não consegui ligar no celular de quem abriu. Isso acontece em algumas redes (4G, escola). Tentem os dois no mesmo Wi-Fi.",
};
function entrarSala(code, nome, naoAbrir = false) {
  if (typeof Peer === "undefined") { toast("A conexão online não carregou. Confira a internet."); return; }
  if (ON.peer) { try { ON.peer.destroy(); } catch {} }
  ON.host = false; ON.conectando = true; ON.codeEntrar = code; etapaEntrar(1, "ligando no servidor de conexão…"); render();
  const peer = new Peer({ debug: 0 }); ON.peer = peer;
  clearTimeout(ON.desiste);
  const desiste = ON.desiste = setTimeout(() => { if (ON.conectando && ON.peer === peer) { const n = ON.etapaN || 1; ON.conectando = false; ON.etapa = ""; try { peer.destroy(); } catch {} ON.peer = null; toast(MOTIVO_ENTRAR[n] || "Não consegui entrar. Tente de novo."); render(); } }, 20000);
  peer.on("open", () => {
    etapaEntrar(2, "procurando a sala…");
    const conn = peer.connect(PREFIXO + code, { reliable: true, serialization: "json" });
    setTimeout(() => { if (ON.conectando && ON.peer === peer && ON.etapaN === 2) etapaEntrar(3, "ligando no celular de quem abriu a sala…"); }, 1500);
    ON.hostConn = conn;
    conn.on("open", () => { clearTimeout(desiste); ON.conectando = false; ON.etapa = ""; ON.meuNome = nome; enviar(conn, { t: "hello", nome, moedas: G.banco[nome] || 0, vidas: invVidas(nome), skin: skinDe(nome), ficha: personagemDe(nome), amigo: meuCodigoAmigo(), arremesso: arremessoDe(nome), selo: nivelSelo(nome), pet: petDe(nome), rank: rankAtual(), mo: moedasPraca(), bg: code === SALA_EVENTO ? bossGParaEnviar() : undefined }); });
    conn.on("data", cliRecebe);
    conn.on("close", () => { if (ON.peer === peer) { toast("A conexão com a sala caiu."); sairOnline(); } });
  });
  peer.on("error", e => {
    clearTimeout(desiste); ON.conectando = false; ON.etapa = "";
    // a Sala do Andre está fechada: quem chegou primeiro abre a sala
    if (e.type === "peer-unavailable" && (code === SALA_DO_ANDRE || code === SALA_EVENTO) && !naoAbrir) { criarSala(true, nome, code); return; }
    toast(e.type === "peer-unavailable" ? "Sala não encontrada. Confira o código." : ["network", "server-error", "socket-error", "socket-closed", "browser-incompatible"].includes(e.type) ? MOTIVO_ENTRAR[1] : "Problema na conexão: " + e.type);
    if (G.tela === "entrar") render();
  });
}
function cliRecebe(d) {
  if (!d || typeof d !== "object") return;
  switch (d.t) {
    case "bemvindo": ON.meuNome = d.nome; ir("esperando"); break;
    case "rank": mesclarRank(d.r); break;
    case "bossDano": { const st = bossGlobal(); if (st && d.id === st.id) somarBossDano(ON.meuNome, d.d, true); break; }
    case "bossG": mesclarBossG(d.bg); break;
    case "lojaOk": { const it = LOJA_EV[d.k]; if (!it) break; G.banco[ON.meuNome] = Math.round(((G.banco[ON.meuNome] || 0) - it.preco) * 10) / 10; salvar(); toast(`${it.ic} ${it.nome}!`); bip(990, .08); renderAct(); break; }
    case "lojaNao": toast(String(d.msg || "Não deu para comprar.").slice(0, 80)); renderAct(); break;
    case "sala": if (d.rank) mesclarRank(d.rank, d.mo); if (d.bg) mesclarBossG(d.bg); ON.salaNomes = Array.isArray(d.nomes) ? d.nomes.map(String) : []; ON.robos = +d.robos || 0; ON.salaCodigos = d.codigos && typeof d.codigos === "object" ? d.codigos : {}; if (G.tela === "esperando") render(); break;
    case "fora": toast(d.msg || "Não deu para entrar."); sairOnline(); break;
    case "start": iniciarCliente(d); break;
    case "st": if (ON.on) aplicarEstado(d); break;
    case "pede": if (ON.on) mostrarPedido(d); break;
    case "voltaSala": voltarEsperando(); break;
  }
}
function iniciarCliente(d) {
  A.cfg = { ...PADRAO, ...(d.cfg || {}) };
  A.P = d.P.map((o, i) => ({ i, nome: String(o.nome), cor: o.cor, pele: o.pele, skin: skinInfo(o.skin).k, ficha: o.ficha ? limparFicha(o.ficha) : null, arremesso: arremessoInfo(String(o.arremesso || "")).k, selo: [1, 2, 3].includes(o.selo) ? o.selo : 0, pet: petInfo(String(o.pet || "")) ? String(o.pet) : null, time: Number.isInteger(o.time) && TIMES[o.time] ? o.time : null, humano: !!o.humano, home: { x: o.hx, y: o.hy },
    x: o.hx, y: o.hy, tx: o.hx, ty: o.hy, vidas: A.cfg.vidas, vivo: true, moedas: 0, ganho: 0, compradas: 0,
    alvo: null, modo: "casa", vel: A_VEL, habil: 0, flash: 0, passo: 0, ctrl: false, tocou: false }));
  A.cel = d.eu; ON.myIdx = d.eu; ON.on = true; ON.host = false; ON.fimVisto = false; ON.actKey = "";
  A.times = !!d.times;
  if (A.times && A.P[d.eu] && timeDe(A.P[d.eu])) setTimeout(() => toast(`Você é do Time ${timeDe(A.P[d.eu]).nome}! A bola só vale nos outros times.`), 400);
  A.balls = []; A.fx = []; A.t = 0; A.fim = null; A.ptr = null; A.ph = { k: "segredo", perg: null };
  A.st = { palavras: 0, acertos: 0, erros: 0, timeouts: 0, votos: 0, votosOk: 0, arremessos: 0, acertosBola: 0, rodadas: 0, compras: 0, moedas: {}, eventos: [] };
  fecharOv();
  $("app").hidden = true; $("arena").hidden = false; $("a-setup").hidden = true; $("a-game").hidden = false;
  window.scrollTo(0, 0);
  A.fp = false; iniciarLoop(); ligarVisao(G.visaoOnline !== false);
}
function aplicarEstado(s) {
  A.t = s.tt;
  s.P.forEach((a, i) => {
    const p = A.P[i]; if (!p) return;
    const vidasAntes = p.vidas;
    [p.tx, p.ty, p.vidas] = a; p.vivo = !!a[3]; p.moedas = a[4]; if (a[5] > p.flash) p.flash = a[5];
    p.modo = a[6]; p.ctrl = !!a[7]; p.tocou = !!a[8]; p.humano = !!a[9]; p.ganho = a[10] || 0;
    if (!p.vivo) { p.x = p.tx; p.y = p.ty; }
    if (p.vidas < vidasAntes && i === ON.myIdx) vibrar([60, 40, 60]);
  });
  if (Array.isArray(s.Gs)) {
    const antes = A.ges || [], agora = performance.now();
    A.ges = s.Gs.filter(e => gestoInfo(e[1])).map(e => { const g = gestoInfo(e[1]), ini = agora - Math.max(0, +e[2] || 0); return { i: +e[0], k: e[1], ini, ate: ini + g.dura * 1000 }; });
    for (const e of A.ges) if (!antes.some(x => x.i === e.i && x.k === e.k && Math.abs(x.ini - e.ini) < 600)) tocarNotas(gestoInfo(e.k).som);
  }
  if (Array.isArray(s.E)) {
    const antes = A.emo || [];
    A.emo = s.E.filter(e => emojiInfo(e[1])).map(e => ({ i: +e[0], k: e[1], ate: performance.now() + Math.min(EMO_DURA, +e[2] || 0) }));
    // emoji novo (não estava na tela antes): toca o barulhinho dele
    for (const e of A.emo) if (!antes.some(x => x.i === e.i && x.k === e.k && Math.abs(x.ate - e.ate) < 600)) somEmoji(e.k);
  }
  A.balls = s.B.map(b => ({ from: { x: b[0], y: b[1] }, to: { x: b[2], y: b[3] }, t: b[4], T: b[5], k: arremessoInfo(String(b[6] || "")).k }));
  for (const f of s.fx) {
    A.fx.push({ x: f[0], y: f[1], txt: f[2], cor: f[3], t: 0 });
    if (f[2] === "-1") bip(300, .2); else if (f[2] === "ACERTOU!") bip(1100, .15);
  }
  const P = i => (i >= 0 ? A.P[i] : null), q = s.ph;
  A.ph = { k: q.k, perg: P(q.perg), atir: P(q.atir), ordem: q.ordem.map(P), idx: q.idx, voltas: q.voltas, tema: q.tema,
    palavra: q.k === "bola" ? q.palavra : q.masc, rev: new Set([...(q.masc || "")].map((c, i) => (c !== "_" ? i : -1)).filter(i => i >= 0)),
    prazo: A.t + q.prazo, espera: q.espera, cd: q.cd, pronto: q.pronto, votou: q.votou, voto: q.voto };
  aMsg(s.espera || s.msg);
  const me = A.P[ON.myIdx];
  const chave = [q.k, q.perg, q.atir, q.idx, q.voltas, q.votou ? 1 : 0, q.voto ? "v" + (q.voto.votaram.includes(ON.myIdx) ? 1 : 0) : "", me && me.ctrl ? 1 : 0, me && me.vivo ? 1 : 0, q.espera ? 1 : 0].join("|");
  if (chave !== ON.actKey) { ON.actKey = chave; renderAct(); }
  if (s.fim && !ON.fimVisto) {
    ON.fimVisto = true;
    { const v = A.P[s.fim.v], tv = A.times ? timeDe(v) : null;
      A.fim = { vencedor: v, t: A.t, titulo: tv ? "Time " + tv.nome : v.nome, cor: tv ? tv.cor : null, ganhadores: tv ? A.P.filter(p => mesmoTime(p, v)) : [v] }; }
    if (me) {
      G.banco[ON.meuNome] = Math.round(((G.banco[ON.meuNome] || 0) + Math.max(0, me.moedas)) * 10) / 10;   // soma o que ganhou na partida
      if (A.fim.ganhadores.includes(me)) { G.vitorias = G.vitorias || {}; G.vitorias[ON.meuNome] = (G.vitorias[ON.meuNome] || 0) + 1; }
      if (!evOn()) rankSomar(ON.meuNome, { t: A.t, v: A.fim.ganhadores.includes(me) });   // classificação: partida online normal (a do evento o anfitrião soma)
      if (typeof fimDePartidaMissao === "function") fimDePartidaMissao(ON.meuNome, me.moedas, A.fim.ganhadores.includes(me));
      salvar();
    }
    sfxVitoria(); mostrarFim();
  }
}
function passoCliente(dt) {
  A.t += dt;
  const k = 1 - Math.exp(-dt * 14);
  for (const p of A.P) {
    p.flash = Math.max(0, p.flash - dt);
    if (!p.vivo) continue;
    const nx = p.x + (p.tx - p.x) * k, ny = p.y + (p.ty - p.y) * k;
    p.passo += Math.hypot(nx - p.x, ny - p.y); p.x = nx; p.y = ny;
  }
  for (const b of A.balls) b.t = Math.min(b.T, b.t + dt);
  for (const f of A.fx) f.t += dt;
  A.fx = A.fx.filter(f => f.t < 1.4);
  // manda o movimento do meu bonequinho
  const me = A.P[ON.myIdx];
  if (!me || !me.ctrl || A.ov) return;
  let dx = 0, dy = 0;
  if (A.fp) { const m = A.mov || { x: 0, y: 0 }; dx = m.x; dy = m.y; }
  else {
    if (A.ptr) { const d = aDist(me, A.ptr); if (d > 8) { dx = (A.ptr.x - me.x) / d; dy = (A.ptr.y - me.y) / d; } }
    const kk = A.keys;
    const kx = (kk.ArrowRight || kk.d ? 1 : 0) - (kk.ArrowLeft || kk.a ? 1 : 0), ky = (kk.ArrowDown || kk.s ? 1 : 0) - (kk.ArrowUp || kk.w ? 1 : 0);
    if (kx || ky) { const m = Math.hypot(kx, ky); dx = kx / m; dy = ky / m; }
  }
  ON.movT += dt;
  const chave = dx.toFixed(2) + "," + dy.toFixed(2);
  if (ON.movT > .066 && (chave !== ON.movUlt || ON.movT > .25)) { ON.movT = 0; ON.movUlt = chave; agir({ t: "mov", x: +dx.toFixed(3), y: +dy.toFixed(3) }); }
}
function voltarEsperando() {
  ON.on = false; pararLoop(); fecharOv(); A.fim = null;
  $("arena").hidden = true; $("app").hidden = false;
  ir("esperando");
}

/* ---------- Tela inicial: modo online ---------- */
MODOS.online = "Online · cada um no seu celular";
const _jogar = acoes.jogar;
acoes.jogar = () => { if ((G.modo || "fp") === "online") { criarSala(); return; } _jogar(); };
const _telaLobby = TELAS.lobby;
TELAS.lobby = () => {
  const h = _telaLobby();
  return h.replace('<div class="lb-bottom">', '<button class="lb-cont lb-entrar" data-a="irEntrar">Entrar na sala de um amigo</button>\n    <div class="lb-bottom">');
};
acoes.irEntrar = () => { ON.codeEntrar = ""; ir("entrar"); };
ON.fp = G.visaoOnline !== false;

/* ================= Amigos =================
   Cada aparelho tem um código de amigo (G.amigoCodigo). Enquanto o jogo está aberto no site,
   o aparelho fica "ligado" no servidor do PeerJS como PREFIXO + "amigo-" + código, e assim
   os amigos conseguem ver quem está online, mandar pedido de amizade e chamar para a sala.
   Só guardamos o nome (apelido) e o código; nada de foto, telefone ou escola. */
const AMG = { peer: null, online: {}, ultimaVez: {}, buscando: false, convite: null, chamarDepois: [] };
const AMG_ID = c => PREFIXO + "amigo-" + c;
const limparCodigoAmigo = s => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
const limparNomeAmigo = s => String(s || "").replace(/\s+/g, " ").trim().slice(0, 20);
function meuCodigoAmigo() {
  if (!/^[A-Z0-9]{6}$/.test(G.amigoCodigo || "")) {
    const L = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; let c = ""; for (let i = 0; i < 6; i++) c += L[Math.floor(Math.random() * L.length)];
    G.amigoCodigo = c; salvar();
  }
  return G.amigoCodigo;
}
const amigos = () => (G.amigos = G.amigos || []);
const pedidos = () => (G.amigoPedidos = G.amigoPedidos || []);
const ehAmigo = c => amigos().some(a => a.codigo === c);
function linkAmigo() { return location.origin + location.pathname + "?amigo=" + meuCodigoAmigo(); }
function guardarAmigo(codigo, nome) {
  codigo = limparCodigoAmigo(codigo); if (codigo.length !== 6 || codigo === meuCodigoAmigo()) return false;
  const a = amigos().find(x => x.codigo === codigo);
  if (a) { if (nome) a.nome = limparNomeAmigo(nome) || a.nome; }
  else { if (amigos().length >= 50) return false; amigos().push({ codigo, nome: limparNomeAmigo(nome) || "Amigo " + codigo }); }
  G.amigoPedidos = pedidos().filter(p => p.codigo !== codigo);
  salvar(); return true;
}
function telaAmigosAberta() { return ["amigos", "lobby", "salaHost", "conversa"].includes(G.tela); }
function reRender() { if (telaAmigosAberta() && !$("app").hidden) { const y = window.scrollY; render(); window.scrollTo(0, y); } }

/* ---------- ligar o "telefone" de amigos ---------- */
function ligarAmigos() {
  if (typeof Peer === "undefined" || AMG.peer) return;
  const peer = new Peer(AMG_ID(meuCodigoAmigo()), { debug: 0 }); AMG.peer = peer;
  peer.on("open", () => verQuemEstaOnline());
  peer.on("connection", conn => conn.on("data", d => amigoRecebe(conn, d)));
  peer.on("error", e => {
    if (e.type === "peer-unavailable") { const m = /amigo-([A-Z0-9]{6})/.exec(e.message || ""); if (m) { AMG.online[m[1]] = false; reRender(); } return; }
    if (e.type === "unavailable-id") { AMG.peer = null; try { peer.destroy(); } catch {} }   // o jogo já está aberto em outra aba
  });
  peer.on("disconnected", () => { try { peer.reconnect(); } catch {} });
}
/* manda uma mensagem para um amigo; responde false se ele não estiver com o jogo aberto */
function falarComAmigo(codigo, msg) {
  return new Promise(ok => {
    if (!AMG.peer || !AMG.peer.open) { ok(false); return; }
    let feito = false; const fim = v => { if (!feito) { feito = true; clearTimeout(t); if (AMG.peer && AMG.peer.off) AMG.peer.off("error", verErro); ok(v); } };
    const t = setTimeout(() => { AMG.online[codigo] = false; fim(false); }, 8000);
    const conn = AMG.peer.connect(AMG_ID(codigo), { reliable: true, serialization: "json" });
    conn.on("open", () => {
      AMG.online[codigo] = true; AMG.ultimaVez[codigo] = Date.now();
      enviar(conn, { ...msg, de: meuCodigoAmigo(), nome: perfil(), av: avatarDe(perfil()) });
      conn.on("data", d => amigoRecebe(conn, d));
      setTimeout(() => { try { conn.close(); } catch {} }, 1500);
      fim(true);
    });
    conn.on("error", () => fim(false));
    function verErro(e) { if (e.type === "peer-unavailable" && (e.message || "").includes(codigo)) fim(false); }
    AMG.peer.on("error", verErro);
  });
}
async function verQuemEstaOnline() {
  if (AMG.buscando || !AMG.peer || !AMG.peer.open) return;
  AMG.buscando = true;
  await Promise.all(amigos().map(a => falarComAmigo(a.codigo, { t: "oi", rk: rankAtual(), mo: moedasPraca() })));
  AMG.buscando = false; reRender();
}
setInterval(() => { if (!document.hidden && telaAmigosAberta()) verQuemEstaOnline(); }, 25000);

function amigoRecebe(conn, d) {
  if (!d || typeof d !== "object") return;
  const de = limparCodigoAmigo(d.de), nome = limparNomeAmigo(d.nome);
  if (de.length !== 6 || de === meuCodigoAmigo()) return;
  AMG.online[de] = true; AMG.ultimaVez[de] = Date.now();
  const amigo = amigos().find(a => a.codigo === de);
  if (amigo && nome && amigo.nome !== nome) { amigo.nome = nome; salvar(); }
  // foto de perfil do amigo: só ícone e cor da lista do jogo
  const av = d.av && typeof d.av === "object" && avValido(d.av.i) && AV_CORES.includes(d.av.cor) ? { i: d.av.i, cor: d.av.cor } : null;
  if (amigo && av && JSON.stringify(amigo.av) !== JSON.stringify(av)) { amigo.av = av; salvar(); }
  if (d.t === "oi") { if (amigo) { if (d.rk) mesclarRank(d.rk, d.mo); enviar(conn, { t: "rkAmg", de: meuCodigoAmigo(), nome: perfil(), av: avatarDe(perfil()), rk: rankAtual(), mo: moedasPraca() }); reRender(); } return; }
  if (d.t === "rkAmg") { if (amigo && d.rk) mesclarRank(d.rk, d.mo); return; }
  if (d.t === "mundo" && amigo && typeof limparMundo === "function") {   // um amigo mandou um mundo para jogar
    const m = limparMundo(d.m, { nome: amigo.nome, codigo: de }); if (!m) return;
    G.mundosAmigos = [m, ...mundosAmigos().filter(x => !(x.id === m.id && x.autor.codigo === de))].slice(0, 8); salvar();
    toast(`🌍 ${amigo.nome} te mandou o mundo "${m.nome}"!`, "Jogar", () => ir("mundos")); bip(880, .08); return;
  }
  if (d.t === "pag" && amigo) {   // alguém comprou na loja do meu mundo
    const id = String(d.id || "").slice(0, 30), v = Math.max(0, Math.min(100, +d.v || 0)); G.pagRecebidos = G.pagRecebidos || [];
    if (!id || !v || G.pagRecebidos.includes(id)) return; G.pagRecebidos = [id, ...G.pagRecebidos].slice(0, 300);
    const meu = mundosDe(perfil()).find(x => x.id === d.mundo), dono = jogadoresDoAparelho().find(n => mundosDe(n).some(x => x.id === d.mundo)) || perfil();
    G.banco[dono] = Math.round(((G.banco[dono] || 0) + v) * 10) / 10; salvar();
    toast(`🛒 ${amigo.nome} comprou ${(MB_PODERES[d.k] || {}).ic || ""} no seu mundo "${(meu || {}).nome || "mundo"}": +${v} moedas!`); return;
  }   // a classificação passa de amigo para amigo
  if (d.t === "pedido") {
    if (amigo) { enviar(conn, { t: "aceito", de: meuCodigoAmigo(), nome: perfil(), av: avatarDe(perfil()) }); return; }   // já somos amigos
    if (!pedidos().some(p => p.codigo === de)) { pedidos().unshift({ codigo: de, nome: nome || "Alguém", em: Date.now(), av }); G.amigoPedidos = pedidos().slice(0, 10); salvar(); }
    toast(`${nome || "Alguém"} quer ser seu amigo`, "Ver", () => ir("amigos")); bip(880, .08); reRender(); return;
  }
  if (d.t === "aceito") {
    if (amigo || AMG.esperandoAceite === de) { guardarAmigo(de, nome); toast(`${nome} agora é seu amigo!`); reRender(); }
    return;
  }
  if (d.t === "convite") {
    const sala = String(d.sala || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
    if (!amigo || sala.length < 4 || ON.on || ON.peer) return;   // só aceita convite de amigo, e se não estiver jogando
    mostrarConvite(amigo.nome, sala);
  }
}
function mostrarConvite(nome, sala) {
  let el = $("convite-amigo");
  if (!el) { el = document.createElement("div"); el.id = "convite-amigo"; el.className = "convite-amigo"; el.setAttribute("role", "alertdialog"); document.body.append(el); }
  el.innerHTML = `<b>${esc(nome)} te chamou para jogar!</b><div class="row"><button type="button" class="lb-jogar" id="cv-sim">Entrar</button><button type="button" class="lb-pill" id="cv-nao">Agora não</button></div>`;
  el.hidden = false; bip(660, .1); setTimeout(() => bip(990, .12), 140); vibrar([80, 60, 80]);
  $("cv-sim").onclick = () => { el.hidden = true; ON.codeEntrar = sala; entrarSala(sala, perfil(), true); };
  $("cv-nao").onclick = () => { el.hidden = true; };
  clearTimeout(AMG.cvT); AMG.cvT = setTimeout(() => { el.hidden = true; }, 60000);
}
async function chamarAmigo(codigo) {
  const a = amigos().find(x => x.codigo === codigo); if (!a) return;
  if (!ON.host || !ON.code || !ON.peer || ON.on) { AMG.chamarDepois = [codigo]; criarSala(); return; }   // abre a sala e chama em seguida
  const ok = await falarComAmigo(codigo, { t: "convite", sala: ON.code });
  toast(ok ? `Chamado! Esperando ${a.nome} entrar…` : `${a.nome} não está com o jogo aberto agora`);
  reRender();
}

/* ---------- tela de amigos ---------- */
TELAS.amigos = () => {
  const lista = [...amigos()].sort((a, b) => (AMG.online[b.codigo] ? 1 : 0) - (AMG.online[a.codigo] ? 1 : 0) || a.nome.localeCompare(b.nome));
  depoisFn = () => {
    const box = $("qr-amigo"); if (!box) return; box.innerHTML = "";
    try { new QRCode(box, { text: linkAmigo(), width: 300, height: 300, colorDark: "#0f3057", colorLight: "#ffffff", correctLevel: QRCode.CorrectLevel.M }); } catch {}
  };
  const status = c => AMG.online[c] ? `<span class="am-on">● online</span>` : AMG.online[c] === false ? `<span class="am-off">● fora</span>` : `<span class="am-off">…</span>`;
  return `
  <section data-fundo="${fundoAtual()}" class="bgf lobby" aria-label="Amigos">
    <div class="lb-top"><button class="lb-pill" data-a="voltarLobby">← Voltar</button><button class="lb-pill" data-a="atualizarAmigos">Atualizar</button></div>
    <h1 class="lb-title" style="font-size:40px">Amigos</h1>
    ${pedidos().length ? `<div class="card" style="background:rgba(55,217,154,.18);border-color:#37d99a">
      <h3>Pedidos de amizade</h3>
      ${pedidos().map(p => `<div class="am-linha">${avatarHTML(p.av, p.nome)}<b>${esc(p.nome)}</b><span class="dim">${esc(p.codigo)}</span>
        <button class="lb-cont" data-a="aceitarAmigo" data-c="${esc(p.codigo)}">Aceitar</button><button class="lb-pill" data-a="recusarAmigo" data-c="${esc(p.codigo)}">Recusar</button></div>`).join("")}
    </div>` : ""}
    <div class="card" style="background:rgba(11,27,51,.6)">
      <h3>Meus amigos (${lista.length})</h3>
      ${lista.length ? lista.map(a => `<div class="am-linha">${avatarHTML(a.av, a.nome)}<button type="button" class="am-nome am-abrir" data-a="abrirConversa" data-c="${esc(a.codigo)}" aria-label="Conversar com ${esc(a.nome)}"><b>${esc(a.nome)} 💬${naoLidas(a.codigo) ? ` <i class="lb-badge am-badge">${naoLidas(a.codigo)}</i>` : ""}</b>${status(a.codigo)}</button>
        ${AMG.online[a.codigo] ? `<button class="lb-cont" data-a="chamarAmigo" data-c="${esc(a.codigo)}">Chamar</button>` : ""}
        <button class="lb-pill am-tirar" data-a="tirarAmigo" data-c="${esc(a.codigo)}" aria-label="Remover ${esc(a.nome)}">${AMG.tirar === a.codigo ? "Remover?" : "✕"}</button></div>`).join("")
        : `<p class="dim">Você ainda não tem amigos aqui. Mostre o seu código para um amigo ou digite o código dele embaixo.</p>`}
      <p class="dim" style="font-size:14px">Toque no nome para conversar. Online = está com o jogo aberto agora. Toque em Chamar e ele recebe um convite para a sua sala.</p>
    </div>
    <form class="card" data-a="addAmigo" autocomplete="off" style="background:rgba(11,27,51,.6)">
      <h3>Adicionar amigo</h3>
      <div class="row"><input id="am-cod" maxlength="6" autocapitalize="characters" spellcheck="false" placeholder="Código do amigo" aria-label="Código do amigo" value="${esc(AMG.codigoUrl || "")}"><button class="btn small" type="submit" style="flex:0 0 auto;width:auto">Adicionar</button></div>
      <p class="dim" style="font-size:14px">Só adicione quem você conhece de verdade.</p>
    </form>
    <div class="card" style="background:rgba(11,27,51,.6);align-items:center;text-align:center">
      <h3>Meu código de amigo</h3>
      <b class="am-codigo">${esc(meuCodigoAmigo())}</b>
      <div class="qr" id="qr-amigo" role="img" aria-label="QR code para me adicionar" style="max-width:200px"></div>
      <p class="dim" style="font-size:14px">O amigo escaneia o QR ou digita esse código no jogo dele.</p>
    </div>
  </section>`;
};
Object.assign(acoes, {
  amigos() { ligarAmigos(); ir("amigos"); verQuemEstaOnline(); },
  atualizarAmigos() { ligarAmigos(); verQuemEstaOnline(); toast("Procurando quem está online…"); },
  async addAmigo() {
    const c = limparCodigoAmigo($("am-cod").value);
    if (c.length !== 6) { toast("O código tem 6 letras e números"); return; }
    if (c === meuCodigoAmigo()) { toast("Esse é o seu próprio código"); return; }
    if (ehAmigo(c)) { toast("Vocês já são amigos"); return; }
    AMG.codigoUrl = ""; AMG.esperandoAceite = c;
    guardarAmigo(c, "");
    const ok = await falarComAmigo(c, { t: "pedido" });
    toast(ok ? "Pedido enviado! Quando ele aceitar, aparece o nome." : "Adicionado! Ele ainda precisa adicionar você também.");
    reRender();
  },
  aceitarAmigo(el) {
    const c = el.dataset.c, p = pedidos().find(x => x.codigo === c); if (!p) return;
    guardarAmigo(c, p.nome); const am = amigos().find(x => x.codigo === c); if (am && p.av) { am.av = p.av; salvar(); } falarComAmigo(c, { t: "aceito" }); toast(`${p.nome} agora é seu amigo!`); reRender();
  },
  recusarAmigo(el) { G.amigoPedidos = pedidos().filter(x => x.codigo !== el.dataset.c); salvar(); reRender(); },
  tirarAmigo(el) {
    const c = el.dataset.c;
    if (AMG.tirar !== c) { AMG.tirar = c; reRender(); setTimeout(() => { if (AMG.tirar === c) { AMG.tirar = null; reRender(); } }, 3000); return; }
    AMG.tirar = null; G.amigos = amigos().filter(a => a.codigo !== c); salvar(); reRender();
  },
  chamarAmigo(el) { chamarAmigo(el.dataset.c); },
  addAmigoSala(el) {
    const c = limparCodigoAmigo(el.dataset.c); if (ehAmigo(c)) return;
    AMG.esperandoAceite = c; guardarAmigo(c, el.dataset.n);
    falarComAmigo(c, { t: "pedido" }); toast(`Pedido de amizade enviado para ${limparNomeAmigo(el.dataset.n)}`); reRender();
  },
});
TELAS_COM_MUSICA.push("amigos");

/* botão Amigos na tela inicial, com aviso de pedido novo */
const _telaLobbyAmigos = TELAS.lobby;
TELAS.lobby = () => _telaLobbyAmigos().replace('<!--lado-direito-->',
  `<button class="lb-btn" data-a="amigos"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.4" fill="#ffd23f" stroke="#0b1b33" stroke-width="1.4"/><circle cx="16.5" cy="9" r="2.8" fill="#37d99a" stroke="#0b1b33" stroke-width="1.4"/><path d="M3 20v-1.5a6 6 0 0 1 12 0V20z" fill="#ffd23f" stroke="#0b1b33" stroke-width="1.4" stroke-linejoin="round"/><path d="M14.5 20v-1.2a5 5 0 0 1 7-4.5V20z" fill="#37d99a" stroke="#0b1b33" stroke-width="1.4" stroke-linejoin="round"/></svg><span>Amigos</span>${pedidos().length + totalNaoLidas() ? `<i class="lb-badge">${pedidos().length + totalNaoLidas()}</i>` : Object.values(AMG.online).some(Boolean) ? `<i class="lb-tag" style="background:#37d99a;color:#03281a">online</i>` : ""}</button>`);

/* sala: mostra amigos online para chamar, e "+ amigo" para quem entrou e ainda não é amigo */
const _telaSalaHost = TELAS.salaHost;
TELAS.salaHost = () => {
  if (AMG.chamarDepois.length && ON.peer && ON.peer.open && ON.code) {
    const lista = AMG.chamarDepois; AMG.chamarDepois = [];
    setTimeout(() => lista.forEach(c => chamarAmigo(c)), 50);
  }
  const on = amigos().filter(a => AMG.online[a.codigo] && !ON.sala.some(s => s.codigo === a.codigo));
  let h = _telaSalaHost();
  h = h.replace(/<span class="chip">([^<]*)<\/span>/g, (m, nome) => {
    const s = ON.sala.find(x => esc(x.nome) === nome);
    return s && s.codigo && !ehAmigo(s.codigo) ? `${m}<button class="chip am-mais" data-a="addAmigoSala" data-c="${esc(s.codigo)}" data-n="${esc(s.nome)}">+ amigo</button>` : m;
  });
  if (on.length) h = h.replace('<div class="qr" id="qr-sala"', `<div class="card" style="background:rgba(55,217,154,.15);border-color:#37d99a"><h3>Amigos online</h3>${on.map(a => `<div class="am-linha"><b>${esc(a.nome)}</b><button class="lb-cont" data-a="chamarAmigo" data-c="${esc(a.codigo)}">Chamar</button></div>`).join("")}</div>
    <div class="qr" id="qr-sala"`);
  return h;
};
/* quem está esperando também pode adicionar os outros da sala */
const _telaEsperando = TELAS.esperando;
TELAS.esperando = () => _telaEsperando().replace(/<span class="chip">([^<]*?)(?: \(você\))?<\/span>/g, (m, nome) => {
  const c = (ON.salaCodigos || {})[nome];
  return c && c !== meuCodigoAmigo() && !ehAmigo(c) && !m.includes("robô") ? `${m}<button class="chip am-mais" data-a="addAmigoSala" data-c="${esc(c)}" data-n="${nome}">+ amigo</button>` : m;
});

/* ao abrir o site: liga os amigos e trata o link ?amigo=CODIGO */
AMG.codigoUrl = limparCodigoAmigo(new URLSearchParams(location.search).get("amigo"));
if (AMG.codigoUrl && !codigoUrl) G.tela = "amigos";
if (typeof Peer !== "undefined") setTimeout(ligarAmigos, 300);

/* ================= Chat dos amigos: só frases prontas e emojis =================
   Escolha do pai: nada de texto livre (sem moderador). Pela rede vai só o número da frase
   ou a chave do emoji, então ninguém consegue mandar outra coisa.
   IMPORTANTE: só acrescente frases no FIM da lista. Mudar a ordem troca o que os outros leem. */
const FRASES = [
  "Oi! 👋", "Bora jogar?", "Me chama na sala!", "Já vou!", "Agora não posso", "GG! 🏆",
  "Boa jogada!", "Kkkkk 😂", "Revanche?", "Você é muito bom!", "Quase!", "Valeu!",
  "Tô online", "Partiu!", "Daqui a pouco", "Tchau! 👋",
  // frases novas entram só aqui no fim (pela rede vai o número)
  "Bora pescar? 🎣", "Peguei um chefe! 👑", "Me espera no Porto! ⚓", "Vem na Ilha no Céu! ☁️", "Olha meu peixe! 🐟", "Me segue! 🏃",
  "Pega-pega?", "Que legal! 🤩", "Bom dia! ☀️", "Boa noite! 🌙", "Socorro! 😱", "Vamos de barco? ⛵",
  "Me espera no barco! 🚤", "Quer trocar peixe? 🔁", "Bora jogar futebol? ⚽", "Olha o meu mundo! 🌍", "Me ajuda? 🙏", "Vem na minha barraca! 🏪",
  "Bora no skate? 🛹", "Sim! 👍", "Não 👎", "Obrigado! 😊", "Desculpa! 😅", "Espera aí! ✋",
];
const chats = () => (G.chat = G.chat || {});
const conversa = c => (chats()[c] = chats()[c] || []);
const naoLidas = c => conversa(c).filter(m => m.ele && !m.lida).length;
const totalNaoLidas = () => amigos().reduce((n, a) => n + naoLidas(a.codigo), 0);
function textoMsg(m) { return m.e ? (emojiInfo(m.e) || {}).e || "" : FRASES[m.f] || ""; }
function guardarMsg(c, m) { const l = conversa(c); l.push(m); if (l.length > 60) l.splice(0, l.length - 60); salvar(); }

/* entrega o que está esperando, quando o amigo está online */
async function entregarPendentes(c) {
  const pend = conversa(c).filter(m => !m.ele && m.pendente); if (!pend.length || AMG.entregando === c) return;
  AMG.entregando = c;
  const ok = await falarComAmigo(c, { t: "msg", itens: pend.map(m => (m.e ? { e: m.e } : { f: m.f })) });
  AMG.entregando = null;
  if (ok) { pend.forEach(m => delete m.pendente); salvar(); reRender(); }
}
async function mandarMsg(c, m) {
  const agora = Date.now();
  if (agora - (AMG.ultimaMsg || 0) < 900) return;   // sem enxurrada
  AMG.ultimaMsg = agora;
  guardarMsg(c, { ...m, em: agora, pendente: true }); reRender();
  await entregarPendentes(c);
}
function recebeMsgs(de, d) {
  if (!ehAmigo(de) || !Array.isArray(d.itens)) return;
  const a = amigos().find(x => x.codigo === de);
  let ultima = "";
  for (const it of d.itens.slice(0, 10)) {
    const m = it && typeof it === "object" ? it : {};
    if (Number.isInteger(m.f) && FRASES[m.f]) { guardarMsg(de, { ele: true, f: m.f, em: Date.now() }); ultima = FRASES[m.f]; }
    else if (typeof m.e === "string" && emojiInfo(m.e)) { guardarMsg(de, { ele: true, e: m.e, em: Date.now() }); ultima = emojiInfo(m.e).e; }
  }
  if (!ultima) return;
  if (G.tela === "conversa" && AMG.com === de && !$("app").hidden) { conversa(de).forEach(x => (x.lida = true)); salvar(); }
  else if (!ON.on) toast(`${a.nome}: ${ultima}`, "Responder", () => abrirConversa(de));
  bip(1046, .06); reRender();
}
function abrirConversa(c) { AMG.com = c; conversa(c).forEach(m => (m.lida = true)); salvar(); ir("conversa"); entregarPendentes(c); }

TELAS.conversa = () => {
  const a = amigos().find(x => x.codigo === AMG.com);
  if (!a) { setTimeout(() => ir("amigos"), 0); return ""; }
  const l = conversa(a.codigo), on = AMG.online[a.codigo];
  const meusEmojis = EMOJIS.filter(e => temEmoji(perfil(), e.k));
  depoisFn = () => { const box = $("cv-msgs"); if (box) box.scrollTop = box.scrollHeight; };
  return `
  <section data-fundo="${fundoAtual()}" class="bgf lobby" aria-label="Conversa com ${esc(a.nome)}">
    <div class="lb-top"><button class="lb-pill" data-a="amigos">← Amigos</button>${on ? `<button class="lb-cont" data-a="chamarAmigo" data-c="${esc(a.codigo)}">Chamar para jogar</button>` : ""}</div>
    <div class="cv-cab">${avatarHTML(a.av, a.nome)}<span class="am-nome"><b>${esc(a.nome)}</b>${on ? `<span class="am-on">● online</span>` : `<span class="am-off">● fora (a mensagem chega quando os dois estiverem online)</span>`}</span></div>
    <div class="cv-msgs" id="cv-msgs" aria-live="polite">${l.length ? l.map(m => `<div class="cv-msg${m.ele ? "" : " eu"}${m.e ? " emo" : ""}">${esc(textoMsg(m))}${m.pendente ? `<i class="cv-esp">esperando</i>` : ""}</div>`).join("")
      : `<p class="dim" style="text-align:center">Nenhuma mensagem ainda. Escolha uma frase embaixo.</p>`}</div>
    <div class="cv-frases" role="group" aria-label="Frases para mandar">${FRASES.map((t, i) => `<button type="button" class="chip" data-a="mandarFrase" data-f="${i}">${esc(t)}</button>`).join("")}</div>
    <div class="a-emo" role="group" aria-label="Emojis para mandar">${meusEmojis.map(e => `<button type="button" data-a="mandarEmojiChat" data-e="${e.k}" aria-label="Mandar ${esc(e.nome)}">${e.e}</button>`).join("")}</div>
    <p class="dim" style="font-size:13px;text-align:center">Mais emojis na Loja. As mensagens ficam só neste celular e no do seu amigo.</p>
  </section>`;
};
Object.assign(acoes, {
  abrirConversa(el) { abrirConversa(el.dataset.c); },
  mandarFrase(el) { const f = +el.dataset.f; if (FRASES[f] && AMG.com) mandarMsg(AMG.com, { f }); },
  mandarEmojiChat(el) { const k = el.dataset.e; if (temEmoji(perfil(), k) && AMG.com) mandarMsg(AMG.com, { e: k }); },
});
TELAS_COM_MUSICA.push("conversa");

/* recebe "msg" e entrega pendentes quando o amigo aparece */
const _amigoRecebe = amigoRecebe;
amigoRecebe = (conn, d) => {
  _amigoRecebe(conn, d);
  const de = limparCodigoAmigo(d && d.de);
  if (!ehAmigo(de)) return;
  if (d.t === "msg") recebeMsgs(de, d);
  if (conversa(de).some(m => m.pendente)) setTimeout(() => entregarPendentes(de), 300);
};
const _verOnline = verQuemEstaOnline;
verQuemEstaOnline = async () => { await _verOnline(); amigos().forEach(a => { if (AMG.online[a.codigo] && conversa(a.codigo).some(m => m.pendente)) entregarPendentes(a.codigo); }); };

/* ================= Partida do Evento (botão Eventos → Centro de Eventos) =================
   Sala de código fixo: todo mundo que toca em "Entrar na partida" cai na mesma sala (quem chega e acha fechada, abre).
   Dentro da partida tem loja (vida extra, escudo, correr rápido e dica de letra), paga com as moedas guardadas.
   Classificação (não zera; vitórias, tempo jogando e moedas gastas na loja do evento): o anfitrião soma no fim
   de cada partida e manda para todos; cada aparelho guarda em G.evRank e junta com o que recebe (o maior número vale).
   A classificação aparece nas placas da Praça Central (semanaEvento, rankAtual e mesclarRank ficam em jogo.html). */
const SALA_EVENTO = "EVENTOS1";
const LOJA_EV = { vida: { ic: "❤️", nome: "Vida extra", preco: 60 }, escudo: { ic: "🛡️", nome: "Escudo", preco: 40 }, rapido: { ic: "⚡", nome: "Correr rápido", preco: 30 }, dica: { ic: "💡", nome: "Dica de letra", preco: 25 } };
const evOn = () => ON.on && (ON.host ? ON.code : ON.codeEntrar) === SALA_EVENTO;
/* loja dentro da partida: o anfitrião confere e aplica; quem é de fora desconta as moedas quando chega o "lojaOk" */
function comprarEvento(p, k) {
  const it = LOJA_EV[k], ph = A.ph || {}; if (!it || !p || !evOn() || A.fim) return;
  const nao = msg => { if (p.remoto) enviar(p.conn, { t: "lojaNao", msg }); else { toast(msg); renderAct(); } };
  if (!p.vivo) return nao("Você já saiu desta partida.");
  if ((p.guardado || 0) < it.preco) return nao("Suas moedas guardadas não dão.");
  p.evComp = p.evComp || {};
  if (k === "vida") { if ((p.evComp.vida || 0) >= 2) return nao("Só dá para comprar 2 vidas por partida."); p.vidas++; }
  if (k === "escudo") { if (p.escudo) return nao("Você já está com escudo."); p.escudo = true; }
  if (k === "rapido") { if (p.rapidoAte > A.t) return nao("Você já está rápido!"); p.rapidoAte = A.t + 10; }
  if (k === "dica") {
    if (ph.k !== "pergunta" || ph.voto || !ph.ordem || ph.ordem[ph.idx] !== p) return nao("A dica só vale na sua vez de chutar.");
    const chave = ph.palavra + "|" + (ph.perg ? ph.perg.i : "");
    if (p.dicaPal === chave) return nao("Você já pegou dica nesta palavra.");
    const l = revelarMaisA(ph); if (!l) return nao("Falta só uma letra: tenta chutar!");
    p.dicaPal = chave; aMsg(`${p.nome} comprou uma dica: tem a letra ${l}!`);
  }
  p.evComp[k] = (p.evComp[k] || 0) + 1; p.evGasto = (p.evGasto || 0) + it.preco;
  p.guardado = Math.round(((p.guardado || 0) - it.preco) * 10) / 10;
  aFx(p.x, p.y - 60, it.ic, "#ffd23f");
  if (p.remoto) enviar(p.conn, { t: "lojaOk", k });
  else { G.banco[p.nome] = Math.round(((G.banco[p.nome] || 0) - it.preco) * 10) / 10; salvarPlacar(); toast(`${it.ic} ${it.nome}!`); bip(990, .08); renderAct(); }
}
// escudo: segura uma bolada
const _atingirEv = atingirA;
atingirA = function (p) {
  if (p && p.escudo) { p.escudo = false; p.flash = .3; if (A.ph && A.ph.atingidos) A.ph.atingidos.add(p); aFx(p.x, p.y - 60, "🛡️", "#7fd0ff"); bip(1200, .12); aMsg(`O escudo de ${p.nome} segurou a bolada!`); return; }
  return _atingirEv(p);
};
// correr rápido: 35% mais rápido por 10 segundos (vale para quem joga no anfitrião e para quem joga de fora)
const _moverEv = moverControlado;
moverControlado = function (p, dt) { return _moverEv(p, p.rapidoAte > A.t ? dt * 1.35 : dt); };
// o estado manda o escudo e o "rápido" para todos verem
const _estadoEv = estadoAtual;
estadoAtual = function () { const s = _estadoEv(); if (evOn()) s.P.forEach((a, i) => { const p = A.P[i]; a.push(p.escudo ? 1 : 0, p.rapidoAte > A.t ? 1 : 0); }); return s; };
const _aplicarEv = aplicarEstado;
aplicarEstado = function (s) { _aplicarEv(s); (s.P || []).forEach((a, i) => { const p = A.P[i]; if (p) { p.escudo = !!a[11]; p.rapido = !!a[12]; } }); };
const _bonecoEv = desenharBoneco2;
desenharBoneco2 = function (c, p, ph) {
  _bonecoEv(c, p, ph);
  if (!ON.on || !p.vivo) return;
  const t = performance.now() / 1000;
  if (p.rapido || p.rapidoAte > A.t) { c.save(); c.strokeStyle = "rgba(255,210,63,.85)"; c.lineWidth = 3; c.lineCap = "round"; for (let i = 0; i < 3; i++) { const yy = p.y - 30 + i * 14, d = 8 + 6 * Math.sin(t * 12 + i); c.beginPath(); c.moveTo(p.x - 26 - d, yy); c.lineTo(p.x - 40 - d, yy); c.stroke(); } c.restore(); }
  if (p.escudo) { c.save(); c.globalAlpha = .9; c.fillStyle = "rgba(127,208,255,.16)"; c.strokeStyle = "rgba(127,208,255,.95)"; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y - 18, 42 + 2 * Math.sin(t * 4), 0, Math.PI * 2); c.fill(); c.stroke(); c.restore(); }
};
// loja no painel de baixo
const _actEv = renderActOnline;
renderActOnline = function () {
  _actEv();
  if (!evOn() || A.fim) return;
  const box = $("a-act"), me = A.P[ON.myIdx], ph = A.ph || {}; if (!box || !me || !me.vivo) return;
  const minhaVez = ph.k === "pergunta" && !ph.voto && !ph.espera && ph.ordem && ph.ordem[ph.idx] === me;
  const saldo = G.banco[ON.host ? perfil() : ON.meuNome] || 0;
  box.insertAdjacentHTML("beforeend", `<div class="ev-loja"><p><b>🛒 Loja do evento</b><span><span class="lb-coin" aria-hidden="true">$</span>${fmtM(saldo)}</span></p><div class="ev-loja-b">${Object.entries(LOJA_EV).filter(([k]) => k !== "dica" || minhaVez).map(([k, it]) => `<button type="button" data-ev="${k}" ${saldo < it.preco ? "disabled" : ""}>${it.ic} ${it.nome}<b>${it.preco}</b></button>`).join("")}</div></div>`);
  box.querySelectorAll("[data-ev]").forEach(b => b.addEventListener("click", () => { b.disabled = true; agir({ t: "lojaEv", k: b.dataset.ev }); }));
};
// fim da partida do evento: o anfitrião soma a classificação e manda para todos
const _comecarEv = comecarOnline;
comecarOnline = function () { _comecarEv(); if (evOn()) A.P.forEach(p => { p.evJog = !!p.humano; p.evGasto = 0; p.escudo = false; p.rapidoAte = 0; }); };
const _fimEv = mostrarFimOnline;
mostrarFimOnline = function () {
  if (ON.host && evOn() && A.fim && !A.fim.evFeito) {
    A.fim.evFeito = true;
    const r = rankAtual(), gan = A.fim.ganhadores || [A.fim.vencedor];
    A.P.filter(p => p.evJog).forEach(p => { const e = r.j[p.nome] || { g: 0, t: 0, v: 0, b: 0 }; r.j[p.nome] = { ...e, v: (e.v || 0) + (gan.includes(p) ? 1 : 0) }; });   // tempo e moedas gastas: cada aparelho soma o seu (em qualquer lugar do jogo)
    salvar(); A.P.forEach(p => { if (p.conn) enviar(p.conn, { t: "rank", r }); });
  }
  return _fimEv();
};
Object.assign(acoes, {
  entrarEvento() { if (ON.conectando) return; ON.codeEntrar = SALA_EVENTO; entrarSala(SALA_EVENTO, perfil()); },
});

/* ================= Boss da Partida do Evento: o boss do jogo todo =================
   A vida é uma só para todo mundo (BOSS_VIDA_GLOBAL, G.bossG em jogo.html). Em cada partida o anfitrião mostra
   o que falta, soma o dano de cada pessoa (palavra certa 25, bola nele 8) e no fim manda para cada um o dano dele
   ("bossDano") e a tabela de todos ("bossG"). Na hora da bola o boss joga bolas do tema em quem corre (com alerta e tremor). */
const BOSS_PALAVRA = 25, BOSS_BOLA = 8, BOSS_RAIO = 90;
function bossDano(v, p) {
  const B = A.boss; if (!B || B.morto) return;
  B.hp = Math.max(0, B.hp - v); B.partida = (B.partida || 0) + v; B.hit = .45;
  if (p && p.evJog) p.bossDano = (p.bossDano || 0) + v;
  aFx(AC, AC - 150, "-" + v, "#ffd23f"); bip(240, .12);
  if (B.hp <= 0) bossDerrotado(p);
}
function enviarBossDanos() {
  const st = bossGlobal(); if (!st || !A.boss) return;
  A.P.filter(p => p.evJog).forEach(p => {
    const d = p.bossDano || 0; p.bossDano = 0;
    if (p.i === ON.myIdx) somarBossDano(perfil(), d, true);
    else { somarBossDano(p.nome, d, false); if (p.remoto && p.conn) enviar(p.conn, { t: "bossDano", d, id: st.id }); }
  });
  const bg = bossGParaEnviar(); A.P.forEach(p => { if (p.conn) enviar(p.conn, { t: "bossG", bg }); });
}
function bossDerrotado(p) {
  const B = A.boss, cfg = BOSSES[B.k], st = bossGlobal(); B.morto = true; if (st) st.fim = true;
  enviarBossDanos();   // cada aparelho dá o prêmio para quem lutou (checarBossGlobal)
  aMsg(`${p ? p.nome + " deu o golpe final! " : ""}Todo mundo junto derrotou o ${cfg.nome}!`);
  if (typeof somEmoji === "function") somEmoji(B.k === "eclipse" ? "eclipse" : "choque");
  if (typeof explosaoEstrelas === "function") explosaoEstrelas();
}
function passoBoss(dt) {
  const B = A.boss, ph = A.ph || {}, cfg = BOSSES[B.k]; B.hit = Math.max(0, B.hit - dt);
  const correndo = () => aVivos().filter(q => q.modo === "fugindo" || q.modo === "voltando");
  for (const b of A.balls) {
    if (b.done || b.t + dt < b.T) continue;
    if (b.boss) {   // bola do boss: acerta quem está correndo perto de onde caiu
      b.done = true; if (ph.k !== "bola") continue;
      let best = null, bd = A_RAIO; for (const q of correndo()) { if (ph.atingidos && ph.atingidos.has(q)) continue; const d = aDist(q, b.to); if (d < bd) { bd = d; best = q; } }
      if (best) { const vivo = best.vidas; atingirA(best); if (best.vidas < vivo && best.vivo && best.vidas > 0) aMsg(`O ${cfg.nome} acertou ${best.nome}! Restam ${best.vidas} vidas.`); }
      else aFx(b.to.x, b.to.y - 20, "errou", "#b8c6da");
    } else if (ph.k === "bola" && !B.morto && aDist(b.to, { x: AC, y: AC }) < BOSS_RAIO && !aCorrendo().some(q => aDist(q, b.to) < A_RAIO)) {   // bola do jogador no boss
      b.done = true; bossDano(BOSS_BOLA, ph.atir);
    }
  }
  B.alerta = false;
  if (B.morto || ph.k !== "bola" || !ph.pronto) return;
  B.cd -= dt;
  const alvos = correndo(); B.alerta = B.cd < 1.1 && alvos.length > 0;
  if (B.cd <= 0 && alvos.length) {
    const alvo = alvos[Math.floor(Math.random() * alvos.length)], to = { x: Math.max(40, Math.min(AW - 40, alvo.x + (Math.random() - .5) * 70)), y: Math.max(40, Math.min(AW - 40, alvo.y + (Math.random() - .5) * 70)) };
    const from = { x: AC, y: AC - 30 }; B.n = (B.n || 0) + 1;
    A.balls.push({ from, to, t: 0, T: Math.max(.6, aDist(from, to) / A_BOLA * 1.25), k: cfg.bolas[B.n % 2], boss: true });
    B.cd = 2.6; tremorBoss();
  }
}
const _passoBoss = passoA;
passoA = function (dt) { if (onHost() && evOn() && A.boss && !A.fim && !A.ov && !(A.ph && A.ph.voto)) passoBoss(dt); return _passoBoss(dt); };
const _chuteBoss = chuteA;
chuteA = function (p, certo, chute, timeout) { if (certo && onHost() && evOn() && A.boss) bossDano(BOSS_PALAVRA, p); return _chuteBoss(p, certo, chute, timeout); };
const _comecarBoss = comecarOnline;
comecarOnline = function () {
  A.boss = null;
  const st = ON.host && ON.code === SALA_EVENTO ? bossGlobal() : null;
  if (st && !st.fim && bossGRestante() > 0) A.boss = { k: st.k, hp: bossGRestante(), max: BOSS_VIDA_GLOBAL, partida: 0, cd: 4, morto: false, hit: 0, n: 0 };
  _comecarBoss();
  if (!ON.on || !evOn() || !A.boss) { A.boss = null; return; }
  A.P.forEach(p => { p.bossDano = 0; });
  setTimeout(() => toast(`${BOSSES[A.boss.k].ic} O ${BOSSES[A.boss.k].nome} apareceu! Ele faz as perguntas e todo mundo do jogo luta junto contra ele.`), 600);
};
/* com o boss vivo, quem pergunta é ele: escolhe uma palavra do tema e todos os jogadores chutam */
function bossPergunta() {
  const cfg = BOSSES[A.boss.k], palavra = aPick(cfg.palavras), letra = aPick([...new Set(palavra.replace(/ /g, ""))]);
  const perg = { i: -1, nome: cfg.nome, boss: true, humano: false, vivo: true, moedas: 0, ganho: 0, x: AC, y: AC - 30, time: null, home: { x: AC, y: AC } };
  const vivos = aVivos(); if (vivos.length < 2) { if (vivos[0]) terminarA(vivos[0]); return; }
  const ini = Math.floor(Math.random() * vivos.length), ordem = vivos.map((_, k) => vivos[(ini + k) % vivos.length]);
  const rev = new Set(); [...palavra].forEach((c, i) => { if (c === letra || c === " ") rev.add(i); });
  A.ph = { k: "pergunta", perg, tema: cfg.tema, palavra, rev, ordem, idx: 0, voltas: 0, votou: false, pensa: 0, prazo: 0, espera: false };
  A.st.palavras++; aEvento("palavra", { perg: perg.nome, tema: cfg.tema, palavra });
  aMsg(`${cfg.ic} O ${cfg.nome} pensou numa palavra. Tema: ${cfg.tema}. Todo mundo chuta!`);
  prepararVez();
}
const _novaPalavraBoss = novaPalavraA;
novaPalavraA = function (perg) { if (onHost() && evOn() && A.boss && !A.boss.morto) return bossPergunta(); return _novaPalavraBoss(perg); };
const _fimRodadaBoss = fimRodadaA;
fimRodadaA = function (forcado) { _fimRodadaBoss(forcado); if (onHost() && evOn() && A.boss && !A.boss.morto) { const t = ($("a-sub") || {}).textContent || "", k = t.lastIndexOf(")."); aMsg((k >= 0 ? t.slice(0, k + 2) : "") + ` O ${BOSSES[A.boss.k].nome} vai perguntar de novo.`); } };
const _fimBoss = mostrarFimOnline;
mostrarFimOnline = function () { if (ON.host && A.boss && !A.fim.bossFeito) { A.fim.bossFeito = true; enviarBossDanos(); } return _fimBoss(); };
const _estadoBoss = estadoAtual;
estadoAtual = function () { const s = _estadoBoss(); const B = A.boss; s.bo = B ? [B.k, Math.round(B.hp), B.max, B.morto ? 1 : 0, +B.hit.toFixed(2), Math.round(B.partida || 0), B.alerta ? 1 : 0, B.n || 0] : null; return s; };
const _aplicarBoss = aplicarEstado;
aplicarEstado = function (s) {
  _aplicarBoss(s);
  if (Array.isArray(s.bo) && BOSSES[s.bo[0]]) {
    const era = A.boss, n = +s.bo[7] || 0;
    A.boss = { k: s.bo[0], hp: +s.bo[1] || 0, max: Math.max(1, +s.bo[2] || 1), morto: !!s.bo[3], hit: +s.bo[4] || 0, partida: +s.bo[5] || 0, alerta: !!s.bo[6], n, tm: era && era.tm, tm3: era && era.tm3 };
    if (!era) setTimeout(() => toast(`${BOSSES[A.boss.k].ic} O ${BOSSES[A.boss.k].nome} apareceu! Ele faz as perguntas e todo mundo do jogo luta junto contra ele.`), 300);
    else if (n > (era.n || 0)) tremorBoss();
  } else A.boss = null;
};
const _limparBoss = limparOnline; limparOnline = function () { A.boss = null; return _limparBoss(); };
const _voltarBoss = voltarEsperando; voltarEsperando = function () { A.boss = null; return _voltarBoss(); };

/* ================= Praça Central: ver os amigos andando (só no site) =================
   O primeiro que entra na praça vira o "dono" (PeerJS com o id fixo PRACA_ID) e repassa a posição de todos.
   Os outros se ligam nele. Se o dono sai, quem sobrou se reconecta e alguém vira o novo dono.
   Vai pela rede: apelido, skin, pet, selo, personagem, moedas, posição e a classificação da semana. */
const PRACA_ID = PREFIXO + "praca-v1";
const PR = { peer: null, dono: false, conns: new Map(), hostConn: null, prox: 1, meuId: "", info: null, t: 0, tRank: 0, tentando: null, saindo: false };
function prInfoLimpa(d) {
  if (!d || typeof d !== "object") return null;
  const nome = nomeLimpo(d.nome) || "Amigo";
  return { nome, skin: skinInfo(String(d.skin || "")).k, pet: d.pet && petInfo(String(d.pet)) ? String(d.pet) : null, ficha: d.ficha ? limparFicha(d.ficha) : null,
    selo: [1, 2, 3].includes(d.selo) ? d.selo : 0, moedas: Math.max(0, Math.min(1e7, Math.round(+d.moedas || 0))), cor: A_CORES[0], pele: A_PELE[0] };
}
function prPos(x, z, r, y, e) {
  PR.t += 1;
  const num = v => Math.round((+v || 0) * 100) / 100;
  if (PR.dono) return;   // o dono manda a posição dele junto com a de todos (prTick)
  if (PR.hostConn && PR.ultimoPs && Date.now() - PR.ultimoPs > 6000) { PR.ultimoPs = 0; prReconectar(); return; }   // o dono sumiu sem avisar
  if (PR.t % 6 === 0 && PR.hostConn) enviar(PR.hostConn, { t: "p", x: num(x), z: num(z), r: num(r), y: num(y), e: (+e || 0) & 127 });
}
function prTick() {
  if (!PR.dono || !PRACA.on) return;
  const eu = PRACA.eu, num = v => Math.round((+v || 0) * 100) / 100, l = [["h", num(eu.x), num(eu.z), num(eu.r), num(eu.y), efeitosPraca()]];
  for (const [id, c] of PR.conns) if (c.pos) l.push([id, ...c.pos]);
  for (const c of PR.conns.values()) enviar(c.conn, { t: "ps", l });
  if (Date.now() - PR.tRank > 4000) { PR.tRank = Date.now(); for (const c of PR.conns.values()) enviar(c.conn, { t: "rk", r: rankAtual(), m: moedasPraca(), bg: bossGParaEnviar() }); }
}
function prInfos() { const l = { h: PR.info }; for (const [id, c] of PR.conns) if (c.info) l[id] = c.info; return l; }
function prMandarInfos() { const l = prInfos(); for (const c of PR.conns.values()) enviar(c.conn, { t: "infos", l }); }
function prVirarDono() {
  const peer = new Peer(PRACA_ID, { debug: 0 }); PR.peer = peer;
  peer.on("open", () => { PR.dono = true; PR.meuId = "h"; prContar(); clearInterval(PR.timer); PR.timer = setInterval(prTick, 120); });
  peer.on("error", e => { if (!PRACA.on || PR.peer !== peer) return; if (e.type === "unavailable-id") { try { peer.destroy(); } catch {} prReconectar(); } });
  peer.on("connection", conn => {
    conn.on("data", d => prDonoRecebe(conn, d));
    const sai = () => { for (const [id, c] of PR.conns) if (c.conn === conn) { PR.conns.delete(id); pracaTirar(id); for (const o of PR.conns.values()) enviar(o.conn, { t: "sai", id }); } prContar(); };
    conn.on("close", sai); conn.on("error", sai);
  });
}
function prDonoRecebe(conn, d) {
  if (!d || typeof d !== "object") return;
  let id = null; for (const [k, c] of PR.conns) if (c.conn === conn) id = k;
  if (d.t === "ola") {
    if (!id) { if (PR.conns.size >= 19) { enviar(conn, { t: "cheia" }); return; } id = "c" + (PR.prox++); PR.conns.set(id, { conn, info: null, pos: null }); }
    const c = PR.conns.get(id); c.info = prInfoLimpa(d.info); mesclarRank(d.r, d.m); mesclarBossG(d.bg);
    enviar(conn, { t: "bem", id }); pracaOutro(id, c.info); prMandarInfos(); prContar();
    enviar(conn, { t: "rk", r: rankAtual(), m: moedasPraca(), bg: bossGParaEnviar() });
    return;
  }
  if (!id) return;
  const c = PR.conns.get(id);
  if (d.t === "p") { const n = v => Math.max(-310, Math.min(310, +v || 0)); c.pos = [n(d.x), n(d.z), +d.r || 0, Math.max(-70, Math.min(60, +d.y || 0)), (+d.e || 0) & 127]; pracaPos(id, ...c.pos); }
  else if (d.t === "info") { c.info = prInfoLimpa(d.info); pracaOutro(id, c.info); prMandarInfos(); }
  else if (d.t === "rk") { mesclarRank(d.r, d.m); mesclarBossG(d.bg); }
  else if (d.t === "pg") {   // pega-pega: quem pegou manda para o dono, que avisa todo mundo
    const para = String(d.para || ""), de = c.info ? c.info.nome : "Alguém", pn = para === "h" ? PR.info.nome : (PR.conns.get(para) || {}).info ? PR.conns.get(para).info.nome : "";
    pracaPegaRecebe(de, para === "h", pn); for (const o of PR.conns.values()) enviar(o.conn, { t: "pg", para, dn: de, pn });
  }
  else if (d.t === "portal" && c.info) { toast(`${c.info.nome} entrou na Partida do Evento! Vá até a porta para jogar junto.`); for (const [k, o] of PR.conns) if (k !== id) enviar(o.conn, { t: "portal", nome: c.info.nome }); }
}
function prEntrar() {
  const peer = new Peer({ debug: 0 }); PR.peer = peer;
  peer.on("open", () => {
    const conn = peer.connect(PRACA_ID, { reliable: true, serialization: "json" }); PR.hostConn = conn;
    conn.on("open", () => { enviar(conn, { t: "ola", info: PR.info, r: rankAtual(), m: moedasPraca(), bg: bossGParaEnviar() }); });
    conn.on("data", d => prMembroRecebe(d));
    conn.on("close", () => { if (PR.peer === peer && PRACA.on && !PR.saindo) prReconectar(); });
  });
  peer.on("error", e => {
    if (!PRACA.on || PR.peer !== peer) return;
    if (e.type === "peer-unavailable") { try { peer.destroy(); } catch {} prVirarDono(); return; }   // ninguém na praça: você é o dono
    prReconectar();
  });
}
function prMembroRecebe(d) {
  if (!d || typeof d !== "object") return;
  if (d.t !== "cheia") PR.ultimoPs = Date.now();
  if (d.t === "bem") { PR.meuId = String(d.id); prContar(); }
  else if (d.t === "infos" && d.l && typeof d.l === "object") {
    const ids = Object.keys(d.l).filter(id => id !== PR.meuId).slice(0, 20);
    for (const id of ids) pracaOutro(id, prInfoLimpa(d.l[id]));
    for (const id of [...PRACA.outros.keys()]) if (!ids.includes(id)) pracaTirar(id);
    prContar();
  }
  else if (d.t === "ps" && Array.isArray(d.l)) for (const a of d.l.slice(0, 20)) { if (!Array.isArray(a) || a[0] === PR.meuId) continue; const n = v => Math.max(-310, Math.min(310, +v || 0)); pracaPos(String(a[0]), n(a[1]), n(a[2]), +a[3] || 0, Math.max(-70, Math.min(60, +a[4] || 0)), (+a[5] || 0) & 127); }
  else if (d.t === "sai") { pracaTirar(String(d.id)); prContar(); }
  else if (d.t === "rk") { mesclarRank(d.r, d.m); mesclarBossG(d.bg); }
  else if (d.t === "portal") toast(`${nomeLimpo(d.nome)} entrou na Partida do Evento! Vá até a porta para jogar junto.`);
  else if (d.t === "pg") { const para = String(d.para || ""); if (nomeLimpo(d.dn) !== nomeLimpo(PR.info && PR.info.nome) || para === PR.meuId) pracaPegaRecebe(nomeLimpo(d.dn), para === PR.meuId, nomeLimpo(d.pn)); }
  else if (d.t === "cheia") toast("A praça está cheia agora. Você está passeando sozinho.");
}
function prReconectar() {
  clearTimeout(PR.tentando); clearInterval(PR.timer);
  try { if (PR.peer) PR.peer.destroy(); } catch {}
  PR.peer = null; PR.hostConn = null; PR.dono = false; PR.conns.clear(); pracaTirarTodos(); prContar();
  PR.tentando = setTimeout(() => { if (PRACA.on) prEntrar(); }, 400 + Math.random() * 1400);
}
function prContar() { const g = $("pr-gente"); if (g) g.textContent = PRACA.rede.contar(); }
PRACA.rede = {
  pos: prPos,
  info(i) { PR.info = prInfoLimpa(i); if (PR.dono) { prMandarInfos(); } else if (PR.hostConn) enviar(PR.hostConn, { t: "info", info: PR.info }); },
  portal() { if (PR.dono) { for (const c of PR.conns.values()) enviar(c.conn, { t: "portal", nome: PR.info.nome }); } else if (PR.hostConn) enviar(PR.hostConn, { t: "portal" }); },
  pega(id) {   // eu peguei alguém (id dele na praça)
    if (PR.dono) { const c = PR.conns.get(id), pn = c && c.info ? c.info.nome : ""; for (const o of PR.conns.values()) enviar(o.conn, { t: "pg", para: id, dn: PR.info.nome, pn }); }
    else if (PR.hostConn) enviar(PR.hostConn, { t: "pg", para: id });
  },
  contar() { const n = 1 + PRACA.outros.size; return n === 1 ? "👤 Só você aqui" : `👥 ${n} na praça`; },
};
PRACA.conectar = info => {
  if (typeof Peer === "undefined") { const g = $("pr-gente"); if (g) g.textContent = "👤 Sem internet: só você"; return; }
  PR.saindo = false; PR.info = prInfoLimpa(info); anotarMoedas(PR.info.nome, PR.info.moedas); PR.prox = 1; prEntrar();
};
PRACA.desconectar = () => {
  PR.saindo = true; clearTimeout(PR.tentando); clearInterval(PR.timer); PR.ultimoPs = 0;
  try { if (PR.hostConn) PR.hostConn.close(); } catch {}
  for (const c of PR.conns.values()) { try { c.conn.close(); } catch {} }   // avisa quem ficou, para alguém virar o novo dono
  try { if (PR.peer) PR.peer.destroy(); } catch {}
  PR.peer = null; PR.hostConn = null; PR.dono = false; PR.conns.clear();
};

/* telas de sala sem conexão (o jogo foi fechado no meio): volta para a tela inicial em vez de ficar numa sala que não existe mais */
["salaHost", "esperando", "criandoSala"].forEach(k => { const t = TELAS[k]; if (t) TELAS[k] = () => { if (ON.peer) return t(); G.tela = "lobby"; salvar(); return TELAS.lobby(); }; });
if (["salaHost", "esperando", "criandoSala", "praca"].includes(G.tela) && !ON.peer) { G.tela = "lobby"; salvar(); render(); }

/* ===================== Mini jogos online (Futebol e Basquete) =====================
   Quem cria a sala vira o anfitrião: PeerJS com id PREFIXO + "esp-" + código de 4 letras.
   Ele roda a simulação (espPasso, em fonte/jogo.html) e manda o estado ~15 vezes por segundo ("es").
   Os amigos mandam só o controle ("ei": direção; "ea": chute/passe). Vai pela rede só apelido e aparência. */
const ESP_PREF = PREFIXO + "esp-";
const espOnline = { peer: null, host: false, code: "", conns: new Map(), hostConn: null, lista: [], prox: 1, tEnvio: 0, alvo: null, tInp: 0, ultInp: "" };
const espR = v => Math.round(v * 10) / 10;
function espLinkSala(code) { return location.origin + location.pathname + "?esporte=" + code; }
function espLimparRede() {
  const o = espOnline; try { if (o.peer) o.peer.destroy(); } catch {}
  o.peer = null; o.host = false; o.conns.clear(); o.hostConn = null; o.lista = []; o.alvo = null; clearTimeout(o.tEntrar);
}
function espMandarTodos(msg) { for (const c of espOnline.conns.values()) enviar(c.conn, msg); }
function espMandarLista() { const o = espOnline; espMandarTodos({ t: "elista", lista: o.lista.map(x => x.nome), tipo: ESP.tipo, tam: ESP.tam, rk: rankAtual(), mo: moedasPraca() }); if (G.tela === "espSala") render(); }
acoes.espCriarSala = (el, tent = 0) => {
  espLimparRede(); const o = espOnline, code = gerarCodigo(), nome = perfil();
  o.host = true; o.code = code; o.lista = [{ id: "h", nome, info: espInfoJogador(nome) }];
  const peer = new Peer(ESP_PREF + code, { debug: 0 }); o.peer = peer;
  peer.on("open", () => { if (o.peer === peer) ir("espSala"); });
  peer.on("error", e => { if (o.peer !== peer) return; if (e.type === "unavailable-id" && tent < 3) return acoes.espCriarSala(null, tent + 1); toast("Não deu para abrir a sala. Confira a internet."); espLimparRede(); });
  peer.on("connection", conn => {
    conn.on("data", d => espHostRecebe(conn, d));
    const sai = () => espHostSaiu(conn); conn.on("close", sai); conn.on("error", sai);
  });
  toast("Abrindo a sala…");
};
function espHostRecebe(conn, d) {
  const o = espOnline; if (!d || typeof d !== "object") return;
  let id = null; for (const [k, c] of o.conns) if (c.conn === conn) id = k;
  if (d.t === "eola") {
    if (id) return;
    mesclarRank(d.rk, d.mo);   // a classificação vai junto
    if (ESP.E && !ESP.E.fim) { enviar(conn, { t: "enao", motivo: "A partida já começou. Espere acabar e entre de novo." }); return; }
    if (o.lista.length >= 6) { enviar(conn, { t: "enao", motivo: "A sala está cheia (máximo 6 pessoas)." }); return; }
    const inf = d.info || {}, nome = String(inf.nome || "Amigo").replace(/[<>]/g, "").slice(0, 20).trim() || "Amigo";
    id = "c" + o.prox++; o.conns.set(id, { conn });
    const info = { nome, pod: ESP_PODERES[inf.pod] ? inf.pod : null, skin: String(inf.skin || "classico").slice(0, 30), pet: null, ficha: typeof limparFicha === "function" && inf.ficha ? limparFicha(inf.ficha) : null, selo: [1, 2, 3].includes(inf.selo) ? inf.selo : 0, posF: ESP_POS.futebol[inf.posF] ? inf.posF : null, posB: ESP_POS.basquete[inf.posB] ? inf.posB : null };
    o.lista.push({ id, nome, info }); espMandarLista(); bip(880, .08);
    return;
  }
  if (!id || !ESP.E) return;
  const p = ESP.E.P.find(x => x.id === id); if (!p) return;
  if (d.t === "ei") p.inp = { x: espClamp(+d.x || 0, -1, 1), y: espClamp(+d.y || 0, -1, 1) };
  if (d.t === "ea" && (d.a === "chute" || d.a === "chuteAlto" || d.a === "passe" || d.a === "poder")) p.acao = d.a;
}
function espHostSaiu(conn) {
  const o = espOnline; let id = null; for (const [k, c] of o.conns) if (c.conn === conn) id = k; if (!id) return;
  o.conns.delete(id); o.lista = o.lista.filter(x => x.id !== id);
  const p = ESP.E && ESP.E.P.find(x => x.id === id); if (p) { p.virouRobo = true; toast(p.nome + " saiu. Um robô assume."); }
  espMandarLista();
}
acoes.espTipoSala = el => { ESP.tipo = G.espTipo = el.dataset.k; salvar(); espMandarLista(); };
acoes.espTamSala = el => { ESP.tam = G.espTam = +el.dataset.n; salvar(); espMandarLista(); };
acoes.espComecarOnline = () => {
  const o = espOnline; if (!o.host) return;
  const tam = Math.max(ESP.tam, Math.ceil(o.lista.length / 2));
  const E = espNovaPartida(ESP.tipo, o.lista.map(x => ({ nome: x.nome, id: x.id, info: x.info })), tam);
  const P = E.P.map(p => ({ nome: p.nome, time: p.time, skin: p.skin, cor: p.cor, pele: p.pele, ficha: p.ficha || null, humano: p.humano, selo: p.selo || 0, pod: p.pod || null, pos: p.pos || null }));
  for (const [id, c] of o.conns) enviar(c.conn, { t: "einicio", tipo: E.tipo, tam, P, eu: E.P.findIndex(p => p.id === id) });
  espComecar(E, E.P.findIndex(p => p.id === "h"), {
    enviar(dt) { o.tEnvio -= dt; if (o.tEnvio > 0 && !(E.fim && !o.fimMandado)) return; o.tEnvio = .066; if (E.fim) o.fimMandado = true;
      const b = E.b; espMandarTodos({ t: "es", p: E.P.map(p => [espR(p.x), espR(p.y), Math.round(p.dir * 100) / 100, Math.round(p.passo), p.flash > 0 ? 1 : 0, p.gols, espEfeitos(p), Math.ceil(p.podCd || 0)]),
        b: [espR(b.x), espR(b.y), espR(b.z), b.dono, espR(b.h3 || 0), b.fogo > 0 ? 1 : 0], fx: (E.fxPod || []).filter(f => !f.env && (f.env = true)).map(f => [f.k, espR(f.x), espR(f.y)]), mu: (E.muros || []).map(m => m.time), cl: (E.clones || []).map(c => [c.dono, espR(c.x), espR(c.y), Math.round((c.dir || 0) * 100) / 100]), pl: E.placar, tm: espR(E.t), msg: E.msg || "", fim: E.fim || null }); },
    denovo() { o.fimMandado = false; acoes.espComecarOnline(); },
    sair() { espMandarTodos({ t: "efechou" }); setTimeout(espLimparRede, 200); }
  });
  o.fimMandado = false;
};
/* ---------- amigo: entrar numa sala ---------- */
acoes.espEntrarForm = () => { const c = ($("es-code") || {}).value || ""; espEntrarSala(c); };
function espEntrarSala(codigo) {
  const code = String(codigo || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
  if (code.length !== 4) { toast("O código da sala tem 4 letras"); return; }
  espLimparRede(); const o = espOnline; o.code = code; ESP.codeEntrar = code;
  const peer = new Peer({ debug: 0 }); o.peer = peer; toast("Procurando a sala " + code + "…");
  o.tEntrar = setTimeout(() => { if (o.peer === peer && !o.entrou) { toast("Não achei a sala " + code + ". Confira o código."); espLimparRede(); } }, 15000);
  o.entrou = false;
  peer.on("open", () => {
    const conn = peer.connect(ESP_PREF + code, { reliable: true }); o.hostConn = conn;
    conn.on("open", () => { o.entrou = true; clearTimeout(o.tEntrar); enviar(conn, { t: "eola", info: espInfoJogador(perfil()), rk: rankAtual(), mo: moedasPraca() }); });
    conn.on("data", espCliRecebe);
    const caiu = () => { if (o.hostConn !== conn) return; toast("A sala fechou."); const jogando = ESP.E; espLimparRede(); if (jogando) espSair(true); else if (G.tela === "espSala") ir("esportes"); };
    conn.on("close", caiu); conn.on("error", caiu);
  });
  peer.on("error", e => { if (o.peer !== peer) return; if (e.type === "peer-unavailable") toast("Não achei a sala " + code + ". Confira o código."); else toast("Sem conexão com o servidor. Confira a internet."); espLimparRede(); });
}
function espCliRecebe(d) {
  const o = espOnline; if (!d || typeof d !== "object") return;
  if (d.t === "enao") { toast(d.motivo || "Não deu para entrar."); espLimparRede(); return; }
  if (d.t === "elista") { if (d.rk) mesclarRank(d.rk, d.mo); o.lista = (d.lista || []).slice(0, 6).map(n => ({ nome: String(n).slice(0, 20) })); if (ESP_TIPOS[d.tipo]) ESP.tipo = d.tipo; if ([1, 2, 3].includes(d.tam)) ESP.tam = d.tam; if (!ESP.E) { if (G.tela !== "espSala") ir("espSala"); else render(); } return; }
  if (d.t === "efechou") { toast("Quem abriu a sala saiu."); const jogando = ESP.E; espLimparRede(); if (jogando) espSair(true); else ir("esportes"); return; }
  if (d.t === "einicio" && ESP_TIPOS[d.tipo] && Array.isArray(d.P)) {
    espTamanhoCampo(d.tipo);
    const P = d.P.slice(0, 6).map((x, i) => { const p = { i, nome: String(x.nome || "").slice(0, 20), humano: !!x.humano, time: x.time ? 1 : 0, cor: String(x.cor || "#2f80ed").slice(0, 9), pele: String(x.pele || A_PELE[0]).slice(0, 9),
      pod: ESP_PODERES[x.pod] ? x.pod : null, skin: SKINS.some(s => s.k === x.skin) ? x.skin : "classico", selo: [1, 2, 3].includes(x.selo) ? x.selo : 0, pos: ESP_POS[d.tipo][x.pos] ? x.pos : null, vidas: 0, x: ESP_W / 2, y: ESP_H / 2, dir: 0, passo: 0, flash: 0, gols: 0, vx: 0, vy: 0 };
      if (x.ficha && typeof limparFicha === "function") p.ficha = limparFicha(x.ficha); return p; });
    const E = { tipo: d.tipo, tam: d.tam, t: ESP_TEMPO, placar: [0, 0], P, b: { x: ESP_W / 2, y: ESP_H / 2, z: 0, dono: -1 }, msg: "", fim: null };
    o.alvo = null;
    espComecar(E, Math.max(0, +d.eu || 0), {
      cliente: true,
      passo(dt, inp) {
        o.tInp -= dt; const k = (Math.round(inp.x * 20) / 20) + "," + (Math.round(inp.y * 20) / 20);
        if (o.tInp <= 0 || (k !== o.ultInp && o.tInp < .04)) { o.tInp = k !== o.ultInp ? .066 : .25; o.ultInp = k; enviar(o.hostConn, { t: "ei", x: Math.round(inp.x * 100) / 100, y: Math.round(inp.y * 100) / 100 }); }
        if (E.fxPod) E.fxPod = E.fxPod.filter(f => (f.t -= dt) > 0);
        const a = o.alvo; if (!a) return; const kk = 1 - Math.exp(-dt * 14);
        E.P.forEach((p, i) => { const q = a.p[i]; if (!q) return; p.x += (q[0] - p.x) * kk; p.y += (q[1] - p.y) * kk; p.dir = q[2]; p.passo = q[3]; p.flash = q[4] ? 1 : 0; p.gols = q[5] || 0; p.turbo = q[6] & 1 ? 1 : 0; p.gelo = q[6] & 2 ? 1 : 0; p.fogo = q[6] & 4 ? 1 : 0; p.ima = q[6] & 8 ? 1 : 0; p.fant = q[6] & 16 ? 1 : 0; p.pulo = q[6] & 32 ? 1 : 0; p.defesa = q[6] & 64 ? 1 : 0; p.podCd = q[7] || 0; });
        E.muros = (a.mu || []).map(time => ({ time, t: 1 })); E.clones = (a.cl || []).map(c => { const v = (E.clones || []).find(x => x.dono === c[0]); return { dono: c[0], x: v ? v.x + (c[1] - v.x) * kk : c[1], y: v ? v.y + (c[2] - v.y) * kk : c[2], dir: c[3], passo: v ? (v.passo || 0) + Math.hypot(c[1] - v.x, c[2] - v.y) * 1.6 : 0, t: 1 }; });
        E.b.x += (a.b[0] - E.b.x) * kk; E.b.y += (a.b[1] - E.b.y) * kk; E.b.z += (a.b[2] - E.b.z) * kk; E.b.h3 = (E.b.h3 || 0) + (a.b[4] - (E.b.h3 || 0)) * kk; E.b.dono = a.b[3]; E.b.fogo = a.b[5] ? 1 : 0;
      },
      acao(x) { enviar(o.hostConn, { t: "ea", a: x }); },
      sair() { espLimparRede(); }
    });
    return;
  }
  if (d.t === "es" && ESP.E && Array.isArray(d.p) && Array.isArray(d.b)) {
    const E = ESP.E, num = v => espClamp(+v || 0, -50, ESP_H + 50);
    o.alvo = { p: d.p.slice(0, 6).map(q => [num(q[0]), num(q[1]), +q[2] || 0, +q[3] || 0, q[4] ? 1 : 0, Math.max(0, Math.min(99, +q[5] || 0)), (+q[6] || 0) & 127, Math.max(0, Math.min(99, +q[7] || 0))]), b: [num(d.b[0]), num(d.b[1]), espClamp(+d.b[2] || 0, 0, 400), Number.isInteger(d.b[3]) ? d.b[3] : -1, espClamp(+d.b[4] || 0, 0, 400), d.b[5] ? 1 : 0], mu: Array.isArray(d.mu) ? d.mu.slice(0, 2).filter(x => x === 0 || x === 1) : [], cl: Array.isArray(d.cl) ? d.cl.slice(0, 6).filter(c => Array.isArray(c) && Number.isInteger(c[0]) && c[0] >= 0 && c[0] < 6).map(c => [c[0], num(c[1]), num(c[2]), +c[3] || 0]) : [] };
    if (Array.isArray(d.fx)) E.fxPod = (E.fxPod || []).filter(f => (f.t || 0) > 0).concat(d.fx.slice(0, 6).filter(f => Array.isArray(f) && ESP_PODERES[f[0]]).map(f => ({ k: f[0], x: num(f[1]), y: num(f[2]), t: .8 })));
    if (Array.isArray(d.pl)) E.placar = [Math.max(0, +d.pl[0] || 0), Math.max(0, +d.pl[1] || 0)];
    E.t = espClamp(+d.tm || 0, 0, ESP_TEMPO); E.msg = String(d.msg || "").slice(0, 40);
    if (d.fim && !E.fim) { E.fim = { placar: E.placar.slice(), vence: [0, 1, -1].includes(d.fim.vence) ? d.fim.vence : -1 }; E.P.forEach((p, i) => { const q = o.alvo.p[i]; if (q) p.gols = q[5]; }); }
  }
}
/* ---------- a sala de espera ---------- */
TELAS.espSala = () => {
  const o = espOnline;
  if (!o.peer) { G.tela = "esportes"; salvar(); return TELAS.esportes(); }
  const t = ESP_TIPOS[ESP.tipo], tam = Math.max(ESP.tam, Math.ceil(o.lista.length / 2));
  const jog = o.lista.map((x, k) => `<span class="chip" style="border-color:${ESP_TIMES[k % 2].cor}">${esc(x.nome)}${x.nome === perfil() ? " (você)" : ""}</span>`).join("");
  return `
  <section data-fundo="${fundoAtual()}" class="bgf lobby" aria-label="Sala do mini jogo">
    <div class="lb-top"><button class="lb-pill" data-a="espSairSala">← Sair</button><span class="lb-pill">${t.ic} ${t.nome}</span></div>
    <h1 class="lb-title" style="font-size:30px">Sala ${esc(o.code)}</h1>
    <div class="card" style="background:rgba(11,27,51,.6);text-align:center">
      ${o.host ? `<p>Seus amigos entram em <b>⚽ Mini jogos</b> e digitam o código:</p><p class="word">${esc(o.code)}</p><p class="url">${esc(espLinkSala(o.code))}</p>` : `<p>Você entrou na sala <b>${esc(o.code)}</b>.</p>`}
      <h3>Jogadores (${o.lista.length})</h3><div class="chips" style="justify-content:center">${jog}</div>
      <p class="dim" style="font-size:14px">${tam} x ${tam}. ${o.lista.length < tam * 2 ? "Robôs completam os times." : ""} Os times são sorteados na hora.</p>
      ${o.host ? `<div class="chips" style="justify-content:center">${Object.keys(ESP_TIPOS).map(k => `<button type="button" class="chip pick" data-a="espTipoSala" data-k="${k}" aria-pressed="${ESP.tipo === k}">${ESP_TIPOS[k].ic} ${ESP_TIPOS[k].nome}</button>`).join("")}</div>
        <div class="chips" style="justify-content:center">${[1, 2, 3].map(n => `<button type="button" class="chip pick" data-a="espTamSala" data-n="${n}" aria-pressed="${ESP.tam === n}">${n} x ${n}</button>`).join("")}</div>
        <button class="lb-jogar" data-a="espComecarOnline">Começar</button>` : `<p><b>Esperando quem abriu a sala começar…</b></p>`}
    </div>
  </section>`;
};
acoes.espSairSala = () => { if (espOnline.host) espMandarTodos({ t: "efechou" }); setTimeout(espLimparRede, 150); ir("esportes"); };
// link ?esporte=CÓDIGO: abre os mini jogos e entra na sala
(() => { const q = new URLSearchParams(location.search).get("esporte"); if (!q) return; ESP.codeEntrar = q.toUpperCase().slice(0, 4); G.tela = "esportes"; salvar(); setTimeout(() => espEntrarSala(q), 400); })();
if (G.tela === "espSala" && !espOnline.peer) { G.tela = "esportes"; salvar(); }

/* ===================== Ranking online (pedido do Andre: aparecer qualquer pessoa na classificação) =====================
   Lista igual para todo mundo, guardada num Realtime Database do Firebase (conta gratuita do pai). Vai só apelido e números.
   Enquanto RANK_ONLINE estiver vazio fica desligado e a classificação continua passando de celular em celular.
   As regras do banco (ferramentas/ranking-online/regras.json) só deixam os números subirem, nunca apagar nem diminuir. */
const RANK_ONLINE = "";
const RK = { ultimo: {}, rodando: false };
const rankChave = n => nomeLimpo(n).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9_-]/g, "_").slice(0, 24);
function rankOnlineLigado() { return /^https:\/\/[a-z0-9-]+(-default-rtdb)?\.([a-z0-9-]+\.)?firebase(io\.com|database\.app)\/?$/.test(RANK_ONLINE) || /^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev\/?$/.test(RANK_ONLINE); }   // Firebase ou o Worker do Cloudflare (ferramentas/ranking-online/worker.js)
async function rankOnlineSincronizar() {
  if (!rankOnlineLigado() || RK.rodando || (typeof navigator !== "undefined" && navigator.onLine === false)) return;
  RK.rodando = true; const base = RANK_ONLINE.replace(/\/$/, "");
  try {
    // 1) baixa a lista de todo mundo e junta com a deste celular (o maior número vale)
    const r = await fetch(base + "/rank.json", { cache: "no-store" });
    if (r.ok) { const d = await r.json() || {}, j = {}, m = {};
      for (const e of Object.values(d).slice(0, 400)) { if (!e || typeof e.n !== "string") continue; j[e.n] = { g: e.g, t: e.t, v: e.v, b: e.b }; if (e.m) m[e.n] = { m: e.m, em: e.em }; }
      mesclarRank({ sem: "sempre", j }, { j: m }); RK.ok = Date.now(); }
    // 2) manda os perfis deste celular (só quando mudou)
    const meu = rankAtual(), num = x => Math.max(0, Math.min(1e7, Math.round(+x || 0)));
    for (const nome of jogadoresDoAparelho()) {
      const n = nomeLimpo(nome), k = rankChave(n); if (!n || !k || /^Robô/.test(n)) continue;
      const e = meu.j[n] || {}, corpo = { n, g: num(e.g), t: num(e.t), v: num(e.v), b: num(e.b), m: num(G.banco && G.banco[nome]) };
      if (!corpo.g && !corpo.t && !corpo.v && !corpo.b) continue;
      const ch = JSON.stringify(corpo); if (RK.ultimo[k] === ch) continue;
      const w = await fetch(base + "/rank/" + k + ".json", { method: "PUT", body: JSON.stringify({ ...corpo, em: Date.now() }) });
      if (w.ok) RK.ultimo[k] = ch;
    }
  } catch {}
  RK.rodando = false;
}
if (rankOnlineLigado()) { setTimeout(rankOnlineSincronizar, 3000); setInterval(rankOnlineSincronizar, 60000); }

/* ===================== Mundos dos amigos (Criar Mundo) =====================
   Mandar um mundo para um amigo (pelo código de amigo) e pagar o criador quando alguém compra na loja do mundo dele.
   Fica esperando no aparelho (G.mundoPend, G.pagPend) até os dois estarem online; quem recebe confere tudo (limparMundo) e não conta duas vezes (G.pagRecebidos). */
function mandarMundoAmigo(codigo, m) {
  G.mundoPend = (G.mundoPend || []).filter(x => !(x.para === codigo && x.id === m.id));
  G.mundoPend.push({ para: codigo, id: m.id }); salvar(); toast("📤 Mandando… chega quando o amigo estiver online."); entregarMundos();
}
function pagarCriador(m, k, v) {
  if (!m.autor || !m.autor.codigo) return;
  G.pagPend = G.pagPend || []; G.pagPend.push({ para: m.autor.codigo, id: meuCodigoAmigo() + "-" + Date.now().toString(36), v, k, mundo: m.id }); salvar(); entregarMundos();
}
async function entregarMundos() {
  if (AMG.entregandoMundos || !AMG.peer || !AMG.peer.open) return; AMG.entregandoMundos = true;
  try {
    for (const p of [...(G.mundoPend || [])]) { const m = mundosDe(perfil()).find(x => x.id === p.id); if (!m) { G.mundoPend = G.mundoPend.filter(x => x !== p); continue; }
      const env = { id: m.id, nome: m.nome, b: m.b, f: m.f || [], modo: m.modo, tempo: m.tempo, loja: m.loja || {}, ceu: m.ceu, chao: m.chao, ...(typeof mbExtrasLimpos === "function" ? mbExtrasLimpos(m) : {}) };
      if (await falarComAmigo(p.para, { t: "mundo", m: env })) { G.mundoPend = G.mundoPend.filter(x => x !== p); const a = amigos().find(x => x.codigo === p.para); toast(`📤 Mundo "${m.nome}" entregue para ${a ? a.nome : "o amigo"}!`); } }
    for (const p of [...(G.pagPend || [])]) if (await falarComAmigo(p.para, { t: "pag", id: p.id, v: p.v, k: p.k, mundo: p.mundo })) G.pagPend = G.pagPend.filter(x => x !== p);
    salvar();
  } catch {}
  AMG.entregandoMundos = false;
}
setInterval(() => { if (!document.hidden && ((G.mundoPend || []).length || (G.pagPend || []).length)) entregarMundos(); }, 20000);

/* ===================== Versão nova do site =====================
   O montar.py grava a impressão do conteúdo em <meta name="versao-site"> e em versao.json (ao lado do index.html).
   Se o versao.json do site for diferente da página aberta (o Chrome guardou a cópia antiga), aparece a faixa "Versão nova" com o botão Atualizar. */
function checarVersaoSite() {
  const atual = (document.querySelector('meta[name="versao-site"]') || {}).content; if (!atual || $("faixa-versao")) return;
  fetch("versao.json?t=" + Date.now(), { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(j => {
    if (!j || !j.v || j.v === atual || $("faixa-versao")) return;
    const f = document.createElement("div"); f.id = "faixa-versao"; f.className = "faixa-versao";
    f.innerHTML = `<span>🆕 Tem versão nova do jogo!</span><button type="button">Atualizar</button>`;
    f.querySelector("button").addEventListener("click", () => { const u = new URL(location.href); u.searchParams.set("v", j.v); location.replace(u.toString()); });
    document.body.appendChild(f);
  }).catch(() => {});
}
setTimeout(checarVersaoSite, 4000); setInterval(checarVersaoSite, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) checarVersaoSite(); });


/* ================= Troca de peixes com amigos (pedido do Andre) =================
   Só com amigos aceitos e com os dois online. A oferece um peixe da mochila (ele fica guardado), B escolhe um peixe para dar em troca
   (ou recusa), A confirma. Mensagens: trocaPede {id, px}, trocaResp {id, px}, trocaOk {id}, trocaNao {id}. Estado em G.trocas[id].
   O peixe que chega é conferido (limparPeixeTroca) e o valor é recalculado aqui. Troca parada há mais de 30 min é desfeita. */
const trocas = () => (G.trocas = G.trocas || {});
function limparPeixeTroca(x) {
  if (!x || typeof x !== "object" || typeof PEIXES === "undefined") return null; const p = PEIXES.find(q => q.k === x.k); if (!p) return null;
  const tam = Math.max(1, Math.min(p.tam[1] * 3, Math.round(+x.tam || p.tam[0]))), e = ESPECIAIS_PEIXE.find(q => q.k === x.esp) || null;
  return { k: p.k, tam, esp: e ? e.k : null, v: valorPeixe(p, tam, e) };
}
const nomePeixeTroca = x => { const p = typeof PEIXES !== "undefined" && PEIXES.find(q => q.k === x.k), e = x.esp && ESPECIAIS_PEIXE.find(q => q.k === x.esp); return `${e ? e.ic + " " : ""}${p ? p.nome : x.k} (${fmtTam(x.tam)})`; };
function guardarNaMochila(x) { mochilaDe(perfil()).push(x); const aq = (G.peixes = G.peixes || {})[perfil()] = G.peixes[perfil()] || {}; aq[x.k] = (aq[x.k] || 0) + 1; }
function desfazerTroca(tr) { if (tr.meu && !tr.devolvido && tr.estado !== "feita") { mochilaDe(perfil()).push(tr.meu); tr.devolvido = true; } tr.estado = "cancelada"; }
function limparTrocasVelhas() { for (const tr of Object.values(trocas())) { if (["esperando", "escolher", "confirmar"].includes(tr.estado) && Date.now() - tr.em > 30 * 60000) desfazerTroca(tr); if (Date.now() - tr.em > 3 * 86400000) delete trocas()[tr.id]; } }
const trocaAberta = c => Object.values(trocas()).filter(tr => tr.com === c && ["esperando", "escolher", "confirmar"].includes(tr.estado));
TELAS.troca = () => {
  limparTrocasVelhas(); const a = amigos().find(x => x.codigo === AMG.trocaCom), tr = AMG.trocaId && trocas()[AMG.trocaId], mo = mochilaDe(perfil());
  if (!a) { setTimeout(() => ir("amigos"), 0); return ""; }
  const lista = acao => mo.length ? `<div class="aq-grid">${mo.map((x, i) => { const p = PEIXES.find(q => q.k === x.k) || PEIXES[0], e = x.esp && ESPECIAIS_PEIXE.find(q => q.k === x.esp);
    return `<button type="button" class="aq-card" data-a="${acao}" data-i="${i}"><img class="aq-img${e ? " pp-esp-" + e.k : ""}" src="${urlPeixe(p.k)}" alt=""><b>${e ? e.ic + " " : ""}${esc(p.nome)}</b><small>${fmtTam(x.tam)} · 🪙 ${x.v}</small></button>`; }).join("")}</div>` : `<p class="dim">🎒 Sua mochila está vazia. Pesque na Praça primeiro!</p>`;
  let corpo;
  if (!tr) corpo = AMG.online[a.codigo] ? `<p>Escolha um peixe da sua mochila para oferecer a <b>${esc(a.nome)}</b>:</p>${lista("trocaOferecer")}` : `<p class="dim">${esc(a.nome)} está fora. A troca só funciona com os dois online.</p>`;
  else if (tr.estado === "escolher") corpo = `<p><b>${esc(a.nome)}</b> oferece: <b>${esc(nomePeixeTroca(tr.dele))}</b></p><div style="text-align:center"><img class="aq-img" style="width:180px;height:90px" src="${urlPeixe(tr.dele.k)}" alt=""></div>
    <p>Escolha um peixe seu para dar em troca:</p>${lista("trocaResponder")}<button class="lb-pill" data-a="trocaRecusar">Não quero</button>`;
  else if (tr.estado === "confirmar") corpo = `<p>Você dá: <b>${esc(nomePeixeTroca(tr.meu))}</b></p><p>${esc(a.nome)} dá: <b>${esc(nomePeixeTroca(tr.dele))}</b></p><div style="text-align:center"><img class="aq-img" style="width:180px;height:90px" src="${urlPeixe(tr.dele.k)}" alt=""></div>
    <div class="chips" style="justify-content:center"><button class="lb-cont" data-a="trocaAceitar">✅ Trocar!</button><button class="lb-pill" data-a="trocaRecusar">❌ Não</button></div>`;
  else if (tr.estado === "esperando") corpo = `<p>⏳ Esperando ${esc(a.nome)}… (você ofereceu ${esc(nomePeixeTroca(tr.meu))})</p><button class="lb-pill" data-a="trocaRecusar">Cancelar</button>`;
  else corpo = tr.estado === "feita" ? `<p>✅ Troca feita! Você ganhou ${esc(nomePeixeTroca(tr.dele))}.</p>` : `<p>A troca foi cancelada. Seu peixe voltou para a mochila.</p>`;
  return `<section data-fundo="${fundoAtual()}" class="bgf lobby" aria-label="Troca de peixes"><div class="lb-top"><button class="lb-pill" data-a="abrirConversa" data-c="${esc(a.codigo)}">← Voltar</button></div>
    <h1 class="lb-title" style="font-size:34px">🔁 Troca com ${esc(a.nome)}</h1><div class="card">${corpo}</div><p class="dim" style="text-align:center;font-size:13px">Os dois precisam estar online. Só peixes da mochila.</p></section>`;
};
async function mandarTroca(c, msg) { const ok = await falarComAmigo(c, msg); if (!ok) toast("Seu amigo não está online agora 😕"); return ok; }
Object.assign(acoes, {
  abrirTroca(el) { AMG.trocaCom = el.dataset.c; const ab = trocaAberta(AMG.trocaCom)[0]; AMG.trocaId = ab ? ab.id : null; ir("troca"); },
  async trocaOferecer(el) { const mo = mochilaDe(perfil()), x = mo[+el.dataset.i], c = AMG.trocaCom; if (!x) return;
    const id = "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); mo.splice(+el.dataset.i, 1);
    trocas()[id] = { id, com: c, papel: "pede", meu: x, dele: null, estado: "esperando", em: Date.now() }; AMG.trocaId = id; salvar(); render();
    if (!(await mandarTroca(c, { t: "trocaPede", id, px: x }))) { desfazerTroca(trocas()[id]); salvar(); render(); } },
  async trocaResponder(el) { const tr = trocas()[AMG.trocaId], mo = mochilaDe(perfil()), x = mo[+el.dataset.i]; if (!tr || tr.estado !== "escolher" || !x) return;
    mo.splice(+el.dataset.i, 1); tr.meu = x; tr.estado = "esperando"; tr.em = Date.now(); salvar(); render();
    if (!(await mandarTroca(tr.com, { t: "trocaResp", id: tr.id, px: x }))) { desfazerTroca(tr); salvar(); render(); } },
  async trocaAceitar() { const tr = trocas()[AMG.trocaId]; if (!tr || tr.estado !== "confirmar") return;
    if (!(await mandarTroca(tr.com, { t: "trocaOk", id: tr.id }))) return;
    guardarNaMochila(tr.dele); tr.estado = "feita"; salvarPlacar(); toast(`🔁 Troca feita! Você ganhou ${nomePeixeTroca(tr.dele)}`); if (typeof sfxVitoria === "function") sfxVitoria(); render(); },
  trocaRecusar() { const tr = trocas()[AMG.trocaId]; if (!tr) return; desfazerTroca(tr); salvar(); falarComAmigo(tr.com, { t: "trocaNao", id: tr.id }); render(); },
});
const _amigoRecebeTroca = amigoRecebe;
amigoRecebe = (conn, d) => {
  _amigoRecebeTroca(conn, d); if (!d || !/^troca/.test(d.t || "")) return;
  const de = limparCodigoAmigo(d.de), a = amigos().find(x => x.codigo === de), id = String(d.id || "").slice(0, 20); if (!a || !id) return;
  const tr = trocas()[id], ver = () => { AMG.trocaCom = de; AMG.trocaId = id; ir("troca"); };
  if (d.t === "trocaPede" && !tr) { const px = limparPeixeTroca(d.px); if (!px) return;
    trocas()[id] = { id, com: de, papel: "responde", meu: null, dele: px, estado: "escolher", em: Date.now() }; salvar();
    toast(`🔁 ${a.nome} quer trocar ${nomePeixeTroca(px)}!`, "Ver", ver); bip(880, .08); }
  else if (d.t === "trocaResp" && tr && tr.papel === "pede" && tr.estado === "esperando") { const px = limparPeixeTroca(d.px); if (!px) return;
    tr.dele = px; tr.estado = "confirmar"; tr.em = Date.now(); salvar(); toast(`🔁 ${a.nome} oferece ${nomePeixeTroca(px)} pelo seu peixe. Aceita?`, "Ver", ver); bip(880, .08); }
  else if (d.t === "trocaOk" && tr && tr.papel === "responde" && tr.estado === "esperando") { guardarNaMochila(tr.dele); tr.estado = "feita"; salvarPlacar(); toast(`🔁 Troca feita com ${a.nome}! Você ganhou ${nomePeixeTroca(tr.dele)}`); }
  else if (d.t === "trocaNao" && tr && tr.estado !== "feita") { desfazerTroca(tr); salvar(); toast(`🔁 ${a.nome} não quis trocar. Seu peixe voltou para a mochila.`); }
  if (G.tela === "troca") render();
};
const _telaConversaTroca = TELAS.conversa;
TELAS.conversa = () => { const h = _telaConversaTroca(), a = amigos().find(x => x.codigo === AMG.com); if (!a || typeof PEIXES === "undefined") return h;
  const ab = trocaAberta(a.codigo).length;
  return h.replace('<div class="cv-cab">', `<div class="chips" style="justify-content:center;margin:6px 0"><button class="lb-cont" data-a="abrirTroca" data-c="${esc(a.codigo)}">🔁 Trocar peixe${ab ? " (1 aberta)" : ""}</button></div><div class="cv-cab">`); };

/* ===================== Falar na Praça e voz de robô (pedido do Andre) =====================
   Na Praça (e na Pescaria) o botão 💬 abre as frases prontas (FRASES) e os emojis que a pessoa tem. Vira um balão em cima do bonequinho
   e vai para todo mundo que está ali (t: "fala" com o número da frase ou a chave do emoji; o dono confere e repassa, 1 por segundo por pessoa).
   Sem texto livre e sem microfone (regra do pai): a "voz" é o próprio celular lendo a frase pronta (speechSynthesis), com a voz escolhida em G.vozChat. */
const VOZES_CHAT = [["robo", "🤖 Robô"], ["fina", "🐭 Fininha"], ["grossa", "🐻 Grossa"], ["off", "🔇 Sem voz"]];
function falarAlto(txt) {
  try {
    const v = G.vozChat || "robo"; if (v === "off" || typeof speechSynthesis === "undefined") return;
    const limpo = String(txt).replace(/\p{Extended_Pictographic}|️|‍/gu, "").trim(); if (!limpo) return;
    const u = new SpeechSynthesisUtterance(limpo); u.lang = "pt-BR"; const vs = speechSynthesis.getVoices().filter(x => /^pt/i.test(x.lang)); if (vs.length) u.voice = vs[0];
    Object.assign(u, v === "fina" ? { pitch: 1.9, rate: 1.15 } : v === "grossa" ? { pitch: .35, rate: .9 } : { pitch: .05, rate: 1.2 }); u.volume = .9;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch {}
}
const textoFala = d => Number.isInteger(d.f) && FRASES[d.f] ? FRASES[d.f] : (typeof d.e === "string" && emojiInfo(d.e) ? emojiInfo(d.e).e : "");
function balaoFala(m, txt) {
  if (!m || !m.g || typeof THREE === "undefined") return;
  if (m.balaoFala) { m.g.remove(m.balaoFala); m.balaoFala.material.map.dispose(); m.balaoFala.material.dispose(); m.balaoFala = null; }
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 170; const c = cv.getContext("2d");
  c.font = "bold 46px sans-serif"; const w = Math.min(500, c.measureText(txt).width + 60), x0 = (512 - w) / 2;
  c.fillStyle = "#ffffff"; c.strokeStyle = "#0b1b33"; c.lineWidth = 5; c.beginPath(); c.roundRect(x0, 8, w, 110, 34); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(236, 116); c.lineTo(256, 160); c.lineTo(278, 116); c.closePath(); c.fill(); c.stroke(); c.fillStyle = "#ffffff"; c.fillRect(238, 108, 38, 10);
  c.fillStyle = "#0b1b33"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, 256, 64, 470);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthTest: false })); sp.scale.set(3.2, 1.06, 1); sp.position.y = 3.1; sp.renderOrder = 20;
  m.g.add(sp); m.balaoFala = sp; const meu = sp;
  setTimeout(() => { if (m.balaoFala === meu) { m.g.remove(meu); meu.material.map.dispose(); meu.material.dispose(); m.balaoFala = null; } }, 5500);
}
function mostrarFala(id, d, eu) {
  const txt = textoFala(d); if (!txt) return;
  const o = eu ? PRACA.eu : PRACA.outros.get(String(id)); if (!o) return; balaoFala(o.m, txt);
  if (!eu && Number.isInteger(d.f)) falarAlto(txt);
}
function pracaFalar(d) {
  const agora = Date.now(); if (agora - (PR.ultFala || 0) < 1000) return; PR.ultFala = agora;
  const msg = Number.isInteger(d.f) ? { f: d.f } : { e: d.e }; if (!textoFala(msg)) return;
  mostrarFala(null, msg, true);
  if (PR.dono) { for (const c of PR.conns.values()) enviar(c.conn, { t: "fala", id: "h", ...msg }); }
  else if (PR.hostConn) enviar(PR.hostConn, { t: "fala", ...msg });
}
const _prDonoRecebeFala = prDonoRecebe;
prDonoRecebe = function (conn, d) {
  if (d && d.t === "fala") { let id = null, c = null; for (const [k, x] of PR.conns) if (x.conn === conn) { id = k; c = x; } if (!c) return;
    const agora = Date.now(); if (agora - (c.ultFala || 0) < 800) return; c.ultFala = agora;
    const msg = Number.isInteger(d.f) && FRASES[d.f] ? { f: d.f } : typeof d.e === "string" && emojiInfo(d.e) ? { e: d.e } : null; if (!msg) return;
    mostrarFala(id, msg, false); for (const [k, o] of PR.conns) if (k !== id) enviar(o.conn, { t: "fala", id, ...msg }); return; }
  return _prDonoRecebeFala(conn, d);
};
const _prMembroRecebeFala = prMembroRecebe;
prMembroRecebe = function (d) {
  if (d && d.t === "fala") { const id = String(d.id || ""); if (id && id !== PR.meuId) mostrarFala(id, { f: Number.isInteger(d.f) ? d.f : undefined, e: d.e }, false); return; }
  return _prMembroRecebeFala(d);
};
function falaPracaHTML() {
  const meus = EMOJIS.filter(e => temEmoji(perfil(), e.k)), v = G.vozChat || "robo";
  return `<p class="pr-sub">Escolha uma frase: ela aparece num balão em cima de você e todo mundo aqui vê. 🔊 O celular dos outros fala a frase.</p>
    <div class="cv-frases">${FRASES.map((t, i) => `<button type="button" class="chip" data-a="pracaFrase" data-f="${i}">${esc(t)}</button>`).join("")}</div>
    ${meus.length ? `<div class="a-emo">${meus.map(e => `<button type="button" data-a="pracaEmoji" data-e="${e.k}" aria-label="${esc(e.nome)}">${e.e}</button>`).join("")}</div>` : ""}
    <h3 style="color:#fff">🔊 Voz das frases que chegam</h3><div class="chips">${VOZES_CHAT.map(([k, t]) => `<button type="button" class="chip pick" data-a="vozChat" data-k="${k}" aria-pressed="${v === k}">${t}</button>`).join("")}</div>`;
}
Object.assign(acoes, {
  pracaFrase(el) { const f = +el.dataset.f; if (!FRASES[f]) return; if (typeof fecharPainelPraca === "function") fecharPainelPraca(); pracaFalar({ f }); },
  pracaEmoji(el) { const k = el.dataset.e; if (!temEmoji(perfil(), k)) return; if (typeof fecharPainelPraca === "function") fecharPainelPraca(); pracaFalar({ e: k }); },
  vozChat(el) { G.vozChat = el.dataset.k; salvar(); if (G.vozChat !== "off") falarAlto("Oi! Essa é a minha voz."); },
});
if (typeof abrirPraca === "function") {
  const _abrirPracaFala = abrirPraca;
  abrirPraca = function () {
    const r = _abrirPracaFala.apply(this, arguments); const foto = $("pr-foto");
    if (foto && !$("pr-fala")) { const b = document.createElement("button"); b.type = "button"; b.className = "lb-pill"; b.id = "pr-fala"; b.textContent = "💬"; b.setAttribute("aria-label", "Falar com quem está aqui");
      b.addEventListener("click", () => abrirPainelPraca("💬 Falar", falaPracaHTML)); foto.after(b); }
    return r;
  };
}
// a voz também lê as frases que chegam dos amigos
const _recebeMsgsVoz = recebeMsgs;
recebeMsgs = function (de, d) { _recebeMsgsVoz(de, d); try { if (!ehAmigo(de) || !Array.isArray(d.itens)) return; const ult = d.itens.slice(0, 10).filter(m => m && Number.isInteger(m.f) && FRASES[m.f]).pop(); if (ult) falarAlto(FRASES[ult.f]); } catch {} };

/* ===================== Praça de Trocas (pedido do Andre): vender e doar para quem está na Praça =====================
   Barraca na Praça (FEIRA) e outra na Ilha do Porto (FEIRA_PORTO). Só com quem está ali agora (rede da Praça; o dono repassa as mensagens t: "feira").
   Vender: o peixe da mochila ganha um fid e fica à venda (G.feira[nome] = [{fid, preco}], até 6); as ofertas vão junto da info (info.of, limpa em prInfoLimpa).
   Comprar: quem compra já paga e espera (G.feiraPend; volta o dinheiro se o vendedor disser não ou em 25 s); quem vende confere se ainda tem o peixe, recebe e manda o peixe.
   Doar: peixe da mochila ou moedas (10 a 500, até 1000 por dia, G.feiraDoou). Tudo só com moedas do jogo; o peixe que chega passa por limparPeixeTroca. */
const FEIRA = { x: 12.2, z: -12.4 }, FEIRA_MAX = 6, DOAR_DIA = 1000;
const FEIRA_PORTO = null;   // a barraca única do Porto virou o Mercado de Trocas (uma barraca para cada um), no fim deste arquivo
const FE = { aba: "vender", para: null, pend: {} };
function feiraDe(nome) { G.feira = G.feira || {}; return G.feira[nome] = Array.isArray(G.feira[nome]) ? G.feira[nome] : []; }
function minhasOfertas() {
  if (typeof mochilaDe !== "function") return []; const nome = perfil(), mo = mochilaDe(nome), l = feiraDe(nome);
  const vivas = l.filter(o => mo.some(x => x.fid === o.fid)); if (vivas.length !== l.length) G.feira[nome] = vivas;
  return vivas.slice(0, FEIRA_MAX).map(o => { const x = mo.find(q => q.fid === o.fid); return { fid: o.fid, k: x.k, tam: x.tam, esp: x.esp || null, preco: o.preco }; });
}
const _prInfoLimpaFeira = prInfoLimpa;
prInfoLimpa = function (d) {
  const r = _prInfoLimpaFeira(d); if (!r || !d || !Array.isArray(d.of)) return r;
  r.of = d.of.slice(0, FEIRA_MAX).map(o => { const p = o && limparPeixeTroca(o); const preco = Math.round(+(o && o.preco)); return p && typeof o.fid === "string" && o.fid.length <= 16 && preco >= 1 && preco <= 100000 ? { fid: o.fid, k: p.k, tam: p.tam, esp: p.esp, preco } : null; }).filter(Boolean);
  return r;
};
if (PRACA.rede) { const _info = PRACA.rede.info; PRACA.rede.info = i => _info({ ...(i || PR.info || {}), of: minhasOfertas() }); }
{ const _con = PRACA.conectar; PRACA.conectar = info => _con({ ...(info || {}), of: minhasOfertas() }); }
const avisarOfertas = () => { if (PRACA.on && PRACA.rede && PR.info) PRACA.rede.info(PR.info); };
function feiraEnviar(para, msg) {
  if (PR.dono) { const c = PR.conns.get(para); if (!c) return false; enviar(c.conn, { t: "feira", ...msg, de: "h" }); return true; }
  if (!PR.hostConn) return false; enviar(PR.hostConn, { t: "feira", ...msg, para }); return true;
}
const nomeNaPraca = id => { const o = PRACA.outros.get(String(id)); return o && o.info ? o.info.nome : "Alguém"; };
function feiraRecebe(d) {
  const de = String(d.de || ""), nome = perfil(), quem = nomeNaPraca(de);
  if (d.acao === "compra") {
    const mo = mochilaDe(nome), of = feiraDe(nome).find(o => o.fid === d.fid), i = mo.findIndex(x => x.fid === d.fid);
    if (!of || i < 0 || Math.round(+d.preco) !== of.preco) { feiraEnviar(de, { acao: "nao", cid: d.cid }); return; }
    const x = mo.splice(i, 1)[0]; G.feira[nome] = feiraDe(nome).filter(o => o.fid !== d.fid); G.banco[nome] = Math.round(((G.banco[nome] || 0) + of.preco) * 10) / 10; salvarPlacar(); avisarOfertas();
    feiraEnviar(de, { acao: "ok", cid: d.cid, peixe: { k: x.k, tam: x.tam, esp: x.esp || null } });
    toast(`🔁 ${quem} comprou ${nomePeixeTroca(x)} por 🪙 ${of.preco}!`); if (typeof sfxVitoria === "function") sfxVitoria(); atualizarFeira();
  } else if (d.acao === "ok" || d.acao === "nao") {
    const p = FE.pend[d.cid]; delete FE.pend[d.cid];
    if (d.acao === "nao") { if (p && !p.devolvido) { G.banco[p.nome] = Math.round(((G.banco[p.nome] || 0) + p.preco) * 10) / 10; salvarPlacar(); } toast("🔁 Esse peixe não está mais à venda. Suas moedas voltaram."); }
    else { const x = limparPeixeTroca(d.peixe); if (!x) return; if (p && p.devolvido) G.banco[p.nome] = Math.max(0, Math.round(((G.banco[p.nome] || 0) - p.preco) * 10) / 10); guardarNaMochila(x); salvarPlacar(); toast(`🔁 Você comprou ${nomePeixeTroca(x)} de ${quem}!`); if (typeof sfxVitoria === "function") sfxVitoria(); }
    atualizarFeira();
  } else if (d.acao === "doaPeixe") {
    const x = limparPeixeTroca(d.peixe); if (!x) return; guardarNaMochila(x); salvarPlacar(); toast(`🎁 ${quem} te deu ${nomePeixeTroca(x)}!`); if (typeof sfxVitoria === "function") sfxVitoria(); atualizarFeira();
  } else if (d.acao === "doaMoedas") {
    const v = Math.max(0, Math.min(500, Math.round(+d.v || 0))); if (!v) return; G.banco[nome] = Math.round(((G.banco[nome] || 0) + v) * 10) / 10; salvarPlacar(); toast(`🎁 ${quem} te deu 🪙 ${v} moedas!`); if (typeof sfxVitoria === "function") sfxVitoria(); atualizarFeira();
  }
}
const atualizarFeira = () => { if (PRACA.painel && typeof atualizarPainelPraca === "function" && $("feira")) try { atualizarPainelPraca(); } catch {} };
const _prDonoRecebeFeira = prDonoRecebe;
prDonoRecebe = function (conn, d) {
  if (d && d.t === "feira") { let id = null; for (const [k, x] of PR.conns) if (x.conn === conn) id = k; if (!id) return; const para = String(d.para || "");
    const msg = { ...d, de: id }; if (para === "h") feiraRecebe(msg); else { const c = PR.conns.get(para); if (c) enviar(c.conn, msg); } return; }
  return _prDonoRecebeFeira(conn, d);
};
const _prMembroRecebeFeira = prMembroRecebe;
prMembroRecebe = function (d) { if (d && d.t === "feira") { feiraRecebe(d); return; } return _prMembroRecebeFeira(d); };
function pessoasNaPraca() { return [...PRACA.outros.entries()].filter(([, o]) => o && o.info).map(([id, o]) => ({ id, nome: o.info.nome, of: o.info.of || [] })); }
function feiraHTML() {
  const nome = perfil(), mo = typeof mochilaDe === "function" ? mochilaDe(nome) : [], gente = pessoasNaPraca(), minhas = minhasOfertas(), moedas = Math.floor(G.banco[nome] || 0);
  const abas = [["vender", "💰 Vender"], ["comprar", "🛒 Comprar"], ["doar", "🎁 Doar"]].map(([k, t]) => `<button type="button" class="chip pick" data-a="feiraAba" data-k="${k}" aria-pressed="${FE.aba === k}">${t}</button>`).join("");
  const card = (x, extra) => `<div class="pp-item"><img src="${urlPeixe(x.k)}" alt="" style="width:64px;height:32px"><div><b>${esc(nomePeixeTroca(x))}</b><small>vale 🪙 ${x.v || valorPeixe(PEIXES.find(p => p.k === x.k) || PEIXES[0], x.tam, ESPECIAIS_PEIXE.find(e => e.k === x.esp))}</small></div><div class="pp-col">${extra}</div></div>`;
  const sozinho = `<p class="lb-sub">👤 Ninguém mais está aqui agora. Quando alguém entrar na Praça ou na Pescaria, vocês podem comprar, vender e doar.</p>`;
  let corpo = "";
  if (FE.aba === "vender") {
    corpo = `<p class="lb-sub">Ponha peixes da sua mochila à venda (até ${FEIRA_MAX}). Quem está aqui vê e pode comprar: as moedas caem na hora.</p>
      ${minhas.length ? `<h3 style="color:#fff">À venda agora</h3>${minhas.map(o => card(o, `<b>🪙 ${o.preco}</b><button class="lb-pill" data-a="feiraTirar" data-fid="${esc(o.fid)}">Tirar</button>`)).join("")}` : ""}
      <h3 style="color:#fff">🎒 Sua mochila</h3>${mo.length ? mo.map((x, i) => x.fid && minhas.some(o => o.fid === x.fid) ? "" : card(x, minhas.length >= FEIRA_MAX ? "" : [1, 2, 3].map(m => `<button class="lb-comprar" data-a="feiraVender" data-i="${i}" data-m="${m}">🪙 ${Math.max(1, Math.round(x.v * m))}</button>`).join(""))).join("") : `<p class="lb-sub">A mochila está vazia. Vá pescar! 🎣</p>`}`;
  } else if (FE.aba === "comprar") {
    const com = gente.filter(g => g.of.length);
    corpo = !gente.length ? sozinho : !com.length ? `<p class="lb-sub">Ninguém está vendendo agora. 🪙 Você tem ${moedas} moedas.</p>` :
      `<p class="lb-sub">🪙 Você tem ${moedas} moedas.</p>${com.map(g => `<h3 style="color:#fff">🧍 ${esc(g.nome)}</h3>${g.of.map(o => card(o, `<button class="lb-comprar" data-a="feiraComprar" data-id="${esc(g.id)}" data-fid="${esc(o.fid)}" data-p="${o.preco}" ${moedas < o.preco ? "disabled" : ""}>🪙 ${o.preco}</button>`)).join("")}`).join("")}`;
  } else {
    if (FE.para && !gente.some(g => g.id === FE.para)) FE.para = null; const hoje = (G.feiraDoou && G.feiraDoou.dia === diaBR()) ? G.feiraDoou.v : 0;
    corpo = !gente.length ? sozinho : `<p class="lb-sub">Escolha para quem doar:</p><div class="chips">${gente.map(g => `<button type="button" class="chip pick" data-a="feiraPara" data-id="${esc(g.id)}" aria-pressed="${FE.para === g.id}">🧍 ${esc(g.nome)}</button>`).join("")}</div>
      ${FE.para ? `<h3 style="color:#fff">🪙 Moedas (hoje você já doou ${hoje} de ${DOAR_DIA})</h3><div class="chips">${[10, 50, 100, 500].map(v => `<button type="button" class="chip" data-a="feiraDoarMoedas" data-v="${v}" ${moedas < v || hoje + v > DOAR_DIA ? "disabled" : ""}>🪙 ${v}</button>`).join("")}</div>
        <h3 style="color:#fff">🐟 Peixes</h3>${mo.length ? mo.map((x, i) => card(x, `<button class="lb-comprar" data-a="feiraDoarPeixe" data-i="${i}">🎁 Doar</button>`)).join("") : `<p class="lb-sub">A mochila está vazia.</p>`}` : ""}`;
  }
  return `<div id="feira"><div class="chips">${abas}</div>${corpo}</div>`;
}
Object.assign(acoes, {
  feiraAba(el) { FE.aba = el.dataset.k; },
  feiraVender(el) { const nome = perfil(), mo = mochilaDe(nome), x = mo[+el.dataset.i], m = +el.dataset.m; if (!x || ![1, 2, 3].includes(m) || feiraDe(nome).length >= FEIRA_MAX) return;
    x.fid = x.fid || Math.random().toString(36).slice(2, 10); G.feira[nome] = feiraDe(nome).filter(o => o.fid !== x.fid).concat({ fid: x.fid, preco: Math.max(1, Math.round(x.v * m)) }); salvar(); avisarOfertas(); toast("🔁 Peixe à venda! Quem está aqui pode comprar."); },
  feiraTirar(el) { const nome = perfil(); G.feira[nome] = feiraDe(nome).filter(o => o.fid !== el.dataset.fid); salvar(); avisarOfertas(); },
  feiraComprar(el) { const nome = perfil(), preco = Math.round(+el.dataset.p), id = el.dataset.id; if (!(preco > 0) || (G.banco[nome] || 0) < preco) { toast("Faltam moedas 🪙"); return; }
    const cid = Math.random().toString(36).slice(2, 10); if (!feiraEnviar(id, { acao: "compra", fid: el.dataset.fid, preco, cid })) { toast("Essa pessoa saiu da Praça."); return; }
    G.banco[nome] = Math.round(((G.banco[nome] || 0) - preco) * 10) / 10; salvarPlacar(); FE.pend[cid] = { nome, preco }; toast("🔁 Comprando… esperando a outra pessoa.");
    setTimeout(() => { const p = FE.pend[cid]; if (p && !p.devolvido) { p.devolvido = true; G.banco[p.nome] = Math.round(((G.banco[p.nome] || 0) + p.preco) * 10) / 10; salvarPlacar(); toast("🔁 A compra não deu certo. Suas moedas voltaram."); atualizarFeira(); } }, 25000); },
  feiraPara(el) { FE.para = el.dataset.id; },
  feiraDoarPeixe(el) { const nome = perfil(), mo = mochilaDe(nome), i = +el.dataset.i, x = mo[i]; if (!x || !FE.para) return;
    if (!feiraEnviar(FE.para, { acao: "doaPeixe", peixe: { k: x.k, tam: x.tam, esp: x.esp || null } })) { toast("Essa pessoa saiu da Praça."); return; }
    mo.splice(i, 1); salvar(); avisarOfertas(); toast(`🎁 Você deu ${nomePeixeTroca(x)} para ${nomeNaPraca(FE.para)}!`); },
  feiraDoarMoedas(el) { const nome = perfil(), v = Math.round(+el.dataset.v), hoje = (G.feiraDoou && G.feiraDoou.dia === diaBR()) ? G.feiraDoou.v : 0;
    if (![10, 50, 100, 500].includes(v) || !FE.para || (G.banco[nome] || 0) < v || hoje + v > DOAR_DIA) return;
    if (!feiraEnviar(FE.para, { acao: "doaMoedas", v })) { toast("Essa pessoa saiu da Praça."); return; }
    G.banco[nome] = Math.round(((G.banco[nome] || 0) - v) * 10) / 10; G.feiraDoou = { dia: diaBR(), v: hoje + v }; salvarPlacar(); toast(`🎁 Você deu 🪙 ${v} para ${nomeNaPraca(FE.para)}!`); },
});
function barracaFeira(s, x, z, rot) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; s.add(g); const m = c => new THREE.MeshLambertMaterial({ color: c });
  const add = (geo, mat, px, py, pz) => { const o = new THREE.Mesh(geo, mat); o.position.set(px, py, pz); g.add(o); return o; };
  add(new THREE.BoxGeometry(3, 1, 1), m("#a0703f"), 0, .5, 0); [-1.4, 1.4].forEach(dx => add(new THREE.BoxGeometry(.12, 2.6, .12), m("#6b4423"), dx, 1.3, -.45));
  const lis = texturaCanvas(128, 32, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "#ffffff" : "#37d99a"; c.fillRect(i * 16, 0, 16, h); } });
  add(new THREE.BoxGeometry(3.4, .12, 1.6), new THREE.MeshLambertMaterial({ map: lis }), 0, 2.6, .15).rotation.x = .2;
  add(new THREE.PlaneGeometry(3, .62), new THREE.MeshBasicMaterial({ map: texTexto("🔁 Praça de Trocas", "#ffffff", "#1a8a4a", 512, 110, 46), side: THREE.DoubleSide }), 0, 2.05, .52);
  ["palhaco", "atum", "baiacu"].forEach((k, i) => { try { const sp = spritePeixe(k, .3, i % 2 === 1); sp.position.set(-.9 + i * .9, 1.35, .3); g.add(sp); } catch {} });
  [[-1, 1.05, .1, "#ffd23f"], [1, 1.05, .1, "#ffd23f"]].forEach(([px, py, pz, c]) => add(new THREE.CylinderGeometry(.18, .18, .1, 12), m(c), px, py, pz));
}
if (typeof montarPraca2 === "function") { const _mp2 = montarPraca2; montarPraca2 = function (s) { _mp2(s); try { barracaFeira(s, FEIRA.x, FEIRA.z, Math.atan2(-FEIRA.x, -FEIRA.z)); } catch (e) { console.error(e); } }; }
if (typeof montarIlhas3D === "function" && FEIRA_PORTO) { const _mi = montarIlhas3D; montarIlhas3D = function (s) { _mi(s); try { barracaFeira(s, FEIRA_PORTO.x, FEIRA_PORTO.z, Math.PI); } catch (e) { console.error(e); } }; }
if (typeof OBST_ILHA !== "undefined" && FEIRA_PORTO) OBST_ILHA.push({ x: FEIRA_PORTO.x, z: FEIRA_PORTO.z, r: 1.3 });
if (typeof lugaresPraca === "function") {
  const _lpFeira = lugaresPraca;
  lugaresPraca = function () {
    const l = _lpFeira(); if (!PRACA.eu || PRACA.pesca || PRACA.barco || PRACA.kart || PRACA.balao) return l;
    const abrir = () => abrirPainelPraca("🔁 Praça de Trocas", feiraHTML), novos = [];
    if (PRACA.modo !== "pesca") { const a = Math.atan2(-FEIRA.x, -FEIRA.z); novos.push({ x: FEIRA.x + Math.sin(a) * 1.6, z: FEIRA.z + Math.cos(a) * 1.6, r: 1.8, txt: "🔁 Praça de Trocas", abrir }); }
    else if (FEIRA_PORTO) novos.push({ x: FEIRA_PORTO.x, z: FEIRA_PORTO.z - 1.6, r: 1.8, txt: "🔁 Praça de Trocas", abrir });
    const i = l.findIndex(x => x.txt === "🎣 Pescar aqui"); if (i >= 0) l.splice(i, 0, ...novos); else l.push(...novos); return l;
  };
}

/* ===================== Mercado de Trocas: uma barraca para cada um (pedido do Andre) =====================
   Na Pescaria, um deque de madeira grudado no lado oeste da Ilha do Porto (MERCADO) com 8 barracas (BANCAS). Chegando numa livre: "🏪 Pegar esta barraca"
   (FE.minha; vai na info como bt). A barraca mostra o nome do dono e os peixes que ele está vendendo (atualizarBancas, a cada segundo).
   Na barraca de outra pessoa: "🔁 Barraca de Fulano" abre só as ofertas dela e o Doar para ela (FE.ver). Se duas pessoas pegarem a mesma, fica com quem é o dono da praça
   ("h") ou com o id menor. O deque é chão (alturaChaoPraca), não deixa nadar nem passar de barco (regiaoNado, naAgua). */
const MERCADO = { x0: -101, x1: -82.5, z0: -63, z1: -45 };
const BANCAS = [-86.5, -90.5, -94.5, -98.5].flatMap(x => [{ x, z: -60.5, rot: 0 }, { x, z: -47.5, rot: Math.PI }]);
const noMercado = (x, z) => x >= MERCADO.x0 && x <= MERCADO.x1 && z >= MERCADO.z0 && z <= MERCADO.z1;
FE.minha = null; FE.ver = null;
if (typeof pracaLivre === "function") { const _pl = pracaLivre; pracaLivre = function (x, z) { if (PRACA.modo === "pesca" && noMercado(x, z) && !PRACA.barco) return true; return _pl(x, z); }; }
if (typeof regiaoNado === "function") { const _rn = regiaoNado; regiaoNado = function (x, z) { if (noMercado(x, z)) return false; return _rn(x, z); }; }
if (typeof naAgua === "function") { const _na = naAgua; naAgua = function (x, z) { if (noMercado(x, z)) return false; return _na(x, z); }; }
if (typeof alturaChaoPraca === "function") { const _ac = alturaChaoPraca; alturaChaoPraca = function (x, z, y) { const h = _ac(x, z, y); return noMercado(x, z) && (y == null || y < 6) ? Math.max(h, .2) : h; }; }
{ const _pil = prInfoLimpa; prInfoLimpa = function (d) { const r = _pil(d); if (r && d && Number.isInteger(d.bt) && d.bt >= 0 && d.bt < BANCAS.length) r.bt = d.bt; return r; }; }
if (PRACA.rede) { const _i2 = PRACA.rede.info; PRACA.rede.info = i => _i2({ ...(i || PR.info || {}), bt: FE.minha }); }
{ const _c2 = PRACA.conectar; PRACA.conectar = info => { FE.minha = null; FE.ver = null; _c2({ ...(info || {}), bt: null }); }; }
const meuIdPraca = () => PR.dono ? "h" : (PR.meuId || "?");
function donoBanca(i) {
  if (FE.minha === i) return { id: meuIdPraca(), nome: perfil(), of: minhasOfertas(), eu: true };
  for (const [id, o] of PRACA.outros) if (o && o.info && o.info.bt === i) return { id, nome: o.info.nome, of: o.info.of || [] };
  return null;
}
function bancaPerto() { const eu = PRACA.eu; if (!eu || PRACA.modo !== "pesca") return -1; let m = -1, md = 2.4; BANCAS.forEach((b, i) => { const fz = b.z + (b.rot ? -1.7 : 1.7), d = Math.hypot(eu.x - b.x, eu.z - fz); if (d < md) { md = d; m = i; } }); return m; }
function feiraDeHTML() {   // a barraca de outra pessoa: só as ofertas dela e o Doar para ela
  const o = PRACA.outros.get(String(FE.ver)); if (!o || !o.info) return `<p class="lb-sub">Essa pessoa saiu do mercado.</p>`;
  const nome = perfil(), moedas = Math.floor(G.banco[nome] || 0), of = o.info.of || [], mo = mochilaDe(nome), hoje = (G.feiraDoou && G.feiraDoou.dia === diaBR()) ? G.feiraDoou.v : 0; FE.para = FE.ver;
  const card = (x, extra) => `<div class="pp-item"><img src="${urlPeixe(x.k)}" alt="" style="width:64px;height:32px"><div><b>${esc(nomePeixeTroca(x))}</b></div><div class="pp-col">${extra}</div></div>`;
  return `<div id="feira"><p class="lb-sub">🪙 Você tem ${moedas} moedas.</p><h3 style="color:#fff">🛒 À venda</h3>
    ${of.length ? of.map(x => card(x, `<button class="lb-comprar" data-a="feiraComprar" data-id="${esc(String(FE.ver))}" data-fid="${esc(x.fid)}" data-p="${x.preco}" ${moedas < x.preco ? "disabled" : ""}>🪙 ${x.preco}</button>`)).join("") : `<p class="lb-sub">${esc(o.info.nome)} ainda não pôs nada à venda.</p>`}
    <h3 style="color:#fff">🎁 Doar para ${esc(o.info.nome)} <small style="font-weight:400">(hoje você já doou ${hoje} de ${DOAR_DIA})</small></h3>
    <div class="chips">${[10, 50, 100, 500].map(v => `<button type="button" class="chip" data-a="feiraDoarMoedas" data-v="${v}" ${moedas < v || hoje + v > DOAR_DIA ? "disabled" : ""}>🪙 ${v}</button>`).join("")}</div>
    ${mo.length ? mo.map((x, i) => card(x, `<button class="lb-comprar" data-a="feiraDoarPeixe" data-i="${i}">🎁 Doar</button>`)).join("") : ""}</div>`;
}
Object.assign(acoes, {
  pegarBanca(el) { const i = +el.dataset.i; if (donoBanca(i)) { toast("Essa barraca já tem dono."); return; } FE.minha = i; avisarOfertas(); fecharPainelPraca(); toast("🏪 Essa barraca agora é sua! Ponha peixes à venda nela."); FE.aba = "vender"; abrirPainelPraca("🏪 Minha barraca", feiraHTML); },
  largarBanca() { FE.minha = null; avisarOfertas(); fecharPainelPraca(); toast("🏪 Você largou a barraca."); },
});
if (typeof lugaresPraca === "function") {
  const _lpM = lugaresPraca;
  lugaresPraca = function () {
    const l = _lpM(); if (PRACA.modo !== "pesca" || !PRACA.eu || PRACA.pesca || PRACA.barco || PRACA.balao) return l; const i = bancaPerto(); if (i < 0) return l;
    const b = BANCAS[i], d = donoBanca(i), p = { x: PRACA.eu.x, z: PRACA.eu.z, r: .5 }, novos = [];
    if (!d) novos.push({ ...p, txt: FE.minha == null ? "🏪 Pegar esta barraca" : "🏪 Barraca livre", abrir: () => abrirPainelPraca("🏪 Barraca livre", () => `<div class="mi-caixa"><p class="lb-sub">Esta barraca está livre. ${FE.minha == null ? "Pegue para você e ponha seus peixes à venda: todo mundo que passar aqui vê!" : "Você já tem uma barraca. Quer trocar por esta?"}</p><button class="btn" data-a="pegarBanca" data-i="${i}">🏪 Pegar esta barraca</button></div>`) });
    else if (d.eu) novos.push({ ...p, txt: "🏪 Minha barraca", abrir: () => { FE.aba = "vender"; abrirPainelPraca("🏪 Minha barraca", () => feiraHTML() + `<button class="lb-pill" data-a="largarBanca" style="margin-top:10px">Largar a barraca</button>`); } });
    else novos.push({ ...p, txt: `🔁 Barraca de ${d.nome}`, abrir: () => { FE.ver = d.id; abrirPainelPraca(`🔁 Barraca de ${d.nome}`, feiraDeHTML); } });
    const k = l.findIndex(x => x.txt === "🎣 Pescar aqui"); if (k >= 0) l.splice(k, 0, ...novos); else l.push(...novos); return l;
  };
}
function montarMercado(s) {
  const W = MERCADO.x1 - MERCADO.x0, D = MERCADO.z1 - MERCADO.z0, cx = (MERCADO.x0 + MERCADO.x1) / 2, cz = (MERCADO.z0 + MERCADO.z1) / 2, m = c => new THREE.MeshLambertMaterial({ color: c });
  const add = (geo, mat, x, y, z, pai = s) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); pai.add(o); return o; };
  const tab = texturaCanvas(256, 256, (c, w, h) => { c.fillStyle = "#b07a45"; c.fillRect(0, 0, w, h); c.strokeStyle = "#7a5230"; c.lineWidth = 3; for (let i = 0; i < 16; i++) { c.beginPath(); c.moveTo(0, i * 16); c.lineTo(w, i * 16); c.stroke(); } });
  tab.wrapS = tab.wrapT = THREE.RepeatWrapping; tab.repeat.set(3, 3);
  add(new THREE.BoxGeometry(W, .3, D), new THREE.MeshLambertMaterial({ map: tab }), cx, .05, cz);
  for (const [x, z] of [[MERCADO.x0, MERCADO.z0], [MERCADO.x0, MERCADO.z1], [MERCADO.x0, cz], [cx, MERCADO.z0], [cx, MERCADO.z1]]) add(new THREE.CylinderGeometry(.18, .18, 1.6, 8), m("#6b4423"), x, -.4, z);
  for (const dz of [-2.6, 2.6]) add(new THREE.BoxGeometry(.25, 3.4, .25), m("#6b4423"), MERCADO.x1 - .6, 1.7, cz + dz);
  add(new THREE.PlaneGeometry(5.4, .9), new THREE.MeshBasicMaterial({ map: texTexto("🔁 Mercado de Trocas", "#ffffff", "#1a8a4a", 512, 90, 46), side: THREE.DoubleSide }), MERCADO.x1 - .6, 3.2, cz).rotation.y = Math.PI / 2;
  const cores = ["#ff4d6d", "#2f80ed", "#37d99a", "#ffb03b", "#9b5de5", "#3dd9ff", "#ff8a1f", "#ff6ad5"];
  PRACA.bancas = BANCAS.map((b, i) => {
    const g = new THREE.Group(); g.position.set(b.x, .2, b.z); g.rotation.y = b.rot; s.add(g);
    add(new THREE.BoxGeometry(3, .9, .9), m("#a0703f"), 0, .45, 0, g); [-1.4, 1.4].forEach(dx => add(new THREE.BoxGeometry(.12, 2.5, .12), m("#6b4423"), dx, 1.25, -.4, g));
    const lis = texturaCanvas(128, 32, (c, w, h) => { for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? "#ffffff" : cores[i]; c.fillRect(k * 16, 0, 16, h); } });
    add(new THREE.BoxGeometry(3.4, .12, 1.5), new THREE.MeshLambertMaterial({ map: lis }), 0, 2.5, .1, g).rotation.x = .2;
    const placa = add(new THREE.PlaneGeometry(3, .6), new THREE.MeshBasicMaterial({ map: texTexto("🏪 Livre", "#ffffff", "#5a6474", 512, 100, 46), side: THREE.DoubleSide }), 0, 1.95, .5, g);
    const peixes = new THREE.Group(); peixes.position.set(0, 1.1, .2); g.add(peixes);
    return { g, placa, peixes, cor: cores[i], chave: "" };
  });
}
function atualizarBancas() {
  if (!PRACA.on || !PRACA.bancas || typeof THREE === "undefined") return;
  PRACA.bancas.forEach((B, i) => {
    const d = donoBanca(i), ch = d ? d.nome + "|" + d.of.map(o => o.fid).join(",") : ""; if (ch === B.chave) return; B.chave = ch;
    B.placa.material.map.dispose(); B.placa.material.map = texTexto(d ? `🏪 ${d.nome}` : "🏪 Livre", "#ffffff", d ? B.cor : "#5a6474", 512, 100, 46); B.placa.material.needsUpdate = true;
    B.peixes.clear(); (d ? d.of.slice(0, 6) : []).forEach((o, k) => { try { const sp = spritePeixe(o.k, .36, k % 2 === 1); sp.position.set(-1 + (k % 3) * 1, k < 3 ? 0 : .5, 0); B.peixes.add(sp); } catch {} });
  });
}
function checarBancaDupla() {
  if (FE.minha == null) return; const eu = meuIdPraca();
  for (const [id, o] of PRACA.outros) if (o && o.info && o.info.bt === FE.minha && (id === "h" || (eu !== "h" && id < eu))) { FE.minha = null; avisarOfertas(); toast(`🏪 ${o.info.nome} pegou essa barraca primeiro. Escolha outra!`); return; }
}
if (typeof montarIlhas3D === "function") { const _miM = montarIlhas3D; montarIlhas3D = function (s) { _miM(s); try { montarMercado(s); } catch (e) { console.error(e); } }; }
setInterval(() => { try { if (PRACA.on) { checarBancaDupla(); atualizarBancas(); } } catch (e) {} }, 1000);

/* ===================== Avisos grandes da pescaria e lista de quem está aqui (Pescaria 8) =====================
   t: "anun" ({tipo: "dragao"|"pegou", k: peixe, id?}): o dono repassa (1 a cada 2 s por pessoa) e cada um monta o texto no próprio aparelho (anuncioDaRede).
   👥 no alto: toca para ver quem está aqui, com nível de pescador, moedas e quanto do livro já pegou (info.nv e info.lv). */
function anunLimpo(d) { if (!d || !["dragao", "pegou"].includes(d.tipo) || typeof d.k !== "string" || d.k.length > 30) return null; const o = { tipo: d.tipo, k: d.k }; if (typeof d.id === "string" && /^an\d{1,9}$/.test(d.id)) o.id = d.id; return o; }
if (PRACA.rede) PRACA.rede.anuncio = d => { const m = anunLimpo(d); if (!m) return; if (PR.dono) { for (const c of PR.conns.values()) enviar(c.conn, { t: "anun", ...m, de: "h" }); } else if (PR.hostConn) enviar(PR.hostConn, { t: "anun", ...m }); };
{ const _dr = prDonoRecebe; prDonoRecebe = function (conn, d) {
  if (d && d.t === "anun") { let id = null, c = null; for (const [k, x] of PR.conns) if (x.conn === conn) { id = k; c = x; } const m = anunLimpo(d); if (!c || !m) return; const agora = Date.now(); if (agora - (c.ultAnun || 0) < 2000) return; c.ultAnun = agora;
    if (typeof anuncioDaRede === "function") anuncioDaRede(m, c.info ? c.info.nome : "Alguém"); for (const [k, o] of PR.conns) if (k !== id) enviar(o.conn, { t: "anun", ...m, de: id }); return; }
  return _dr(conn, d); }; }
{ const _mr = prMembroRecebe; prMembroRecebe = function (d) { if (d && d.t === "anun") { const m = anunLimpo(d); if (m && String(d.de) !== PR.meuId && typeof anuncioDaRede === "function") anuncioDaRede(m, nomeNaPraca(d.de)); return; } return _mr(d); }; }
const livroPct = () => { const aq = (G.peixes || {})[perfil()] || {}, l = PEIXES.filter(p => !p.chefe && p.z !== "especial"); return Math.round(100 * l.filter(p => aq[p.k]).length / l.length); };
{ const _pil = prInfoLimpa; prInfoLimpa = function (d) { const r = _pil(d); if (r && d) { const nv = Math.round(+d.nv), lv = Math.round(+d.lv); if (nv >= 0 && nv <= 999) r.nv = nv; if (lv >= 0 && lv <= 100) r.lv = lv; if (typeof tituloValido === "function" && tituloValido(d.tt)) r.tt = d.tt; } return r; }; }
if (PRACA.rede) { const _i3 = PRACA.rede.info; PRACA.rede.info = i => _i3({ ...(i || PR.info || {}), nv: typeof nivelPesca === "function" ? nivelPesca(perfil()) : 0, lv: livroPct(), tt: typeof tituloUsado === "function" ? tituloUsado(perfil()) : "" }); }
{ const _c3 = PRACA.conectar; PRACA.conectar = info => _c3({ ...(info || {}), nv: typeof nivelPesca === "function" ? nivelPesca(perfil()) : 0, lv: livroPct(), tt: typeof tituloUsado === "function" ? tituloUsado(perfil()) : "" }); }
function genteHTML() {
  const eu = { nome: perfil(), nv: nivelPesca(perfil()), moedas: Math.floor(G.banco[perfil()] || 0), lv: livroPct(), eu: true };
  const l = [eu, ...[...PRACA.outros.values()].filter(o => o && o.info).map(o => ({ nome: o.info.nome, nv: o.info.nv || 0, moedas: o.info.moedas || 0, lv: o.info.lv || 0 }))].sort((a, b) => b.nv - a.nv);
  return `<div class="mi-caixa"><p class="lb-sub">👥 Quem está aqui agora</p>${l.map(p => `<div class="pp-item" style="${p.eu ? "outline:2px solid #ffd23f;border-radius:10px" : ""}"><span class="aq-ic">🧍</span><div><b>${esc(p.nome)}</b><small>⭐ Nível ${p.nv} · 🪙 ${p.moedas.toLocaleString("pt-BR")} · 📖 ${p.lv}% do livro</small></div><span></span></div>`).join("")}</div>`;
}
if (typeof abrirPraca === "function") { const _apG = abrirPraca; abrirPraca = function () { const r = _apG.apply(this, arguments); const g = $("pr-gente"); if (g && !g.dataset.lista) { g.dataset.lista = "1"; g.style.cursor = "pointer"; g.setAttribute("role", "button"); g.addEventListener("click", () => abrirPainelPraca("👥 Quem está aqui", genteHTML)); } return r; }; }

/* ===================== Mundos publicados (pedido do Andre) =====================
   Quem publica um mundo no Criar Mundo guarda a cópia em G.mundosPub (fonte/jogo.html, bloco "Construir melhor e Publicar").
   Na Praça, cada um manda ao dono a lista (t: "mpi": [autor, id, em, vistas, apagado]); o dono responde com o que o outro não tem
   ("mpw": o mundo inteiro; "mpv": só as vistas) e pede o que ele não tem ("mpq"). Quem recebe confere tudo em receberMundoPub.
   Assim os mundos passam de celular em celular sem servidor. Até 3 mundos por vez, a cada 10 s. */
function mpComparar(l, enviarFn) {
  if (!Array.isArray(l) || typeof mundosPub !== "function") return;
  const deles = new Map(); for (const x of l.slice(0, 80)) if (Array.isArray(x)) deles.set(String(x[0]).slice(0, 16) + "|" + String(x[1]).slice(0, 20), { em: +x[2] || 0, v: +x[3] || 0 });
  let mandou = 0, pedir = [];
  for (const e of mundosPub()) { const o = deles.get(e.a + "|" + e.id);
    if ((!o || e.em > o.em) && mandou < 3) { enviarFn({ t: "mpw", m: mundoPubParaEnviar(e) }); mandou++; }
    else if (o && e.em === o.em && (e.v || 0) > o.v) enviarFn({ t: "mpv", a: e.a, id: e.id, em: e.em, v: e.v || 0 }); }
  for (const [k, o] of deles) { const [a, id] = k.split("|"), meu = acharPub(a, id); if ((!meu || o.em > meu.em) && pedir.length < 3) pedir.push([a, id]);
    else if (meu && o.em === meu.em && o.v > (meu.v || 0)) receberMundoPub({ a, id, em: o.em, v: o.v, ...(meu.x ? { x: 1 } : { b: meu.b, f: meu.f, modo: meu.modo, tempo: meu.tempo, ceu: meu.ceu, chao: meu.chao }) }); }
  if (pedir.length) enviarFn({ t: "mpq", l: pedir });
}
function mpRecebe(d, enviarFn) {
  if (!d || typeof mundosPub !== "function") return false;
  if (d.t === "mpi") { mpComparar(d.l, enviarFn); return true; }
  if (d.t === "mpw") { if (receberMundoPub(d.m)) { salvar(); if (G.tela === "mundos") reRender(); } return true; }
  if (d.t === "mpv") { const e = acharPub(String(d.a || ""), String(d.id || "")); if (e && !e.x) receberMundoPub({ ...mundoPubParaEnviar(e), em: +d.em || 0, v: d.v }); salvar(); return true; }
  if (d.t === "mpq") { if (Array.isArray(d.l)) for (const x of d.l.slice(0, 3)) { const e = Array.isArray(x) && acharPub(String(x[0]), String(x[1])); if (e) enviarFn({ t: "mpw", m: mundoPubParaEnviar(e) }); } return true; }
  return false;
}
{ const _dono = prDonoRecebe; prDonoRecebe = function (conn, d) { if (d && typeof d.t === "string" && d.t.startsWith("mp") && mpRecebe(d, m => enviar(conn, m))) return; return _dono(conn, d); }; }
{ const _membro = prMembroRecebe; prMembroRecebe = function (d) { if (d && typeof d.t === "string" && d.t.startsWith("mp") && mpRecebe(d, m => { if (PR.hostConn) enviar(PR.hostConn, m); })) return; return _membro(d); }; }
setInterval(() => { try { if (!PR.dono && PR.hostConn && PR.hostConn.open && typeof mundosPubIndice === "function") enviar(PR.hostConn, { t: "mpi", l: mundosPubIndice() }); } catch {} }, 10000);

/* rosto personalizado na Praça: só aceita um código conhecido (rostoValido em fonte/jogo.html) */
{ const _prInfoLimpaRo = prInfoLimpa; prInfoLimpa = function (d) { const i = _prInfoLimpaRo(d); if (i && d && typeof rostoValido === "function" && rostoValido(d.ro)) i.ro = d.ro; return i; }; }

/* ===================== Estúdio: roupas e acessórios dos jogadores (fonte/jogo.html, bloco "Estúdio") =====================
   👕 Roupa mandada para aprovar: fica em G.criacoes com est "fila" e vai para o celular do ADM (id fixo ADM_ROUPAS_ID, só ligado
      no aparelho onde o Painel de ADM foi aberto, G.admAparelho). Ele responde "rpRecebi" e a roupa vira "enviada".
      Aprovada, entra no roupas.json do site; recusada, o ADM avisa a loja de quem criou ("rpNao").
   🛒 Venda: quem compra paga na hora e manda "venda" para a loja de quem criou (LOJA_ID(G.lojaId)); quem criou soma uma vez só
      (G.pagRecebidos). Fica esperando (G.vendasPend) até os dois estarem com o jogo aberto.
   🎩 Acessórios publicados passam de celular em celular na Praça: "aci" (lista de ids) e "acw" (o acessório), conferidos por acValido. */
const ADM_ROUPAS_ID = PREFIXO + "adm-roupas", LOJA_ID = lj => PREFIXO + "loja-" + lj;
const EST = { adm: null, loja: null };
function falarComPeer(id, msg, aoResponder) {
  return new Promise(ok => {
    if (!AMG.peer || !AMG.peer.open) { ok(false); return; }
    let feito = false; const fim = v => { if (!feito) { feito = true; clearTimeout(t); if (AMG.peer && AMG.peer.off) AMG.peer.off("error", verErro); ok(v); } };
    const t = setTimeout(() => fim(false), 8000);
    const conn = AMG.peer.connect(id, { reliable: true, serialization: "json" });
    conn.on("open", () => { enviar(conn, msg); conn.on("data", d => { try { if (aoResponder) aoResponder(d); } catch {} fim(true); }); setTimeout(() => { try { conn.close(); } catch {} fim(!aoResponder); }, 3000); });
    conn.on("error", () => fim(false));
    function verErro(e) { if (e.type === "peer-unavailable" && (e.message || "").includes(id)) fim(false); }
    AMG.peer.on("error", verErro);
  });
}
function rpLigarFilaAdm() {   // o celular do pai recebe as roupas para aprovar
  if (typeof Peer === "undefined") return;
  if (G.admAparelho !== true) { if (EST.adm) { try { EST.adm.destroy(); } catch {} EST.adm = null; } return; }
  if (EST.adm) return;
  const p = new Peer(ADM_ROUPAS_ID, { debug: 0 }); EST.adm = p;
  p.on("connection", conn => conn.on("data", d => {
    if (!d || d.t !== "rpFila") return; const r = roupaValida(d.r); if (!r) return;
    const fila = roupasFila(); if (!fila.some(x => x.id === r.id && x.px === r.px) && !ROUPAS_SITE.lista.some(x => x.id === r.id && x.px === r.px)) {
      G.roupasFila = [...fila.filter(x => x.id !== r.id), r].slice(-40); salvar(); toast(`👕 ${r.a} mandou a roupa "${r.n}" para aprovar`); if (G.tela === "adm") reRenderEst(); }
    enviar(conn, { t: "rpRecebi", id: r.id });
  }));
  p.on("error", e => { if (e.type === "unavailable-id") { EST.adm = null; try { p.destroy(); } catch {} } });
  p.on("disconnected", () => { try { p.reconnect(); } catch {} });
}
function rpLigarLoja() {   // a loja de quem criou: recebe os pagamentos e as respostas do ADM
  if (typeof Peer === "undefined" || EST.loja || !criacoes().length) return;
  const p = new Peer(LOJA_ID(lojaIdMeu()), { debug: 0 }); EST.loja = p;
  p.on("connection", conn => conn.on("data", d => {
    if (!d || typeof d !== "object") return;
    const c = criacoes().find(x => x.id === String(d.id || ""));
    if (d.t === "venda" && c) {
      const pid = String(d.pid || "").slice(0, 30), v = Math.max(0, Math.min(200, Math.round(+d.v || 0))); G.pagRecebidos = G.pagRecebidos || [];
      if (pid && v && !G.pagRecebidos.includes(pid)) { G.pagRecebidos = [pid, ...G.pagRecebidos].slice(0, 300);
        G.banco[c.dono] = Math.round(((G.banco[c.dono] || 0) + v) * 10) / 10; salvar();
        toast(`🛒 Alguém comprou ${c.t === "r" ? "a sua roupa \"" + c.n + "\"" : "o seu acessório " + (AC_NOMES[c.n] || "")}: +${v} moedas para ${c.dono}!`); bip(880, .08); }
      enviar(conn, { t: "ok", pid }); return;
    }
    if (d.t === "rpNao" && c && c.t === "r" && c.est !== "aprovada") { c.est = "recusada"; salvar(); toast(`❌ O ADM não aprovou a roupa "${c.n}". Você pode mudar e mandar de novo.`); if (G.tela === "estudio") reRenderEst(); enviar(conn, { t: "ok" }); }
  }));
  p.on("error", e => { if (e.type === "unavailable-id") { EST.loja = null; try { p.destroy(); } catch {} } });
  p.on("disconnected", () => { try { p.reconnect(); } catch {} });
}
let rpEntregando = false;
async function rpEntregarFila() {
  if (rpEntregando) return; rpEntregando = true;
  try { rpLigarLoja();
    for (const c of criacoes().filter(x => x.t === "r" && x.est === "fila")) {
      await falarComPeer(ADM_ROUPAS_ID, { t: "rpFila", r: roupaParaRede(c) }, d => { if (d && d.t === "rpRecebi" && d.id === c.id) { c.est = "enviada"; salvar(); if (G.tela === "estudio") reRenderEst(); } });
    }
  } finally { rpEntregando = false; }
}
async function rpEntregarVendas() {
  for (const v of [...(G.vendasPend || [])]) {
    let ok = false; await falarComPeer(LOJA_ID(v.lj), { t: "venda", id: v.id, v: v.v, pid: v.pid }, d => { if (d && d.t === "ok") ok = true; });
    if (ok) { G.vendasPend = (G.vendasPend || []).filter(x => x.pid !== v.pid); salvar(); }
  }
}
async function rpEntregarAvisos() {
  for (const a of [...(G.rpAvisosPend || [])]) {
    let ok = false; await falarComPeer(LOJA_ID(a.lj), { t: "rpNao", id: a.id }, d => { if (d && d.t === "ok") ok = true; });
    if (ok) { G.rpAvisosPend = (G.rpAvisosPend || []).filter(x => x !== a); salvar(); }
  }
}
setTimeout(() => { rpLigarFilaAdm(); rpLigarLoja(); }, 3000);
setInterval(() => {
  if (document.hidden) return; rpLigarFilaAdm(); rpLigarLoja();
  if (criacoes().some(x => x.est === "fila")) rpEntregarFila();
  if ((G.vendasPend || []).length) rpEntregarVendas();
  if ((G.rpAvisosPend || []).length) rpEntregarAvisos();
}, 20000);
/* acessórios publicados passando na Praça */
function acessPubIndice() { return [...criacoes().filter(c => c.t === "a" && c.est === "pub"), ...acessCat()].slice(0, 80).map(a => [a.id, a.em || 0]); }
function acessPorIdPub(id) { const c = criacoes().find(x => x.id === id && x.t === "a" && x.est === "pub"); return c ? acParaRede({ ...c, a: c.dono }) : acessCat().find(x => x.id === id); }
function acessGuardar(a) {
  const x = acValido(a); if (!x || x.lj === lojaIdMeu()) return false;
  const l = acessCat(), i = l.findIndex(y => y.id === x.id); if (i >= 0 && l[i].em >= x.em) return false;
  if (i >= 0) l.splice(i, 1); l.unshift(x); G.acessCat = l.slice(0, 80); return true;
}
function acRecebe(d, enviarFn) {
  if (d.t === "aci" && Array.isArray(d.l)) {
    const deles = new Map(d.l.slice(0, 80).filter(Array.isArray).map(x => [String(x[0]).slice(0, 20), +x[1] || 0])); let mandou = 0; const pedir = [];
    for (const [id, em] of acessPubIndice()) { const o = deles.get(id); if ((o === undefined || em > o) && mandou < 4) { const a = acessPorIdPub(id); if (a) { enviarFn({ t: "acw", a }); mandou++; } } }
    for (const [id, em] of deles) { const meu = acessPubIndice().find(x => x[0] === id); if ((!meu || em > meu[1]) && pedir.length < 4) pedir.push(id); }
    if (pedir.length) enviarFn({ t: "acq", l: pedir }); return true;
  }
  if (d.t === "acw") { if (acessGuardar(d.a)) { salvar(); if (G.tela === "estudio") reRenderEst(); } return true; }
  if (d.t === "acq" && Array.isArray(d.l)) { for (const id of d.l.slice(0, 4)) { const a = acessPorIdPub(String(id)); if (a) enviarFn({ t: "acw", a }); } return true; }
  return false;
}
{ const _donoAc = prDonoRecebe; prDonoRecebe = function (conn, d) { if (d && typeof d.t === "string" && /^ac[wiq]$/.test(d.t) && acRecebe(d, m => enviar(conn, m))) return; return _donoAc(conn, d); }; }
{ const _membroAc = prMembroRecebe; prMembroRecebe = function (d) { if (d && typeof d.t === "string" && /^ac[wiq]$/.test(d.t) && acRecebe(d, m => { if (PR.hostConn) enviar(PR.hostConn, m); })) return; return _membroAc(d); }; }
function acessEspalhar() { try { if (!PR.dono && PR.hostConn && PR.hostConn.open) enviar(PR.hostConn, { t: "aci", l: acessPubIndice() }); } catch {} }
setInterval(acessEspalhar, 10000);
/* na Praça: a roupa só vai se o ADM já aprovou (está no roupas.json); o acessório é conferido peça por peça */
{ const _prInfoLimpaEst = prInfoLimpa; prInfoLimpa = function (d) { const i = _prInfoLimpaEst(d); if (!i || !d) return i;
  const rp = String(d.rp || ""); if (rp && ROUPAS_SITE.lista.some(x => x.id === rp)) i.rp = rp;
  const ac = acValido(d.ac); if (ac) i.ac = ac;
  return i; }; }

/* ===================== Denunciar e bloquear (pedido do Andre, com fotos de outro jogo) =====================
   🚩 Denunciar: escolhe o motivo numa lista (sem texto livre). A denúncia vai pela rede para o celular do ADM
      (o mesmo do Painel de ADM que recebe as roupas, ADM_ROUPAS_ID, t: "den") e espera em G.denPend até chegar.
      Vai só: apelido de quem denunciou, o que foi denunciado (apelido, mundo ou acessório), o motivo, onde
      e as últimas frases prontas que a pessoa falou (números de FRASES). Nada de foto, áudio ou texto livre.
   🚫 Bloquear: vale só neste celular (G.bloq). Jogador bloqueado some da Praça e não fala com você; amigo bloqueado
      sai da lista e as mensagens e pedidos dele são ignorados; mundo e acessório bloqueados somem das listas.
   No ADM: aba "🚩 Denúncias" com tudo o que chegou (G.denAdm). */
const DEN_MOTIVOS = ["🤬 Falou coisa feia", "😠 Está me incomodando", "🏷️ Nome feio", "🕵️ Pediu meus dados (nome, escola, telefone)", "🎨 Criou coisa feia (mundo, roupa ou acessório)", "💸 Pediu dinheiro de verdade", "😢 Foi malvado comigo", "❓ Outra coisa"];
const DEN_TIPOS = { jogador: "🧍 Jogador", amigo: "👥 Amigo", mundo: "🌍 Mundo", acess: "🎩 Acessório", roupa: "👕 Roupa" };
const DEN = { falas: {}, alvo: null, motivo: -1, bloquear: true };
const bloqueios = () => (G.bloq = Array.isArray(G.bloq) ? G.bloq : []);
function bloqueado(t, k) { k = String(k || "").toLowerCase(); return !!k && bloqueios().some(b => b.t === t && String(b.k).toLowerCase() === k); }
function bloquear(t, k, n) {
  if (!k || bloqueado(t, k)) return; G.bloq = [{ t, k: String(k).slice(0, 40), n: String(n || k).slice(0, 30), em: Date.now() }, ...bloqueios()].slice(0, 100);
  if (t === "amigo") { G.amigos = amigos().filter(a => a.codigo !== k); G.amigoPedidos = pedidos().filter(p => p.codigo !== k); }
  if (t === "acess") G.acessCat = acessCat().filter(a => a.id !== k);
  salvar();
}
function desbloquear(i) { const l = bloqueios(); if (l[i]) { l.splice(i, 1); salvar(); } }
/* quem fala na Praça: guarda as últimas frases de cada um (para ir junto na denúncia) e não mostra quem foi bloqueado */
{ const _mostrarFalaDen = mostrarFala; mostrarFala = function (id, d, eu) {
    if (!eu) { const o = PRACA.outros.get(String(id)), n = o && o.info && o.info.nome; if (n) {
      if (bloqueado("nome", n)) return;
      const l = DEN.falas[n] = DEN.falas[n] || []; if (Number.isInteger(d.f)) { l.push(d.f); if (l.length > 5) l.shift(); } } }
    return _mostrarFalaDen.apply(this, arguments); }; }
/* bloqueados somem da Praça; e guarda quem esteve perto há pouco (para a tela de denúncia) */
setInterval(() => { try {
  if (typeof PRACA === "undefined" || !PRACA.on || !PRACA.outros) return;
  G.denVistos = Array.isArray(G.denVistos) ? G.denVistos : [];
  for (const o of PRACA.outros.values()) { const n = o && o.info && o.info.nome; if (!n) continue;
    if (o.m && o.m.g) o.m.g.visible = !bloqueado("nome", n);
    const i = G.denVistos.findIndex(v => v.n === n); if (i >= 0) G.denVistos.splice(i, 1); G.denVistos.unshift({ n, em: Date.now() }); }
  G.denVistos = G.denVistos.filter(v => Date.now() - v.em < 3 * 86400000).slice(0, 20);
} catch {} }, 1000);
/* amigo bloqueado: ignora tudo que vem dele */
{ const _amigoRecebeDen = amigoRecebe; amigoRecebe = (conn, d) => { const de = limparCodigoAmigo(d && d.de); if (de && bloqueado("amigo", de)) return; return _amigoRecebeDen(conn, d); }; }
/* mundo e acessório bloqueados somem das listas */
if (typeof pubAtivos === "function") { const _pubAtivosDen = pubAtivos; pubAtivos = function () { return _pubAtivosDen.apply(this, arguments).filter(e => !bloqueado("mundo", e.a + "|" + e.id) && !bloqueado("nome", e.a)); }; }
{ const _acessGuardarDen = acessGuardar; acessGuardar = function (a) { if (a && bloqueado("acess", a.id)) return false; return _acessGuardarDen(a); }; }
/* ---------- janela de denúncia ---------- */
function abrirDenuncia(alvo) {
  DEN.alvo = alvo; DEN.motivo = -1; DEN.bloquear = alvo.tipo !== "roupa";
  let box = $("den-box"); if (!box) { box = document.createElement("div"); box.id = "den-box"; box.className = "den-box"; document.body.append(box); }
  desenharDenuncia();
}
function desenharDenuncia() {
  const box = $("den-box"), a = DEN.alvo; if (!box || !a) return;
  const hoje = denunciasHoje();
  box.innerHTML = `<div class="den" role="dialog" aria-label="Denunciar">
    <h2>🚩 Denunciar</h2>
    <p class="den-alvo">${DEN_TIPOS[a.tipo] || ""}: <b>${esc(a.nome)}</b></p>
    ${hoje >= 10 ? `<p class="den-aviso">Você já mandou 10 denúncias hoje. Amanhã dá para mandar mais. Se for urgente, chame um adulto agora.</p>` : `
    <p class="den-sub">O que aconteceu?</p>
    <div class="den-motivos">${DEN_MOTIVOS.map((m, i) => `<button type="button" class="den-mot${DEN.motivo === i ? " on" : ""}" data-den="mot" data-i="${i}" aria-pressed="${DEN.motivo === i}">${m}</button>`).join("")}</div>
    ${a.tipo !== "roupa" ? `<label class="den-bloq"><input type="checkbox" data-den="bloq" ${DEN.bloquear ? "checked" : ""}> 🚫 Bloquear também (${a.tipo === "mundo" ? "o mundo some da sua lista" : a.tipo === "acess" ? "o acessório some da loja" : "você não vê nem ouve mais essa pessoa"})</label>` : ""}`}
    <p class="den-dica">A denúncia vai para o ADM. Ninguém fica sabendo que foi você. Se alguém te deixar triste ou com medo, conte também para um adulto.</p>
    <div class="den-bts">${hoje < 10 ? `<button type="button" class="den-ok" data-den="enviar" ${DEN.motivo < 0 ? "disabled" : ""}>Mandar denúncia</button>` : ""}<button type="button" class="den-nao" data-den="fechar">Cancelar</button></div>
  </div>`;
  box.querySelectorAll("[data-den]").forEach(el => el.addEventListener(el.type === "checkbox" ? "change" : "click", e => {
    const k = el.dataset.den; e.stopPropagation();
    if (k === "mot") { DEN.motivo = +el.dataset.i; desenharDenuncia(); }
    else if (k === "bloq") DEN.bloquear = el.checked;
    else if (k === "fechar") fecharDenuncia();
    else if (k === "enviar") mandarDenuncia();
  }));
}
function fecharDenuncia() { const b = $("den-box"); if (b) b.remove(); DEN.alvo = null; }
function denunciasHoje() { const d = new Date().toDateString(); return (G.denuncias || []).filter(x => new Date(x.em).toDateString() === d).length; }
function mandarDenuncia() {
  const a = DEN.alvo; if (!a || DEN.motivo < 0 || denunciasHoje() >= 10) return;
  const fr = a.tipo === "amigo" ? conversa(a.ref).filter(m => m.ele && Number.isInteger(m.f)).slice(-5).map(m => m.f) : (DEN.falas[a.nome] || []).slice(-5);
  const d = { id: "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), em: Date.now(), de: perfil(), tipo: a.tipo, nome: String(a.nome).slice(0, 30), ref: String(a.ref || "").slice(0, 40), m: DEN.motivo, onde: String(a.onde || "").slice(0, 30), fr };
  G.denuncias = [{ ...d, est: "esperando" }, ...(G.denuncias || [])].slice(0, 30);
  G.denPend = [...(G.denPend || []), d].slice(-30);
  if (DEN.bloquear && a.tipo !== "roupa") bloquear(a.tipo === "jogador" ? "nome" : a.tipo, a.tipo === "jogador" ? a.nome : a.ref, a.nome);
  salvar(); fecharDenuncia();
  toast(DEN.bloquear && a.tipo !== "roupa" ? "🚩 Denúncia mandada e 🚫 bloqueado. Obrigado por avisar!" : "🚩 Denúncia mandada. Obrigado por avisar!");
  if (G.admAparelho === true) denGuardarAdm(d); else entregarDenuncias();
  if (G.tela !== "praca") reRender();
}
let denEntregando = false;
async function entregarDenuncias() {
  if (denEntregando || !(G.denPend || []).length || typeof falarComPeer !== "function") return; denEntregando = true;
  try { for (const d of [...G.denPend]) {
    let ok = false; await falarComPeer(ADM_ROUPAS_ID, { t: "den", d }, r => { if (r && r.t === "denOk" && r.id === d.id) ok = true; });
    if (ok) { G.denPend = (G.denPend || []).filter(x => x.id !== d.id); const m = (G.denuncias || []).find(x => x.id === d.id); if (m) m.est = "entregue"; salvar(); if (G.tela === "denunciar") reRender(); }
  } } finally { denEntregando = false; }
}
setInterval(entregarDenuncias, 20000); setTimeout(entregarDenuncias, 4000);
function denLimpa(d) {
  if (!d || typeof d !== "object") return null;
  const m = Math.round(+d.m); if (!(m >= 0 && m < DEN_MOTIVOS.length) || !DEN_TIPOS[d.tipo]) return null;
  return { id: String(d.id || "").replace(/[^a-z0-9]/gi, "").slice(0, 20), em: Math.min(Date.now(), +d.em || Date.now()), de: limparNomeAmigo(d.de) || "?", tipo: d.tipo, nome: limparNomeAmigo(d.nome) || "?",
    ref: String(d.ref || "").slice(0, 40), m, onde: String(d.onde || "").replace(/[^\p{L}\p{N} ]/gu, "").slice(0, 30), fr: (Array.isArray(d.fr) ? d.fr : []).filter(f => Number.isInteger(f) && FRASES[f]).slice(0, 5) };
}
function denGuardarAdm(d) {
  const x = denLimpa(d); if (!x || !x.id) return false;
  G.denAdm = Array.isArray(G.denAdm) ? G.denAdm : []; if (G.denAdm.some(y => y.id === x.id)) return true;
  G.denAdm = [x, ...G.denAdm].slice(0, 60); salvar(); toast(`🚩 Chegou uma denúncia: ${x.nome}`); if (G.tela === "adm") reRender(); return true;
}
/* o celular do ADM recebe as denúncias pelo mesmo id das roupas */
function denOuvirAdm(p) { if (!p || p._den) return; p._den = 1; p.on("connection", conn => conn.on("data", d => { if (d && d.t === "den") { if (denGuardarAdm(d.d)) enviar(conn, { t: "denOk", id: String((d.d || {}).id || "") }); } })); }
{ const _rpLigarFilaAdmDen = rpLigarFilaAdm; rpLigarFilaAdm = function () { const r = _rpLigarFilaAdmDen.apply(this, arguments); denOuvirAdm(EST.adm); return r; }; }
denOuvirAdm(EST.adm);
/* ---------- botões nos lugares ---------- */
genteHTML = function () {
  const eu = { nome: perfil(), nv: nivelPesca(perfil()), moedas: Math.floor(G.banco[perfil()] || 0), lv: livroPct(), eu: true };
  const l = [eu, ...[...PRACA.outros.entries()].filter(([, o]) => o && o.info).map(([id, o]) => ({ id, nome: o.info.nome, nv: o.info.nv || 0, moedas: o.info.moedas || 0, lv: o.info.lv || 0 }))].sort((a, b) => b.nv - a.nv);
  return `<div class="mi-caixa"><p class="lb-sub">👥 Quem está aqui agora</p>${l.map(p => { const bl = !p.eu && bloqueado("nome", p.nome);
    return `<div class="pp-item" style="${p.eu ? "outline:2px solid #ffd23f;border-radius:10px" : bl ? "opacity:.55" : ""}"><span class="aq-ic">${bl ? "🚫" : "🧍"}</span><div><b>${esc(p.nome)}</b><small>⭐ Nível ${p.nv} · 🪙 ${p.moedas.toLocaleString("pt-BR")} · 📖 ${p.lv}% do livro</small></div>
      ${p.eu ? "<span></span>" : `<div class="pp-col"><button type="button" class="lb-comprar lb-comprar-p den-pq" data-a="denAbrir" data-tipo="jogador" data-n="${esc(p.nome)}" data-r="${esc(p.id)}" data-onde="${PRACA.modo === "pesca" ? "Pescaria" : "Praça"}" aria-label="Denunciar ${esc(p.nome)}">🚩</button>${bl ? `<button type="button" class="lb-comprar lb-comprar-p den-pq" data-a="denDesbloquearNome" data-n="${esc(p.nome)}">Desbloquear</button>` : ""}</div>`}</div>`; }).join("")}
    <p class="lb-sub" style="font-size:13px">🚩 denuncia para o ADM. Quem você bloqueia some daqui e não fala mais com você.</p></div>`;
};
{ const _telaConversaDen = TELAS.conversa; TELAS.conversa = () => { const h = _telaConversaDen(), a = amigos().find(x => x.codigo === AMG.com); if (!a || !h) return h;
    return h.replace(/<\/section>\s*$/, `<div class="den-linha"><button type="button" class="lb-pill" data-a="denAbrir" data-tipo="amigo" data-n="${esc(a.nome)}" data-r="${esc(a.codigo)}" data-onde="Conversa">🚩 Denunciar</button><button type="button" class="lb-pill" data-a="denBloquearAmigo" data-c="${esc(a.codigo)}">${AMG.bloqConf === a.codigo ? "Bloquear mesmo?" : "🚫 Bloquear"}</button></div></section>`); }; }
if (TELAS.mundos) { const _telaMundosDen = TELAS.mundos; TELAS.mundos = () => _telaMundosDen().replace(/(<button class="btn ok small" data-a="mundoPubJogar" data-k="([^"]*)">▶️ Jogar<\/button>)/g, (s, b, k) => { const [a] = String(k).split("|");
    return `${b}<button class="btn ghost small" data-a="denAbrir" data-tipo="mundo" data-n="Mundo de ${a}" data-r="${k}" data-onde="Mundos publicados" aria-label="Denunciar este mundo">🚩</button>`; }); }
Object.assign(acoes, {
  denAbrir(el) { abrirDenuncia({ tipo: el.dataset.tipo, nome: el.dataset.n, ref: el.dataset.r, onde: el.dataset.onde }); },
  denDesbloquearNome(el) { const i = bloqueios().findIndex(b => b.t === "nome" && b.k.toLowerCase() === String(el.dataset.n).toLowerCase()); desbloquear(i); toast("Desbloqueado"); },
  denBloquearAmigo(el) { const c = el.dataset.c, a = amigos().find(x => x.codigo === c); if (!a) return;
    if (AMG.bloqConf !== c) { AMG.bloqConf = c; reRender(); setTimeout(() => { if (AMG.bloqConf === c) { AMG.bloqConf = null; reRender(); } }, 3000); return; }
    AMG.bloqConf = null; bloquear("amigo", c, a.nome); toast(`🚫 ${a.nome} foi bloqueado`); ir("amigos"); },
  denDesbloquear(el) { desbloquear(+el.dataset.i); reRender(); },
  denunciar() { ir("denunciar"); },
});
/* ---------- tela "Denunciar ou bloquear" (pelo Menu ☰) ---------- */
TELAS.denunciar = () => {
  const vistos = (G.denVistos || []).filter(v => v.n !== perfil()), am = amigos(), mundos = typeof pubAtivos === "function" ? pubAtivos(true).slice(0, 15) : [], ac = acessCat().slice(0, 15);
  const linha = (tipo, n, r, onde, sub) => `<div class="pp-item"><span class="aq-ic">${(DEN_TIPOS[tipo] || "🚩").split(" ")[0]}</span><div><b>${esc(n)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</div><button type="button" class="lb-comprar lb-comprar-p" data-a="denAbrir" data-tipo="${tipo}" data-n="${esc(n)}" data-r="${esc(r)}" data-onde="${esc(onde)}">🚩 Denunciar</button></div>`;
  const bl = bloqueios(), minhas = G.denuncias || [];
  return `
  <section data-fundo="${fundoAtual()}" class="bgf lobby" aria-label="Denunciar ou bloquear">
    <div class="lb-top"><button class="lb-pill" data-a="voltarLobby">← Voltar</button></div>
    <h1 class="lb-title" style="font-size:32px">🚩 Denunciar ou bloquear</h1>
    <div class="card den-card"><p>Alguém foi chato, falou coisa feia ou pediu seus dados? Escolha a pessoa (ou o mundo) e conte o que aconteceu. A denúncia vai para o ADM e ninguém fica sabendo que foi você.</p>
      <p>Dá para denunciar também na Praça (toque no 👥 número de pessoas) e na conversa com um amigo.</p></div>
    <div class="card den-card"><h3>🧍 Quem você viu na Praça</h3>${vistos.length ? vistos.map(v => linha("jogador", v.n, "", "Praça", "visto " + quandoFoi(v.em))).join("") : `<p class="dim">Ninguém ainda.</p>`}</div>
    ${am.length ? `<div class="card den-card"><h3>👥 Amigos</h3>${am.map(a => linha("amigo", a.nome, a.codigo, "Amigos", "")).join("")}</div>` : ""}
    ${mundos.length ? `<div class="card den-card"><h3>🌍 Mundos publicados</h3>${mundos.map(e => linha("mundo", "Mundo de " + e.a, e.a + "|" + e.id, "Mundos publicados", `👁 ${e.v || 0} vistas`)).join("")}</div>` : ""}
    ${ac.length ? `<div class="card den-card"><h3>🎩 Acessórios da loja</h3>${ac.map(x => linha("acess", (AC_NOMES[x.n] || "Acessório") + " de " + x.a, x.id, "Loja dos jogadores", "")).join("")}</div>` : ""}
    <div class="card den-card"><h3>🚫 Bloqueados neste celular</h3>${bl.length ? bl.map((b, i) => `<div class="pp-item"><span class="aq-ic">🚫</span><div><b>${esc(b.n)}</b><small>${b.t === "nome" ? "jogador" : b.t === "amigo" ? "amigo" : b.t === "mundo" ? "mundo" : "acessório"}</small></div><button type="button" class="lb-comprar lb-comprar-p" data-a="denDesbloquear" data-i="${i}">Desbloquear</button></div>`).join("") : `<p class="dim">Ninguém bloqueado.</p>`}</div>
    ${minhas.length ? `<div class="card den-card"><h3>📨 Suas denúncias</h3>${minhas.slice(0, 10).map(d => `<div class="pp-item"><span class="aq-ic">🚩</span><div><b>${esc(d.nome)}</b><small>${esc(DEN_MOTIVOS[d.m] || "")} · ${d.est === "entregue" ? "✔ o ADM recebeu" : "⏳ esperando o ADM ficar online"}</small></div><span></span></div>`).join("")}</div>` : ""}
  </section>`;
};
TELAS_COM_MUSICA.push("denunciar");
/* Menu ☰ e Ajuda ganham o "Denunciar" */
if (typeof menuMMHTML === "function") { const _menuDen = menuMMHTML; menuMMHTML = function () { return _menuDen().replace('<button type="button" class="mmn-it" data-a="ajuda">', '<button type="button" class="mmn-it" data-a="denunciar"><span aria-hidden="true">🚩</span><b>Denunciar ou bloquear</b></button><button type="button" class="mmn-it" data-a="ajuda">'); }; }
if (TELAS.ajuda) { const _ajudaDen = TELAS.ajuda; TELAS.ajuda = () => _ajudaDen().replace('<p>🙋 Se alguma', '<p>🚩 Alguém foi chato? Use <b>Denunciar ou bloquear</b> no menu ☰, no 👥 da Praça ou na conversa. Bloqueado, a pessoa some e não fala mais com você.</p>\n      <p>🙋 Se alguma'); }
/* ---------- ADM: aba Denúncias ---------- */
if (TELAS.adm) { const _admDen = TELAS.adm; TELAS.adm = () => {
    let h = _admDen(); if (!h) return h; const l = Array.isArray(G.denAdm) ? G.denAdm : [];
    h = h.replace(/(data-aba="roupas"[^>]*>[^<]*<\/button>)/, `$1<button type="button" role="tab" class="ed-aba" data-a="admAba" data-aba="den" aria-selected="${ADM.aba === "den"}">🚩 Denúncias${l.length ? " (" + l.length + ")" : ""}</button>`);
    if (ADM.aba === "den") h = h.replace('<div class="card adm" style="background:rgba(11,27,51,.6)"></div>', `<div class="card adm" style="background:rgba(11,27,51,.6)">${admDenHTML()}</div>`);
    return h; }; }
function admDenHTML() {
  const l = Array.isArray(G.denAdm) ? G.denAdm : [];
  return `<h3>🚩 Denúncias</h3><p class="dim" style="font-size:14px">Chegam neste celular (o mesmo que recebe as roupas) quando os dois estão com o jogo aberto. Bloquear aqui vale só neste celular. Para tirar um mundo ou um acessório de todo mundo, peça ao Claude no chat.</p>
  ${l.length ? l.map((d, i) => `<div class="den-adm"><b>${DEN_TIPOS[d.tipo] || ""}: ${esc(d.nome)}</b><small>${new Date(d.em).toLocaleString("pt-BR")} · ${esc(d.onde || "")} · denunciado por ${esc(d.de)}</small>
    <div>${esc(DEN_MOTIVOS[d.m] || "")}</div>${d.fr.length ? `<div class="dim" style="font-size:13px">💬 Últimas frases: ${d.fr.map(f => "“" + esc(FRASES[f]) + "”").join(", ")}</div>` : ""}
    <div class="row"><button class="btn small ok" data-a="admDenVisto" data-i="${i}">✔ Visto</button>${d.tipo !== "roupa" ? `<button class="btn small" data-a="admDenBloq" data-i="${i}">🚫 Bloquear aqui</button>` : ""}</div></div>`).join("") : `<p class="dim">Nenhuma denúncia. 🎉</p>`}`;
}
Object.assign(acoes, {
  admDenVisto(el) { const l = G.denAdm || []; l.splice(+el.dataset.i, 1); salvar(); reRender(); },
  admDenBloq(el) { const d = (G.denAdm || [])[+el.dataset.i]; if (!d) return; bloquear(d.tipo === "jogador" ? "nome" : d.tipo, d.tipo === "jogador" ? d.nome : d.ref, d.nome); toast("🚫 Bloqueado neste celular"); reRender(); },
});
(() => { const st = document.createElement("style"); st.textContent = `
.den-box{position:fixed;inset:0;z-index:3000;background:rgba(5,10,25,.7);display:grid;place-items:center;padding:16px}
.den{background:#1d2028;color:#fff;border:2px solid #ff4d6d;border-radius:18px;padding:16px;width:min(440px,100%);max-height:calc(100dvh - 32px);overflow-y:auto;display:flex;flex-direction:column;gap:8px}
.den h2{margin:0;font-size:24px}.den-alvo{margin:0}.den-sub{margin:4px 0 0;font-weight:800}
.den-motivos{display:grid;gap:6px}
.den-mot{text-align:left;border:2px solid #353b47;background:#262a33;color:#fff;border-radius:12px;padding:10px;font:inherit;cursor:pointer}
.den-mot.on{border-color:#ff4d6d;background:#3a2030}
.den-bloq{display:flex;gap:8px;align-items:center;font-weight:700;font-size:15px}.den-bloq input{width:22px;height:22px}
.den-dica{font-size:13px;color:#b8c0cc;margin:0}.den-aviso{background:#3a2030;border-radius:10px;padding:10px}
.den-bts{display:flex;gap:8px}.den-bts button{flex:1;border:0;border-radius:12px;padding:12px;font:inherit;font-weight:800;cursor:pointer}
.den-ok{background:#ff4d6d;color:#fff}.den-ok:disabled{opacity:.45;cursor:default}.den-nao{background:#353b47;color:#fff}
.den-linha{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.den-card{background:rgba(11,27,51,.7);color:#fff}.den-card h3{margin:0 0 6px}
.den-pq{min-width:44px}
.den-adm{border-top:1px solid rgba(255,255,255,.15);padding:8px 0;display:flex;flex-direction:column;gap:4px}.den-adm small{opacity:.8}
`; document.head.appendChild(st); })();

/* ===================== Pessoas: adicionar amizade, denunciar e bloquear (pedido do Andre, com foto de outro jogo) =====================
   Na lista 👥 da Praça e da Pescaria, cada pessoa tem ➕ Amizade, 🚩 Denunciar e 🚫 Bloquear.
   O pedido de amizade vai pela rede da Praça (t: "feira", acao "amz", levando o meu código de amigo só para aquela pessoa).
   Quem recebe vê o pedido em Amigos (com Aceitar e Recusar); aceitando, responde pela Praça ("amzOk", com o código dele)
   e também pelo jeito normal dos amigos. Pedido de quem você bloqueou é ignorado. Um pedido por pessoa a cada 60 s. */
const PSA = { pedi: {}, bloqConf: null };   // pedi[nome minúsculo] = quando pedi
const pedidoNome = n => String(n || "").toLowerCase();
function amigoPeloNome(n) { const k = pedidoNome(n); return amigos().find(a => pedidoNome(a.nome) === k); }
function pedirAmizadePraca(id, nome) {
  if (amigoPeloNome(nome)) { toast("Vocês já são amigos"); return; }
  const k = pedidoNome(nome); if (PSA.pedi[k] && Date.now() - PSA.pedi[k] < 60000) { toast("Pedido já enviado. Espere a resposta."); return; }
  if (!feiraEnviar(String(id), { acao: "amz", c: meuCodigoAmigo(), av: avatarDe(perfil()) })) { toast("Não deu para mandar agora"); return; }
  PSA.pedi[k] = Date.now(); toast(`➕ Pedido de amizade enviado para ${limparNomeAmigo(nome)}`); if (typeof ligarAmigos === "function") ligarAmigos();
}
{ const _feiraRecebeAmz = feiraRecebe;
  feiraRecebe = function (d) {
    if (d && (d.acao === "amz" || d.acao === "amzOk")) {
      const de = String(d.de || ""), quem = nomeNaPraca(de), c = limparCodigoAmigo(d.c);
      if (c.length !== 6 || c === meuCodigoAmigo() || bloqueado("nome", quem) || bloqueado("amigo", c)) return;
      if (d.acao === "amz") {
        if (ehAmigo(c)) { feiraEnviar(de, { acao: "amzOk", c: meuCodigoAmigo() }); return; }
        const av = d.av && typeof d.av === "object" && avValido(d.av.i) && AV_CORES.includes(d.av.cor) ? { i: d.av.i, cor: d.av.cor } : null;
        G.amigoPedidos = [{ codigo: c, nome: limparNomeAmigo(quem) || "Alguém", em: Date.now(), av, pr: de }, ...pedidos().filter(p => p.codigo !== c)].slice(0, 10); salvar();
        toast(`➕ ${quem} quer ser seu amigo`, "Ver", () => { if (typeof fecharPraca === "function" && PRACA.on) fecharPraca(false); ir("amigos"); }); bip(880, .08);
        if (typeof atualizarPainelPraca === "function") try { atualizarPainelPraca(); } catch {}
        return;
      }
      const k = pedidoNome(quem); if (!PSA.pedi[k]) return;   // só aceita resposta de quem eu pedi
      delete PSA.pedi[k]; if (guardarAmigo(c, quem)) { toast(`🎉 ${quem} agora é seu amigo!`); if (typeof sfxVitoria === "function") sfxVitoria(); }
      if (typeof atualizarPainelPraca === "function") try { atualizarPainelPraca(); } catch {}
      return;
    }
    return _feiraRecebeAmz(d);
  };
}
/* aceitar um pedido que veio da Praça também responde pela Praça (se a pessoa ainda está lá) */
{ const _aceitarAmz = acoes.aceitarAmigo;
  acoes.aceitarAmigo = function (el) { const p = pedidos().find(x => x.codigo === el.dataset.c); const r = _aceitarAmz.apply(this, arguments);
    if (p && p.pr && PRACA.on) feiraEnviar(p.pr, { acao: "amzOk", c: meuCodigoAmigo() }); return r; }; }
/* resposta "aceito" pelo jeito normal, de alguém que eu pedi na Praça */
{ const _amigoRecebeAmz = amigoRecebe;
  amigoRecebe = function (conn, d) {
    if (d && d.t === "aceito") { const c = limparCodigoAmigo(d.de), k = pedidoNome(limparNomeAmigo(d.nome)); if (c.length === 6 && !ehAmigo(c) && PSA.pedi[k] && !bloqueado("amigo", c)) { delete PSA.pedi[k]; AMG.esperandoAceite = c; } }
    return _amigoRecebeAmz(conn, d);
  };
}
/* a lista de pessoas ganha os três botões */
genteHTML = function () {
  const eu = { nome: perfil(), nv: nivelPesca(perfil()), moedas: Math.floor(G.banco[perfil()] || 0), lv: livroPct(), eu: true };
  const l = [eu, ...[...PRACA.outros.entries()].filter(([, o]) => o && o.info).map(([id, o]) => ({ id, nome: o.info.nome, nv: o.info.nv || 0, moedas: o.info.moedas || 0, lv: o.info.lv || 0 }))].sort((a, b) => b.nv - a.nv);
  const onde = PRACA.modo === "pesca" ? "Pescaria" : "Praça";
  return `<div class="mi-caixa"><p class="lb-sub">👥 Pessoas aqui agora (${l.length})</p>${l.map(p => {
    if (p.eu) return `<div class="ps-pessoa ps-eu"><span class="aq-ic">🧍</span><div class="ps-info"><b>${esc(p.nome)} (você)</b><small>⭐ Nível ${p.nv} · 🪙 ${p.moedas.toLocaleString("pt-BR")} · 📖 ${p.lv}%</small></div></div>`;
    const bl = bloqueado("nome", p.nome), am = amigoPeloNome(p.nome), pedi = PSA.pedi[pedidoNome(p.nome)] && Date.now() - PSA.pedi[pedidoNome(p.nome)] < 600000, n = esc(p.nome);
    const amz = bl ? "" : am ? `<span class="ps-tag">✔ Amigo</span>` : pedi ? `<span class="ps-tag ps-esp">⏳ Pedido enviado</span>` : `<button type="button" class="ps-bt ps-amz" data-a="psAmizade" data-r="${esc(p.id)}" data-n="${n}">➕ Amizade</button>`;
    return `<div class="ps-pessoa${bl ? " ps-bloq" : ""}"><span class="aq-ic">${bl ? "🚫" : "🧍"}</span><div class="ps-info"><b>${n}</b><small>⭐ Nível ${p.nv} · 🪙 ${p.moedas.toLocaleString("pt-BR")} · 📖 ${p.lv}%</small></div>
      <div class="ps-bts">${amz}<button type="button" class="ps-bt ps-ic" data-a="denAbrir" data-tipo="jogador" data-n="${n}" data-r="${esc(p.id)}" data-onde="${onde}" aria-label="Denunciar ${n}" title="Denunciar">🚩</button>${bl
        ? `<button type="button" class="ps-bt" data-a="denDesbloquearNome" data-n="${n}">Desbloquear</button>`
        : `<button type="button" class="ps-bt ps-ic${PSA.bloqConf === p.nome ? " ps-conf" : ""}" data-a="psBloquear" data-n="${n}" aria-label="Bloquear ${n}" title="Bloquear">${PSA.bloqConf === p.nome ? "Bloquear?" : "🚫"}</button>`}</div></div>`; }).join("")}
    <p class="lb-sub" style="font-size:13px">➕ pede amizade · 🚩 denuncia para o ADM · 🚫 bloqueia (some daqui e não fala mais com você). Só adicione quem você conhece.</p></div>`;
};
Object.assign(acoes, {
  psAmizade(el) { pedirAmizadePraca(el.dataset.r, el.dataset.n); if (typeof atualizarPainelPraca === "function") try { atualizarPainelPraca(); } catch {} },
  psBloquear(el) { const n = el.dataset.n;
    if (PSA.bloqConf !== n) { PSA.bloqConf = n; setTimeout(() => { if (PSA.bloqConf === n) { PSA.bloqConf = null; try { atualizarPainelPraca(); } catch {} } }, 3000); }
    else { PSA.bloqConf = null; bloquear("nome", n, n); toast(`🚫 ${n} foi bloqueado`); }
    if (typeof atualizarPainelPraca === "function") try { atualizarPainelPraca(); } catch {} },
});
{ const st = document.createElement("style"); st.textContent = `
.ps-pessoa{display:flex;align-items:center;gap:10px;padding:9px 10px;margin:6px 0;border-radius:12px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1)}
.ps-pessoa.ps-eu{outline:2px solid #ffd23f}.ps-pessoa.ps-bloq{opacity:.6}
.ps-info{flex:1 1 auto;min-width:0;display:flex;flex-direction:column}.ps-info b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ps-info small{opacity:.8;font-size:12px}
.ps-bts{display:flex;gap:6px;align-items:center;flex:0 0 auto;flex-wrap:wrap;justify-content:flex-end}
.ps-bt{min-height:38px;min-width:38px;padding:4px 10px;border-radius:10px;border:2px solid rgba(255,255,255,.35);background:rgba(255,255,255,.12);color:#fff;font:700 13px system-ui,sans-serif;cursor:pointer}
.ps-bt.ps-ic{font-size:17px;padding:4px 6px}.ps-bt.ps-amz{border-color:#fff;background:transparent}.ps-bt.ps-conf{background:#ff5d73;border-color:#ff5d73;font-size:13px}
.ps-tag{font:700 12px system-ui,sans-serif;color:#37d99a;padding:0 4px}.ps-tag.ps-esp{color:#ffd23f}
@media (max-width:420px){.ps-pessoa{flex-wrap:wrap}.ps-bts{width:100%}}`; document.head.appendChild(st); }
