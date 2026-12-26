# Consumo Motors
**Sua moto. Seu consumo. Informação em um clique.**

Idealizado e desenvolvido por **Samuel de Melo Araújo**.

## Como funciona
O site (GitHub Pages) mostra os dados com fonte de `motos.json`. Se faltar consumo na cidade ou na estrada, chama `worker.js` (Cloudflare), que usa o modelo Llama 3.3 70B e devolve faixas, marcadas como estimativa de IA.

## Passo 1: publicar o site
No repositório atual: Add file > Upload files, envie todos os arquivos e faça Commit.

## Passo 2: criar o Worker (ativa a IA)
1. Crie uma conta em https://dash.cloudflare.com (plano Workers Free, sem cartão).
2. Workers & Pages > Create > modelo "Hello World", nomeie `consumo-motors-ia` e faça Deploy.
3. Edit code: apague tudo, cole o conteúdo de `worker.js` e faça Deploy.
4. No Worker: Settings > Bindings > Add > **Workers AI**, nome da variável: `AI`.
5. Settings > Variables and Secrets > Add: nome `SITE`, valor igual ao endereço do site, com barra no final (ex.: `https://usuario.github.io/repositorio/`). Deploy.
6. Copie o endereço do Worker (`https://consumo-motors-ia.SEUNOME.workers.dev`).

Os nomes dos menus podem mudar no painel da Cloudflare.

## Passo 3: ligar o site à IA
No GitHub, edite `script.js`, cole o endereço em `const URL_IA = "";` e faça Commit. Depois de alguns minutos, use Ctrl+F5.

## Testar
- Pop 110i 2019: deve mostrar cidade e estrada com "Estimativa da IA".
- Factor 150 2026: cidade com fonte, estrada pela IA.
- Falha: confira `URL_IA`, o vínculo `AI`, a variável `SITE` e os Logs do Worker.

A IA só funciona no site publicado: o Worker precisa ler o motos.json pela internet e só aceita o endereço definido em SITE. Com Live Server, apenas os dados com fonte aparecem.

## Custos e limites (consultados em 26/12/2026)
Workers AI: 10.000 neurons gratuitos por dia, renovados às 00:00 UTC. A estimativa é de algumas centenas de consultas novas por dia. No plano gratuito, ao atingir o limite as chamadas falham, sem cobrança. No plano pago há cobrança pelo excedente. Respostas ficam salvas no aparelho do usuário.
Preços: https://developers.cloudflare.com/workers-ai/platform/pricing/

## Segurança
Nenhuma chave no site. O Worker só aceita motos do catálogo e pedidos vindos do seu site. A checagem de origem pode ser falsificada fora do navegador; o pior efeito no plano gratuito é esgotar a cota do dia.

## Dados
Estimativas de IA podem errar. Os dados com fonte vieram de trechos de busca e não foram conferidos página a página. Anos de catálogo são aproximados.

## Atualizar o motos.json
Acrescente modelos em `modelos` (`marca`, `modelo`, `apelidos`, `anos`, `registros`). Cada registro: `ano`, `versao`, `cidade`, `estrada`, `media`, `tipo` ("oficial", "teste" ou "estimativa"), `fonte`, `url`, `verificado`, `condicao`, `obs`. Ao alterar, troque `?v=5` em `script.js` e `index.html`.
