import { salvar, listar, online } from "./ranking.js";

const CFG = window.JOGO_CONFIG || {};
const NS = "http://www.w3.org/2000/svg";
const $ = id => document.getElementById(id);
const DX = window.DICAS_ESCALAS || {};

/* ---------- as quatro escalas do jogo ---------- */
const ESCALAS = {
  cachoeiras: {
    nome: "Cachoeiras de Macacu", menu: "Localidades de Cachoeiras de Macacu", aba: "História · Bairros e localidades",
    item: "localidade", itens: "localidades", artigo: "a", dicas: window.ATLAS_DICAS || {},
    zoomMax: 8, margem: 40, mar: false, kmBar: true,
    apresenta: n => `O município é dividido em ${n} localidades (Lei nº 2.428/2019). Você conhece todas?`,
    msgs: ["Perfeito! Você conhece muito bem Cachoeiras de Macacu.", "Muito bom! Falta pouco para conhecer todas as localidades.",
      "Bom começo! Jogue de novo e aprenda mais sobre o município.", "Que tal explorar o mapa de localidades do Atlas e tentar de novo?"]
  },
  rj: {
    nome: "Estado do Rio de Janeiro", menu: "Municípios do estado do Rio de Janeiro", aba: "Geografia · Municípios do RJ",
    item: "município", itens: "municípios", artigo: "o", dicas: DX.rj || {},
    zoomMax: 10, margem: 30, mar: true, kmBar: true,
    apresenta: n => `O estado do Rio de Janeiro tem ${n} municípios. Você sabe onde fica cada um?`,
    msgs: ["Perfeito! Você conhece muito bem o estado do Rio de Janeiro.", "Muito bom! Você já conhece boa parte do estado.",
      "Bom começo! Jogue de novo e conheça mais municípios fluminenses.", "Que tal olhar o mapa do estado com calma e tentar de novo?"]
  },
  brasil: {
    nome: "Brasil", menu: "Estados do Brasil", aba: "Geografia · Estados do Brasil",
    item: "unidade da Federação", itens: "unidades da Federação", artigo: "a", dicas: DX.brasil || {},
    zoomMax: 8, margem: 20, mar: true, kmBar: true,
    apresenta: () => "O Brasil tem 26 estados e o Distrito Federal. Você sabe onde fica cada um?",
    msgs: ["Perfeito! Você conhece muito bem o mapa do Brasil.", "Muito bom! Falta pouco para dominar o mapa do Brasil.",
      "Bom começo! Jogue de novo e aprenda mais sobre o Brasil.", "Que tal estudar o mapa político do Brasil e tentar de novo?"]
  },
  mundo: {
    nome: "Mundo", menu: "Países do mundo", aba: "Geografia · Países do mundo",
    item: "país", itens: "países", artigo: "o", dicas: DX.mundo || {},
    zoomMax: 20, margem: 10, mar: false, kmBar: false,
    apresenta: n => `São ${n} países para encontrar no mapa-múndi (os muito pequenos ficaram de fora). Você conhece o mundo?`,
    msgs: ["Perfeito! Você é um verdadeiro geógrafo do mundo.", "Muito bom! Você conhece bem o mapa-múndi.",
      "Bom começo! Jogue de novo e viaje mais pelo mapa.", "Que tal explorar um atlas do mundo e tentar de novo?"]
  }
};
const ORDEM = ["cachoeiras", "rj", "brasil", "mundo"];
let escala = "cachoeiras", E = ESCALAS[escala], D = null, N = 10;

/* ---------- utilidades ---------- */
function el(tag, attrs = {}, pai) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (pai) pai.appendChild(e);
  return e;
}
function fmt(seg) { const m = Math.floor(seg / 60), s = Math.floor(seg % 60); return `${m}:${String(s).padStart(2, "0")}`; }
function fmtFino(seg) {
  const m = Math.floor(seg / 60), s = (seg % 60).toFixed(1).padStart(4, "0");
  return m ? `${m}min ${s}s` : `${(seg % 60).toFixed(1)}s`;
}
function embaralhar(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function esc(t) { return String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);

/* carrega o arquivo de mapa de cada escala só quando for usado */
const carregando = {};
function carregar(key) {
  window.ESCALAS = window.ESCALAS || {};
  if (window.ESCALAS[key]) return Promise.resolve(window.ESCALAS[key]);
  if (!carregando[key]) carregando[key] = new Promise((ok, falha) => {
    const s = document.createElement("script");
    s.src = `js/escalas/${key}.js`;
    s.onload = () => ok(window.ESCALAS[key]);
    s.onerror = () => { delete carregando[key]; falha(new Error("Não foi possível carregar o mapa.")); };
    document.head.appendChild(s);
  });
  return carregando[key];
}

/* ---------- mapa ---------- */
const svg = $("mapa");
let base, vb, polys = new Map(), gRotulos, porId = new Map();

function desenharMapa() {
  svg.innerHTML = ""; polys = new Map(); porId = new Map();
  const M = E.margem;
  base = { x: -M, y: -M, w: D.W + 2 * M, h: D.H + 2 * M }; vb = { ...base };
  svg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  svg.setAttribute("aria-label", `Mapa: ${D.sub} – ${D.titulo}`);
  $("quadro-mapa").className = "quadro-mapa escala-" + escala;
  const k = D.W / 1000; // tamanho de letra proporcional ao mapa

  if (D.esfera) { // mapa-múndi
    el("path", { d: D.esfera, class: "oceano" }, svg);
    el("path", { d: D.graticula, class: "graticula" }, svg);
    el("path", { d: D.equador, class: "equador" }, svg);
  }
  const gViz = el("g", {}, svg);
  (D.contexto || []).forEach(v => el("path", { d: v.d, class: "vizinho" }, gViz));
  const gLabViz = el("g", {}, svg);
  (D.contexto || []).forEach(v => {
    if (!v.lab) return;
    const t = el("text", { x: v.lab[0], y: v.lab[1], class: "rot-vizinho", "text-anchor": "middle", "font-size": 15 * k }, gLabViz);
    t.textContent = v.nome;
  });
  if (D.mar) {
    const t = el("text", { x: D.marLab[0], y: D.marLab[1], class: "rot-mar", "text-anchor": "middle", "font-size": 17 * k }, svg);
    t.textContent = D.mar;
  }
  const gLoc = el("g", {}, svg);
  D.itens.forEach(l => {
    const id = String(l.id);
    porId.set(id, l);
    polys.set(id, el("path", { d: l.d, class: "loc", "data-id": id }, gLoc));
  });
  if (D.rios) {
    const g = el("g", { class: "camada" }, svg);
    D.rios.forEach(r => el("path", { d: r.d, class: "rio" }, g));
  }
  if (D.rodovias) {
    const g = el("g", { class: "camada" }, svg);
    D.rodovias.forEach(r => el("path", { d: r.d, class: "rodovia-borda" + (r.pav ? "" : " terra") }, g));
    D.rodovias.forEach(r => el("path", { d: r.d, class: "rodovia" + (r.pav ? "" : " terra") }, g));
  }
  if (D.limite) el("path", { d: D.limite, class: "limite" }, svg);
  // nomes dos rios e escudos das rodovias por cima de tudo
  const gNomes = el("g", { class: "camada" }, svg);
  (D.rios || []).forEach(r => {
    const t = el("text", { x: r.lab[0], y: r.lab[1], class: "rot-rio", "text-anchor": "middle" }, gNomes);
    t.textContent = r.nome;
  });
  const vistos = new Set();
  (D.rodovias || []).forEach(r => {
    if (vistos.has(r.nome)) return; vistos.add(r.nome);
    const g = el("g", { transform: `translate(${r.lab[0]},${r.lab[1]})` }, gNomes);
    el("rect", { x: -21, y: -8, width: 42, height: 16, rx: 3, class: "escudo" }, g);
    const t = el("text", { x: 0, y: 4, class: "rot-rod", "text-anchor": "middle" }, g);
    t.textContent = r.nome;
  });
  if (D.ticks) {
    const gGrade = el("g", { class: "grade", "font-size": 10 * k }, svg);
    D.ticks.x.forEach(([x, t]) => {
      if (x < 20 * k) return;
      el("line", { x1: x, y1: -M, x2: x, y2: -M + 8 * k, stroke: "#1d1d1b" }, gGrade);
      const tx = el("text", { x, y: -M + 20 * k, "text-anchor": "middle" }, gGrade); tx.textContent = t;
    });
    D.ticks.y.forEach(([y, t]) => {
      el("line", { x1: -M, y1: y, x2: -M + 8 * k, y2: y, stroke: "#1d1d1b" }, gGrade);
      const ty = el("text", { x: -M + 11 * k, y: y + 3 * k }, gGrade); ty.textContent = t;
    });
  }
  gRotulos = el("g", {}, svg);
  desenharInset(); montarPainel();
  atualizarEscala();
}

function desenharInset() {
  const box = $("inset"); box.innerHTML = "";
  const I = D.inset;
  box.classList.toggle("oculto", !I);
  if (!I) return;
  const s = el("svg", { viewBox: `-4 -4 ${I.w + 8} ${I.h + 8}`, role: "img", "aria-label": `Localização: ${I.rot}` });
  el("path", { d: I.base, class: "estado" }, s);
  el("path", { d: I.alvo, class: "cm" }, s);
  const t1 = el("text", { x: 8, y: 14, class: "rot" }, s); t1.textContent = I.rot;
  box.appendChild(s);
}

function montarPainel() {
  $("cab-l1").textContent = D.titulo;
  $("cab-l2").textContent = D.sub;
  $("q-k").textContent = `Encontre ${E.artigo} ${E.item}`;
  const it = [[`background:var(--loc)`, cap(E.item)], [`background:var(--acerto)`, "Você acertou"],
    [`background:var(--erro)`, "Você errou"], [`background:var(--alvo)`, `${cap(E.item)} ${E.artigo === "o" ? "correto" : "correta"}`]];
  if (escala === "cachoeiras") {
    it.push(["background:#fff;border:2px solid #1d1d1b", "Limite municipal"]);
    it.push(["lin rio", "Rio principal"], ["lin rod", "Rodovia pavimentada"], ["lin rod terra", "Rodovia sem pavimento"]);
  }
  if (escala === "rj") it.push(["background:#fff;border:2px solid #1d1d1b", "Divisa estadual"]);
  if (escala === "brasil") it.push(["background:#fff;border:2px solid #1d1d1b", "Fronteira do Brasil"]);
  if (escala === "mundo") it.push(["background:#dcdcd4", "Território não incluído no jogo"]);
  $("legenda").innerHTML = it.map(([st, t]) => st.startsWith("lin")
    ? `<div><i class="${st}"></i>${t}</div>` : `<div><i style="${st}"></i>${t}</div>`).join("");
  $("fonte").innerHTML = esc(D.fonte) + "<br>Sistema de referência geodésica SIRGAS 2000/WGS 84.";
  $("escala").classList.toggle("oculto", !E.kmBar);
}

function rotular(id) {
  const l = porId.get(id);
  const t = el("text", { x: l.cx, y: l.cy, class: "rotulo" }, gRotulos);
  t.textContent = l.nome;
  ajustarRotulos();
}
function ajustarRotulos() {
  if (!gRotulos) return;
  const f = Math.max(0.3, Math.min(1.6, vb.w / base.w)) * D.W / 1000;
  gRotulos.querySelectorAll("text").forEach(t => {
    const tam = t.classList.contains("antigo") ? 8 : 10.5; // rodadas anteriores ficam menores
    t.style.fontSize = (tam * f) + "px"; t.style.strokeWidth = (2.5 * f) + "px";
  });
}

/* zoom e arrasto */
function aplicarVB() { svg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`); atualizarEscala(); ajustarRotulos(); }
function limitar() {
  vb.w = Math.min(base.w, Math.max(base.w / E.zoomMax, vb.w));
  vb.h = vb.w * base.h / base.w;
  vb.x = Math.min(base.x + base.w - vb.w, Math.max(base.x, vb.x));
  vb.y = Math.min(base.y + base.h - vb.h, Math.max(base.y, vb.y));
}
function pontoSVG(cx, cy) {
  const pt = svg.createSVGPoint(); pt.x = cx; pt.y = cy;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}
function zoom(fator, cx, cy) {
  const r = svg.getBoundingClientRect();
  const p = pontoSVG(cx ?? r.left + r.width / 2, cy ?? r.top + r.height / 2);
  const nwC = Math.min(base.w, Math.max(base.w / E.zoomMax, vb.w / fator));
  const k = nwC / vb.w;
  vb.x = p.x - (p.x - vb.x) * k; vb.y = p.y - (p.y - vb.y) * k;
  vb.w = nwC; limitar(); aplicarVB();
}
$("z-mais").onclick = () => zoom(1.5);
$("z-menos").onclick = () => zoom(1 / 1.5);
$("z-reset").onclick = () => { vb = { ...base }; aplicarVB(); };
svg.addEventListener("wheel", e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.25 : 0.8, e.clientX, e.clientY); }, { passive: false });

const ponteiros = new Map();
let arrasto = null, moveu = false, pinca = null;
svg.addEventListener("pointerdown", e => {
  ponteiros.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ponteiros.size === 1) { arrasto = { x: e.clientX, y: e.clientY, vb: { ...vb } }; moveu = false; }
  if (ponteiros.size === 2) {
    const [a, b] = [...ponteiros.values()];
    pinca = { d: Math.hypot(a.x - b.x, a.y - b.y) }; arrasto = null; moveu = true;
  }
});
svg.addEventListener("pointermove", e => {
  if (!ponteiros.has(e.pointerId)) return;
  ponteiros.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinca && ponteiros.size === 2) {
    const [a, b] = [...ponteiros.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    zoom(d / pinca.d, (a.x + b.x) / 2, (a.y + b.y) / 2); pinca.d = d; return;
  }
  if (!arrasto) return;
  const dx = e.clientX - arrasto.x, dy = e.clientY - arrasto.y;
  if (Math.hypot(dx, dy) > 6) { moveu = true; svg.classList.add("arrastando"); }
  if (!moveu) return;
  const r = svg.getBoundingClientRect();
  const s = Math.max(vb.w / r.width, vb.h / r.height);
  vb.x = arrasto.vb.x - dx * s; vb.y = arrasto.vb.y - dy * s;
  limitar(); aplicarVB();
});
function soltar(e) {
  ponteiros.delete(e.pointerId);
  if (ponteiros.size < 2) pinca = null;
  if (ponteiros.size === 0) { arrasto = null; svg.classList.remove("arrastando"); }
}
svg.addEventListener("pointerup", soltar);
svg.addEventListener("pointercancel", soltar);
svg.addEventListener("click", e => {
  if (moveu) { moveu = false; return; }
  const p = e.target.closest(".loc");
  if (p) responder(p.dataset.id);
});

function atualizarEscala() {
  if (!D || !E.kmBar) return;
  const r = svg.getBoundingClientRect();
  if (!r.width) return;
  const pxPorKm = D.km * Math.min(r.width / vb.w, r.height / vb.h);
  const opcoes = [0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
  let km = opcoes[0];
  for (const o of opcoes) if (o * pxPorKm <= 130) km = o;
  const larg = (km * pxPorKm).toFixed(0);
  const n = v => String(v).replace(".", ",");
  $("escala").innerHTML = `<div class="barra" style="width:${larg}px"><span></span><span></span><span></span><span></span></div>
    <div class="nums" style="width:${larg}px"><span>0</span><span>${n(km / 2)}</span><span>${n(km)} km</span></div>`;
}
window.addEventListener("resize", atualizarEscala);

/* ---------- escolha da escala ---------- */
function marcarEscala(key) {
  escala = key; E = ESCALAS[key];
  try { localStorage.setItem("atlasmacacu_escala", key); } catch {}
  document.querySelectorAll("#escolha-escala button").forEach(b => b.setAttribute("aria-pressed", b.dataset.escala === key));
  const total = { cachoeiras: 61, rj: 92, brasil: 27, mundo: 161 }[key];
  $("subtitulo").textContent = E.apresenta(total);
  $("t-item").textContent = `o nome de ${E.artigo === "a" ? "uma" : "um"} ${E.item}`;
  $("t-certa").textContent = `${E.artigo === "a" ? "a" : "o"} ${E.item} ${E.artigo === "a" ? "certa" : "certo"}`;
  $("aba").textContent = E.aba;
  carregar(key).catch(() => {});
}
$("escolha-escala").addEventListener("click", e => {
  const b = e.target.closest("button[data-escala]");
  if (b) marcarEscala(b.dataset.escala);
});

/* ---------- sorteio sem repetir ----------
   Cada escala funciona como um baralho guardado no navegador: os lugares que já
   saíram só voltam depois que todos os outros tiverem aparecido. */
function sortear(ids, n) {
  const chave = "atlasmacacu_vistos_" + escala;
  let vistos = [];
  try { vistos = JSON.parse(localStorage.getItem(chave) || "[]"); } catch {}
  const jaSaiu = new Set(vistos.filter(id => ids.includes(id)));
  let novos = embaralhar(ids.filter(id => !jaSaiu.has(id)));
  let escolhidos = novos.slice(0, n);
  if (escolhidos.length < n) { // o baralho acabou: completa com outros e recomeça
    const resto = embaralhar(ids.filter(id => !escolhidos.includes(id))).slice(0, n - escolhidos.length);
    escolhidos = escolhidos.concat(resto);
    vistos = resto;
  } else {
    vistos = [...jaSaiu, ...escolhidos];
  }
  try { localStorage.setItem(chave, JSON.stringify(vistos)); } catch {}
  return embaralhar(escolhidos);
}

/* ---------- jogo ---------- */
let fila = [], rodada = 0, acertos = 0, inicio = 0, relogio = null, bloqueado = false, historico = [], jogador = {};

function mostrar(tela) {
  ["tela-inicio", "tela-jogo", "tela-fim", "tela-ranking"].forEach(t => $(t).classList.toggle("oculto", t !== tela));
  window.scrollTo(0, 0);
  if (tela === "tela-jogo") requestAnimationFrame(() => { atualizarEscala(); });
}

async function novoJogo() {
  const nome = $("nome").value.trim();
  if (!nome) { mostrar("tela-inicio"); $("nome").focus(); $("nome").placeholder = "Digite seu nome para jogar"; return; }
  jogador = { nome: nome.slice(0, 30), turma: $("turma").value.trim().slice(0, 30) };
  try { localStorage.setItem("atlasmacacu_jogador", JSON.stringify(jogador)); } catch {}
  $("btn-jogar").disabled = true; $("btn-jogar").textContent = "Carregando…";
  try { D = await carregar(escala); }
  catch (e) { alert(e.message); return; }
  finally { $("btn-jogar").disabled = false; $("btn-jogar").textContent = "Jogar"; }
  N = Math.min(CFG.rodadas || 10, D.itens.length);
  desenharMapa();
  fila = sortear(D.itens.map(l => String(l.id)), N);
  rodada = 0; acertos = 0; historico = [];
  mostrar("tela-jogo"); aplicarVB();
  inicio = performance.now();
  clearInterval(relogio);
  relogio = setInterval(() => $("p-tempo").textContent = fmt((performance.now() - inicio) / 1000), 250);
  proxima();
}

function proxima() {
  bloqueado = false;
  gRotulos.querySelectorAll("text").forEach(t => t.classList.add("antigo"));
  ajustarRotulos();
  const l = porId.get(fila[rodada]);
  $("p-rodada").textContent = `${rodada + 1}/${N}`;
  $("p-acertos").textContent = acertos;
  $("q-nome").textContent = l.nome;
  $("q-dica").textContent = E.dicas[l.nome] || "";
  $("q-retorno").textContent = ""; $("q-retorno").className = "retorno";
}

function responder(idClicado) {
  if (bloqueado || rodada >= N) return;
  bloqueado = true;
  const alvo = fila[rodada];
  const certo = idClicado === alvo;
  const pAlvo = polys.get(alvo), pClic = polys.get(idClicado);
  const nomeAlvo = porId.get(alvo).nome;
  if (certo) {
    acertos++;
    pAlvo.setAttribute("class", "loc acerto");
    $("q-retorno").textContent = "Acertou!"; $("q-retorno").className = "retorno ok";
  } else {
    pClic.setAttribute("class", "loc erro");
    pAlvo.setAttribute("class", "loc certa");
    $("q-retorno").textContent = `Errou: você clicou em ${porId.get(idClicado).nome}.`; $("q-retorno").className = "retorno no";
    rotular(idClicado);
  }
  rotular(alvo);
  historico.push({ nome: nomeAlvo, certo });
  $("p-acertos").textContent = acertos;
  setTimeout(() => {
    pAlvo.setAttribute("class", "loc " + (certo ? "feita" : "feita-erro"));
    if (!certo && pClic.getAttribute("class") === "loc erro") pClic.setAttribute("class", "loc");
    rodada++;
    if (rodada >= N) terminar(); else proxima();
  }, certo ? 1300 : 2400);
}

async function terminar() {
  clearInterval(relogio);
  const tempo = Math.round((performance.now() - inicio) / 100) / 10;
  $("r-acertos").textContent = acertos;
  $("r-total").textContent = N;
  $("r-tempo").textContent = fmtFino(tempo);
  $("r-escala").textContent = E.menu;
  const pct = acertos / N;
  $("r-msg").textContent = E.msgs[pct === 1 ? 0 : pct >= 0.7 ? 1 : pct >= 0.4 ? 2 : 3];
  $("r-lista").innerHTML = historico.map(h => `<li class="${h.certo ? "ok" : "no"}">${esc(h.nome)}</li>`).join("");
  $("rank-fim-tit").textContent = "Ranking · " + E.menu;
  mostrar("tela-fim");
  $("r-salvo").textContent = "Salvando no ranking…";
  let meuId = null;
  try {
    const r = await salvar({ nome: jogador.nome, turma: jogador.turma, acertos, total: N, tempo, escala });
    meuId = r.id;
    $("r-salvo").textContent = r.online ? "Resultado salvo no ranking." : "Resultado salvo no ranking deste computador.";
  } catch (e) {
    console.error(e);
    $("r-salvo").textContent = "Não foi possível salvar no ranking agora.";
  }
  mostrarRanking("ranking-fim", escala, meuId);
}

async function mostrarRanking(alvo, esc_, meuId, limite = 15) {
  const box = $(alvo);
  box.innerHTML = '<p class="vazio">Carregando…</p>';
  try {
    const lista = await listar(esc_, limite);
    if (!lista.length) { box.innerHTML = '<p class="vazio">Ninguém jogou nesta escala ainda. Seja o primeiro!</p>'; return; }
    box.innerHTML = `<table class="ranking"><thead><tr><th>#</th><th>Jogador</th><th class="r">Acertos</th><th class="r">Tempo</th></tr></thead><tbody>` +
      lista.map((r, i) => `<tr class="${r.id === meuId ? "voce" : ""}"><td class="n">${i + 1}º</td><td>${esc(r.nome)}${r.turma ? `<span class="turma">${esc(r.turma)}</span>` : ""}</td><td class="r">${r.acertos}/${r.total || 10}</td><td class="r">${fmtFino(r.tempo)}</td></tr>`).join("") +
      `</tbody></table>` + (online() ? "" : '<p class="aviso">Ranking deste computador. O ranking online aparece quando o Firebase estiver configurado.</p>');
  } catch (e) {
    console.error(e);
    box.innerHTML = '<p class="vazio">Não foi possível carregar o ranking.</p>';
  }
}

let abaRanking = "cachoeiras";
function abrirRanking(key) {
  abaRanking = key;
  document.querySelectorAll("#abas-ranking button").forEach(b => b.setAttribute("aria-selected", b.dataset.escala === key));
  $("rank-pag-tit").textContent = "Melhores jogadores · " + ESCALAS[key].menu;
  mostrarRanking("ranking-pagina", key, null, 30);
}
$("abas-ranking").addEventListener("click", e => {
  const b = e.target.closest("button[data-escala]");
  if (b) abrirRanking(b.dataset.escala);
});

/* ---------- início ---------- */
try {
  const j = JSON.parse(localStorage.getItem("atlasmacacu_jogador") || "null");
  if (j) { $("nome").value = j.nome || ""; $("turma").value = j.turma || ""; }
} catch {}
let salva = null;
try { salva = localStorage.getItem("atlasmacacu_escala"); } catch {}
const pedida = new URLSearchParams(location.search).get("escala");
marcarEscala(ESCALAS[pedida] ? pedida : ESCALAS[salva] ? salva : "cachoeiras");
$("n-rodadas").textContent = CFG.rodadas || 10;
$("btn-jogar").onclick = novoJogo;
$("nome").addEventListener("keydown", e => { if (e.key === "Enter") novoJogo(); });
$("btn-denovo").onclick = novoJogo;
$("btn-inicio").onclick = () => mostrar("tela-inicio");
$("btn-ver-ranking").onclick = () => { mostrar("tela-ranking"); abrirRanking(escala); };
$("btn-rank-voltar").onclick = () => mostrar("tela-inicio");
$("btn-rank-jogar").onclick = () => { marcarEscala(abaRanking); mostrar("tela-inicio"); $("nome").focus(); };
