// Consumo Motors: intermediário entre o site e a IA (Cloudflare Workers AI).
// Não há chave no código: a IA é ligada ao Worker pelo vínculo "AI".
// Variável obrigatória SITE: endereço do app, ex.: https://usuario.github.io/repositorio/
const MODELO = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

export default {
  async fetch(req, env) {
    const origem = new URL(env.SITE).origin;
    const responder = (corpo, status = 200) => new Response(corpo && JSON.stringify(corpo), {
      status, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": origem,
        "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type" } });
    if (req.method === "OPTIONS") return responder(null, 204);
    if (req.method !== "POST" || req.headers.get("Origin") !== origem) return responder({ erro: "não permitido" }, 403);
    try {
      const { marca, modelo, ano, versao } = await req.json();
      // Só aceita motos, anos e versões do catálogo: evita uso da IA para outros fins
      const base = await (await fetch(new URL("motos.json", env.SITE), { cf: { cacheTtl: 300 } })).json();
      const moto = base.modelos.find(m => m.marca === marca && m.modelo === modelo);
      if (!moto || !moto.anos.includes(ano) || (versao && !moto.registros.some(r => r.versao === versao))) return responder({ erro: "moto inválida" }, 400);
      const conhecidos = moto.registros.map(r => ({ ano: r.ano, versao: r.versao, cidade: r.cidade, estrada: r.estrada, media: r.media, tipo: r.tipo }));
      const saida = await env.AI.run(MODELO, { temperature: 0.1, max_tokens: 120, messages: [
        { role: "system", content: 'Você estima o consumo de motocicletas vendidas no Brasil, em km por litro de GASOLINA, considerando ano, cilindrada, peso, injeção ou carburador. Use os dados de referência quando fizerem sentido. Responda somente JSON: {"suficiente":true,"cidade":[min,max],"estrada":[min,max]}. Se não conhecer bem a moto, responda {"suficiente":false}.' },
        { role: "user", content: `${marca} ${modelo}, ano ${ano}${versao ? ", versão " + versao : ""}. Referências: ${JSON.stringify(conhecidos)}` }] });
      const texto = typeof saida.response === "string" ? saida.response : JSON.stringify(saida.response);
      const r = JSON.parse(texto.match(/\{[\s\S]*\}/)[0]);
      if (r.suficiente !== true) return responder({ suficiente: false });
      const faixa = f => Array.isArray(f) && f.length === 2 && f.every(n => Number.isFinite(n) && n >= 8 && n <= 90) && f[0] <= f[1];
      if (!faixa(r.cidade) || !faixa(r.estrada)) return responder({ erro: "resposta inválida da IA" }, 502);
      return responder({ suficiente: true, cidade: r.cidade.map(Math.round), estrada: r.estrada.map(Math.round) });
    } catch (e) {
      console.error(e);
      // 4006: cota diária gratuita esgotada
      return responder({ erro: "falha na estimativa" }, /4006|429|neurons/i.test(String(e.message)) ? 429 : 500);
    }
  }
};
