# Perebas Consumo Motors
Sua moto, seu consumo, sua economia.

## Arquitetura
Site estático: `index.html` (estrutura), `style.css` (visual), `script.js` (lógica), `motos.json` (dados). Sem instalação, banco ou API paga. A fonte vem do Google Fonts (há fonte reserva).

## 1. Organizar no VS Code
Coloque os cinco arquivos na mesma pasta `perebas-consumo-motors`, substituindo seu `index.html` e `motos.json` (guarde uma cópia antes). No VS Code: Arquivo > Abrir Pasta.

## 2 e 3. Executar
1. Abra Extensões (Ctrl+Shift+X), busque **Live Server** (Ritwick Dey) e instale.
2. Clique com o botão direito no `index.html` > **Open with Live Server**.

Alternativa com Python, no terminal da pasta: `python -m http.server 8000`, depois acesse http://localhost:8000.
Não abra com duplo clique: o navegador bloqueia a leitura do JSON.

## 4. Testar
| Teste | Entrada | Esperado |
|---|---|---|
| Cálculo | Factor 150, preço 6,00, 100 km, 6 e 26 dias | 1,81 L/dia; R$ 10,85/dia; R$ 282,10/mês; R$ 0,108/km |
| Consumo real | Mesmos dados, consumo 40 | R$ 390,00/mês |
| Sem dado | Bros 160 sem consumo real | Mensagem pedindo o consumo |
| Validação | km 0 ou 8 dias na semana | Mensagem de erro, sem resultado |
| Busca | "yamaha 2026" | Factor 150 e Fazer FZ25 |
| Ranking | Filtro "Oficial" | Só dados oficiais, do maior km/l ao menor |
| Comparador | Três motos após simular | Tabela com custos e economia |
| Celular | F12 > ícone de dispositivo | Uma coluna, tabela rolável |

## 5. Adicionar motos
Inclua um objeto no `motos.json`, separado por vírgula:

```json
{"id":"nova","marca":"Marca","modelo":"Modelo","anoVersao":"2026","cilindrada":160,
 "consumoKmL":null,"tanqueL":null,"autonomiaKm":null,"combustivel":null,
 "tipoInformacao":null,"fonteNome":null,"fonteUrl":null,"dataConsulta":null,"observacao":null}
```
Use `id` único, ponto decimal, `tipoInformacao` igual a "oficial", "teste" ou "estimativa" e data AAAA-MM-DD. Se houver fonte, informe nome, URL (https) e data. A tela recalcula a autonomia a partir de consumo e tanque.

## 6. Corrigir erros
- **Aviso de carregamento:** use o Live Server; valide o JSON (vírgulas e aspas); confira o nome do arquivo.
- **Sem estilo ou botões:** confira os nomes `style.css` e `script.js`.
- **Alteração não aparece:** Ctrl+F5.
- **Outros:** F12 > Console mostra o arquivo e a linha.

## 7. Publicar no GitHub Pages
1. Crie uma conta em github.com e um repositório **público** `perebas-consumo-motors`.
2. Add file > Upload files: envie os arquivos (não o ZIP) para a raiz e faça Commit.
3. Settings > Pages > Source: **Deploy from a branch**, branch `main`, pasta `/ (root)`, Save.
4. Aguarde alguns minutos. O endereço será `https://SEU-USUARIO.github.io/perebas-consumo-motors/`. Envie pelo WhatsApp.

## Sobre os dados (consulta em 26/12/2026)
- "Oficial" significa número da fabricante reproduzido pela imprensa; não foi conferido no site da própria fabricante.
- Várias "estimativas" vêm de fontes fracas. Confirme antes de divulgar o app.
- Bros 160 e Factor 125 estão sem dados.
- Meta para a próxima versão: conferir fichas técnicas nos sites oficiais.
