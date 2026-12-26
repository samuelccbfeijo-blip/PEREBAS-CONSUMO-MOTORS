"use strict";
// Cole aqui o endereço do seu Worker (veja o README). Não é uma chave secreta.
const URL_IA = "https://cool-leaf-db6f.samueltubaj981.workers.dev/";
const $ = s => document.querySelector(s);
const TIPOS = { oficial: "Dado oficial (da fabricante, via terceiros)", teste: "Teste independente", estimativa: "Estimativa, não é dado oficial" };
let modelos = [], atual = null, pedido = 0;

const chave = t => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const limpar = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const br = n => n.toLocaleString("pt-BR");
const kml = v => v == null ? '<span class="sem">Consumo não disponível</span>' : `<span class="valor">${Array.isArray(v) ? v.map(br).join(" a ") : br(v)}</span> km/l`;

/* Cada palavra digitada precisa aparecer na marca, no modelo ou nos apelidos */
function buscar(texto) {
  const termos = texto.replace(/\b20[12]\d\b/, "").trim().split(/\s+/).map(chave).filter(Boolean);
  if (!termos.length) return [];
  const nota = m => chave(m.modelo).startsWith(termos[0]) ? 0 : 1;
  return modelos.filter(m => termos.every(t => chave([m.marca, m.modelo, ...m.apelidos].join(" ")).includes(t)))
    .sort((a, b) => nota(a) - nota(b) || b.registros.length - a.registros.length);
}

function sugerir(lista) {
  $("#sugestoes").innerHTML = lista.slice(0, 8).map(m => `<li><button type="button" data-i="${modelos.indexOf(m)}">${limpar(m.marca)} ${limpar(m.modelo)}</button></li>`).join("");
}

function escolher(m) {
  const texto = $("#nome").value;
  const ano = Number(texto.match(/\b20[12]\d\b/)?.[0]);
  const apelido = m.registros.map(r => r.versao).find(v => v && chave(texto).includes(chave(v)));
  atual = m;
  $("#nome").value = m.modelo;
  $("#marca").value = m.marca;
  $("#ano").innerHTML = '<option value="">Todos</option>' + [...m.anos].reverse().map(a => `<option value="${a}">${a}${m.registros.some(r => r.ano === a) ? "" : " (sem dado)"}</option>`).join("");
  $("#ano").disabled = false;
  if (m.anos.includes(ano)) $("#ano").value = ano;
  atualizarVersoes();
  if (apelido) $("#versao").value = apelido;
  sugerir([]);
}

function atualizarVersoes() {
  const ano = Number($("#ano").value);
  const versoes = [...new Set(atual.registros.filter(r => !ano || r.ano === ano).map(r => r.versao).filter(Boolean))];
  $("#versao").innerHTML = '<option value="">Todas</option>' + versoes.map(v => `<option>${limpar(v)}</option>`).join("");
  $("#versao").disabled = !versoes.length;
}

function cartao(r, ano) {
  const link = /^https:\/\//.test(r.url);
  return `<article>
    <h2>${limpar(atual.marca)} ${limpar(atual.modelo)}</h2>
    <p>Ano: ${r.ano || ano || "não informado pela fonte"}. Versão: ${limpar(r.versao || "não informada")}.</p>
    <div class="valores"><div>Na cidade<br>${kml(r.cidade)}</div><div>Na estrada<br>${kml(r.estrada)}</div>
    ${r.media != null ? `<div>Média geral<br>${kml(r.media)}</div>` : ""}</div>
    ${r.tipo ? `<p><strong>${TIPOS[r.tipo]}</strong></p>` : ""}
    ${link ? `<p>Fonte: <a href="${limpar(r.url)}" target="_blank" rel="noopener">${limpar(r.fonte)}</a></p>
    <small>Gasolina. Condições: ${limpar(r.condicao || "não informadas")}. ${limpar(r.obs || "")} Consultado em ${r.verificado.split("-").reverse().join("/")}.</small>` : "<small>Nenhuma fonte verificada para este registro.</small>"}
  </article>`;
}

function consultar(e) {
  if (e) e.preventDefault();
  if (!atual) {
    const lista = buscar($("#nome").value);
    if (lista.length !== 1) {
      sugerir(lista);
      $("#resultado").innerHTML = `<p>${lista.length ? "Toque na sua moto na lista de sugestões." : "Ainda não temos dados desta moto. Tente só parte do nome, como “cg” ou “fazer”."}</p>`;
      return;
    }
    escolher(lista[0]);
  }
  mostrar(atual, Number($("#ano").value), $("#versao").value);
}

/* 1) mostra a base; 2) se faltar cidade ou estrada, completa com a IA */
async function mostrar(m, ano, versao) {
  const meu = ++pedido;
  const daVersao = m.registros.filter(r => !versao || r.versao === versao);
  const achados = daVersao.filter(r => !ano || r.ano === ano).sort((a, b) => (b.ano || 0) - (a.ano || 0));
  const anoRef = ano || achados[0]?.ano || m.anos.at(-1);
  let base = achados.filter(r => !r.ano || r.ano === anoRef);
  if (new Set(base.map(r => r.versao)).size > 1) base = []; // não mistura versões diferentes
  const real = campo => base.find(r => r[campo] != null)?.[campo];
  const cartoes = achados.map(r => cartao(r, ano)).join("");
  let reserva = cartoes;
  if (!achados.length) {
    const distancia = r => r.ano && ano ? Math.abs(r.ano - ano) : 99;
    const perto = Math.min(...daVersao.map(distancia));
    reserva = `<p class="alerta">Não temos dado com fonte para ${limpar(m.modelo)} ${ano || ""}.${daVersao.length ? " Abaixo há dados de outro ano ou sem ano informado." : ""}</p>`
      + daVersao.filter(r => distancia(r) === perto).map(r => cartao(r)).join("");
  }
  if (real("cidade") != null && real("estrada") != null) { $("#resultado").innerHTML = cartoes; return; }
  if (!URL_IA) { $("#resultado").innerHTML = reserva + '<p class="nota">Estimativa por inteligência artificial ainda não configurada.</p>'; return; }

  $("#resultado").innerHTML = '<p role="status">Estimando o consumo…</p>' + reserva;
  try {
    const ia = await estimar({ marca: m.marca, modelo: m.modelo, ano: anoRef, versao });
    if (meu !== pedido) return; // o usuário já mudou a consulta
    if (!ia.suficiente) { $("#resultado").innerHTML = '<p class="alerta">A inteligência artificial não tem informações suficientes para estimar o consumo desta moto.</p>' + reserva; return; }
    const bloco = (titulo, campo) => `<div>${titulo}<br>${kml(real(campo) ?? ia[campo])}<small style="display:block">${real(campo) != null ? "Com fonte (abaixo)" : "Estimativa da IA"}</small></div>`;
    $("#resultado").innerHTML = `<article><h2>${limpar(m.marca)} ${limpar(m.modelo)}</h2>
      <p>Ano: ${anoRef}. Versão: ${limpar(versao || "não escolhida")}.</p>
      <div class="valores">${bloco("Na cidade", "cidade")}${bloco("Na estrada", "estrada")}</div>
      <small>Estimativa gerada por inteligência artificial. O consumo real pode variar.</small></article>` + cartoes;
    document.querySelectorAll("#resultado article + article .sem").forEach(e => e.parentElement.remove());
  } catch (erro) {
    console.error(erro);
    if (meu !== pedido) return;
    $("#resultado").innerHTML = `<p class="alerta">${erro.message === "429" ? "O limite gratuito de estimativas foi atingido. Tente mais tarde." : "Não foi possível gerar a estimativa agora. Toque em Consultar para tentar de novo."}</p>` + reserva;
  }
}

/* Chama o Worker e guarda a resposta no aparelho para não repetir a consulta */
async function estimar(dados) {
  const chaveCache = "ia1:" + Object.values(dados).join("|");
  try { const salvo = JSON.parse(localStorage.getItem(chaveCache)); if (salvo) return salvo; } catch { /* sem cache */ }
  const resposta = await fetch(URL_IA, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(dados), signal: AbortSignal.timeout(20000) });
  if (!resposta.ok) throw new Error(resposta.status);
  const ia = await resposta.json();
  try { localStorage.setItem(chaveCache, JSON.stringify(ia)); } catch { /* sem cache */ }
  return ia;
}

async function iniciar() {
  $("#form").addEventListener("submit", consultar);
  $("#nome").addEventListener("input", () => {
    atual = null;
    pedido++;
    $("#marca").value = "";
    $("#resultado").innerHTML = "";
    ["#ano", "#versao"].forEach(id => { $(id).value = ""; $(id).disabled = true; });
    sugerir(buscar($("#nome").value));
  });
  $("#sugestoes").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (b) { escolher(modelos[b.dataset.i]); consultar(); }
  });
  $("#ano").addEventListener("change", () => { atualizarVersoes(); consultar(); });
  $("#versao").addEventListener("change", () => consultar());
  try {
    const resposta = await fetch("motos.json?v=5");
    if (!resposta.ok) throw new Error(resposta.status);
    modelos = (await resposta.json()).modelos;
    if ($("#nome").value) sugerir(buscar($("#nome").value));
  } catch (erro) {
    console.error(erro);
    $("#resultado").textContent = "Não foi possível carregar as motos. Atualize a página. No computador, use o Live Server.";
  }
}
iniciar();
