"use strict";
const $ = s => document.querySelector(s);
const SEM = "Dado não disponível";
const TIPOS = { oficial: "Oficial", teste: "Teste independente", estimativa: "Estimativa" };
let motos = [], dados = null; // dados = última simulação válida

const reais = (v, casas = 2) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: casas, maximumFractionDigits: casas });
const num = (v, un = "") => v == null ? SEM : v.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + un;
const limpar = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const nome = m => limpar(`${m.marca} ${m.modelo}${m.anoVersao ? " " + m.anoVersao : ""}`);
const autonomia = m => m.consumoKmL > 0 && m.tanqueL > 0 ? m.consumoKmL * m.tanqueL : null;
const semAcento = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const ler = id => Number($(id).value.trim().replace(",", "."));

/* Cálculos de combustível a partir de um consumo (km/l) */
function calcular(consumo) {
  const litrosDia = dados.km / consumo;
  const dia = litrosDia * dados.preco;
  return { litrosDia, dia, semana: dia * dados.semana, mes: dia * dados.mes, ano: dia * dados.mes * 12, porKm: dados.preco / consumo };
}

function mostrarCards() {
  const termos = semAcento($("#busca").value).split(/\s+/);
  const achadas = motos.filter(m => termos.every(t => semAcento(nome(m)).includes(t)));
  $("#cards").innerHTML = achadas.map(m => `
    <article class="card">
      <h3>${nome(m)}</h3>
      <p class="grande">${m.consumoKmL ? num(m.consumoKmL) + " km/l" : "—"}</p>
      <span class="selo">${TIPOS[m.tipoInformacao] || SEM}</span>
      <dl><dt>Cilindrada</dt><dd>${num(m.cilindrada, " cc")}</dd><dt>Tanque</dt><dd>${num(m.tanqueL, " L")}</dd>
      <dt>Autonomia teórica</dt><dd>${num(autonomia(m), " km")}</dd><dt>Combustível</dt><dd>${limpar(m.combustivel || SEM)}</dd></dl>
      ${/^https:\/\//.test(m.fonteUrl) ? `<a href="${limpar(m.fonteUrl)}" target="_blank" rel="noopener">${limpar(m.fonteNome)}</a><small>Consultado em ${m.dataConsulta.split("-").reverse().join("/")}</small>` : `<span>Fonte: ${SEM}</span>`}
      ${m.observacao ? `<small>${limpar(m.observacao)}</small>` : ""}
    </article>`).join("") || "<p>Nenhuma moto encontrada. Tente só a marca ou o modelo.</p>";
}

function mostrarRanking() {
  const tipo = $("#tipo").value;
  const lista = motos.filter(m => m.consumoKmL > 0 && (!tipo || m.tipoInformacao === tipo)).sort((a, b) => b.consumoKmL - a.consumoKmL);
  $("#lista").innerHTML = lista.map(m => `<li><strong>${nome(m)}</strong>: ${num(m.consumoKmL, " km/l")} <span class="selo">${TIPOS[m.tipoInformacao]}</span>
    <div class="barra"><i style="width:${m.consumoKmL / lista[0].consumoKmL * 100}%"></i></div></li>`).join("") || "<li>Sem dados para este filtro.</li>";
}

/* Valida o formulário e devolve os valores, ou mostra o erro */
function validar() {
  const d = { preco: ler("#preco"), km: ler("#km"), semana: ler("#semana"), mes: ler("#mes"), real: $("#real").value.trim() ? ler("#real") : null, id: $("#moto").value };
  const m = motos.find(x => x.id === d.id);
  const entre = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
  let erro = "";
  if (!m) erro = "Escolha uma motocicleta.";
  else if (!entre(d.preco, 0.01, 30)) erro = "Informe o preço do litro, entre 0,01 e 30.";
  else if (!entre(d.km, 0.1, 1500)) erro = "Informe os km por dia, entre 0,1 e 1500.";
  else if (!Number.isInteger(d.semana) || !entre(d.semana, 1, 7)) erro = "Dias por semana: de 1 a 7.";
  else if (!Number.isInteger(d.mes) || !entre(d.mes, 1, 31)) erro = "Dias por mês: de 1 a 31.";
  else if (d.real !== null && !entre(d.real, 5, 100)) erro = "Consumo real: entre 5 e 100 km/l.";
  else if (d.real === null && !(m.consumoKmL > 0)) erro = "Esta moto não tem consumo verificado. Informe o seu consumo real.";
  $("#msg").textContent = erro;
  return erro ? null : d;
}

function simular(evento) {
  if (evento) evento.preventDefault();
  dados = validar();
  if (!dados) { // evita exibir resultados antigos com entradas inválidas
    $("#resultado").textContent = "Corrija os campos para calcular.";
    $("#grafico").textContent = "Faça uma simulação válida para ver o gráfico.";
  } else {
    const m = motos.find(x => x.id === dados.id), consumo = dados.real ?? m.consumoKmL, r = calcular(consumo);
    $("#resultado").innerHTML = `<h3>${nome(m)}</h3><p>Gasto mensal estimado</p><p class="grande">${reais(r.mes)}</p>
      <dl><dt>Consumo usado</dt><dd>${num(consumo, " km/l")} (${dados.real ? "informado por você" : TIPOS[m.tipoInformacao]})</dd>
      <dt>Litros por dia</dt><dd>${num(r.litrosDia, " L")}</dd><dt>Por dia</dt><dd>${reais(r.dia)}</dd><dt>Por semana</dt><dd>${reais(r.semana)}</dd>
      <dt>Por ano (12 meses)</dt><dd>${reais(r.ano)}</dd><dt>Custo por km</dt><dd>${reais(r.porKm, 3)}</dd></dl>`;
    mostrarGrafico();
  }
  comparar();
}

function mostrarGrafico() {
  const itens = motos.map(m => ({ m, c: m.id === dados.id && dados.real ? dados.real : m.consumoKmL }))
    .filter(x => x.c > 0).map(x => ({ ...x, mes: calcular(x.c).mes })).sort((a, b) => a.mes - b.mes);
  const atual = itens.find(x => x.m.id === dados.id), maior = itens.at(-1).mes;
  $("#grafico").innerHTML = itens.map(x => {
    const dif = atual.mes - x.mes;
    const texto = x === atual ? "sua moto" : Math.abs(dif) < 0.005 ? "mesmo gasto" : dif > 0 ? `economiza ${reais(dif)}` : `gasta ${reais(-dif)} a mais`;
    return `<div class="linha"><div><span class="${x === atual ? "atual" : ""}">${nome(x.m)} (${texto})</span><strong>${reais(x.mes)}</strong></div>
      <div class="barra"><i style="width:${x.mes / maior * 100}%"></i></div></div>`;
  }).join("");
}

function comparar() {
  const ids = [...document.querySelectorAll(".seletores select")].map(s => s.value).filter(Boolean);
  const sel = [...new Set(ids)].map(id => motos.find(m => m.id === id));
  if (sel.length < 2) { $("#comparacao").innerHTML = "<p>Escolha pelo menos duas motos diferentes.</p>"; return; }
  // o comparador usa sempre o consumo da base, para comparar em pé de igualdade
  const res = sel.map(m => dados && m.consumoKmL > 0 ? calcular(m.consumoKmL) : null);
  const pior = Math.max(...res.filter(Boolean).map(r => r.mes));
  const linha = (titulo, fn) => `<tr><th scope="row">${titulo}</th>${sel.map((m, i) => `<td>${fn(m, res[i])}</td>`).join("")}</tr>`;
  const custo = f => (m, r) => r ? f(r) : (m.consumoKmL ? "Faça a simulação" : SEM);
  $("#comparacao").innerHTML = `<table><tr><td></td>${sel.map(m => `<th>${nome(m)}</th>`).join("")}</tr>
    ${linha("Consumo médio", m => num(m.consumoKmL, " km/l"))}
    ${linha("Tipo de dado", m => TIPOS[m.tipoInformacao] || SEM)}
    ${linha("Tanque", m => num(m.tanqueL, " L"))}
    ${linha("Autonomia", m => num(autonomia(m), " km"))}
    ${linha("Custo por km", custo(r => reais(r.porKm, 3)))}
    ${linha("Gasto semanal", custo(r => reais(r.semana)))}
    ${linha("Gasto mensal", custo(r => reais(r.mes)))}
    ${linha("Economia mensal frente à mais cara", custo(r => reais(pior - r.mes)))}</table>`;
}

async function iniciar() {
  try {
    const resposta = await fetch("motos.json");
    if (!resposta.ok) throw new Error("HTTP " + resposta.status);
    motos = await resposta.json();
    if (!Array.isArray(motos) || !motos.length) throw new Error("Lista vazia");
    const opcoes = motos.map(m => `<option value="${limpar(m.id)}">${nome(m)}</option>`).join("");
    $("#moto").innerHTML = opcoes;
    document.querySelectorAll(".seletores select").forEach(s => { s.innerHTML = `<option value="">Escolha uma moto</option>` + opcoes; s.addEventListener("change", comparar); });
    mostrarCards(); mostrarRanking(); comparar();
    $("#busca").addEventListener("input", mostrarCards);
    $("#tipo").addEventListener("change", mostrarRanking);
    $("#form").addEventListener("submit", simular);
  } catch (e) {
    console.error(e);
    $("#erro").hidden = false;
    $("#erro").textContent = "Não foi possível carregar as motos. Abra o projeto com o Live Server (não com duplo clique) e confira o motos.json.";
    $("#form").addEventListener("submit", ev => ev.preventDefault());
  }
}
iniciar();
