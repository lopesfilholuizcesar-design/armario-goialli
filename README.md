# Armário dos Cogumelos × Goialli — simulador da parceria

Aplicativo web para planejar e simular a parceria entre o **Armário dos Cogumelos** (cultivo de cogumelos em containers, Goianésia-GO) e a **Goialli** (indústria de conservas que compra, enlata e vende o cogumelo).

- Funciona no PC e no celular, pode ser instalado na tela inicial (PWA) e funciona sem internet depois do primeiro acesso.
- Site estático, sem servidor: os cenários ficam salvos no navegador (localStorage).
- Exporta e importa cenários em JSON, e exporta para Excel (.xlsx) o fluxo mensal, o orçamento, os sócios e as premissas.
- Números no formato brasileiro (R$ 1.234,56; jan/27).

## Telas

| # | Tela | O que faz |
|---|------|-----------|
| 1 | Painel | Faturamento 2027/2028, quitação, caixa em dez/27, sócios por mês, menor caixa, tabela por sócio e 4 gráficos |
| 2 | Premissas | Todos os parâmetros: produção, venda, custos, equipe, adiantamento, sócios e contrapartidas da Goialli |
| 3 | Orçamento | Itens editáveis (qtd, preço mín./máx., mês, quem paga, Pix/cartão, parcelas), linhas de operação calculadas, reserva, total, saída de janeiro e sobra da 1ª parcela |
| 4 | Produção e capacidade | Capacidade por fase, gargalo, massadas, sacos e insumos |
| 5 | Mês típico | Durante e depois da quitação, unidades de pouch/lata/balde, ponto de equilíbrio, sensibilidade de 2 a 7 t |
| 6 | Fluxo mensal | jan/27 a dez/28, uma linha por mês, exportação para Excel |
| 7 | Jalles sócio | O dinheiro entra como capital (sem abatimento), participação padrão de 20% |
| 8 | Comparar cenários | Salvar, duplicar, renomear, excluir; até 3 cenários lado a lado, por sócio |
| 9 | Negociação | Preço mínimo por kg (empate e com sobra-alvo) e adiantamento mínimo (busca binária), com o mês de quitação |
| 10 | Guia | Explicação de cada tela e premissa |

O botão **Produtos · R$** (à direita no computador, embaixo à direita no celular) abre um painel com as
toneladas por mês, o preço de pouch, lata e balde 1 kg para restaurante e o faturamento dos produtos.
Os preços padrão (R$ 6,50, R$ 12,20 e R$ 40,00) são estimativas que dão ≈ R$ 52,95 por kg de cogumelo.

## Resultados de referência (testes automatizados)

`npm test` roda 28 testes (Vitest) em `src/engine/motor.test.ts`, incluindo:

| Cenário | Indicador | Resultado do app |
|---|---|---|
| A | Quitação | dez/27 |
| A | Caixa em dez/27 | R$ 201.107 |
| A | Faturamento 2027 / 2028 | R$ 1.027.800 / R$ 1.274.400 |
| A | Luiz em mai/27 / jun/28 | R$ 4.865 / R$ 13.171 |
| A | Total dos sócios (24 meses) | R$ 547.992 |
| A | Total de janeiro no orçamento | R$ 82.762 (mín.) a R$ 90.669 (máx.) |
| A com R$ 16, equipe 5.500, sem transporte/energia | Quitação; Luiz mai/27 e jun/28; total | jan/28; R$ 4.465 e R$ 12.151; R$ 489.590 |
| B (liberação única) | Adiantamento mínimo, notas em 0 dias | R$ 23.466 exato → R$ 24.000 arredondado, quitação mai/27 |
| B (liberação única) | Adiantamento mínimo, notas em 30 dias | R$ 79.158 exato → R$ 80.000 arredondado, quitação ago/27 |
| B | Preço mínimo de empate 5,9 / 4 / 3,5 t | R$ 10,62 / 12,94 / 13,97 |

### Decisões de modelagem que fazem os números baterem

- **Custo do substrato**: calculado da receita (R$ 4.472,55 ÷ 15.050 kg = R$ 0,29718) e arredondado a R$ 0,001 → **R$ 0,297/kg**. Custo variável = (1,00 + 0,297 × 2,2 + 0,25) ÷ 0,495 = **R$ 3,84525/kg**.
- **"Total de janeiro" do orçamento** = itens de janeiro pagos pelo Armário (valor cheio) + sacos e insumos para a colheita de fevereiro + equipe e aluguel de janeiro. O spawn não entra no orçamento por padrão (há uma opção para incluir); no fluxo ele está no custo variável.
- **Equipamentos no fluxo**: só itens de equipamento pagos pelo Armário. As linhas de operação do orçamento (sacos, insumos, equipe, aluguel) já estão em "custo variável" e "equipe e outros".
- **Adiantamento mínimo**: a busca binária acha o valor exato; o app mostra também o valor arredondado para cima no passo escolhido (R$ 1.000 por padrão).
- **Quitação**: primeiro mês a partir do início do abatimento em que o saldo chega a zero (e não há mais liberações por vir).

## Rodar no computador

Requer Node.js 20 ou mais novo.

```bash
npm install
npm run dev        # abre em http://localhost:5173
npm test           # testes do motor de cálculo
npm run build      # gera a pasta dist/ (site estático)
npm run preview    # serve a pasta dist/ em http://localhost:4173
```

## Publicar

O app é um site estático (pasta `dist/`, caminhos relativos). Escolha **uma** das opções.

### Opção 1 — GitHub Pages (grátis, já configurado)

1. Crie uma conta em <https://github.com> (se ainda não tiver).
2. Crie um repositório novo, por exemplo `armario-goialli` (pode ser privado só em planos pagos; para Pages grátis, deixe **público**).
3. Envie este projeto para o repositório:
   ```bash
   git remote add origin https://github.com/SEU-USUARIO/armario-goialli.git
   git push -u origin main
   ```
4. No repositório: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
5. Abra a aba **Actions** e espere o fluxo "Publicar no GitHub Pages" ficar verde (2–3 min). Ele roda os testes antes de publicar.
6. O link fica em **Settings → Pages**: `https://SEU-USUARIO.github.io/armario-goialli/`.

### Opção 2 — Vercel (grátis)

1. Crie uma conta em <https://vercel.com> entrando com o GitHub.
2. **Add New → Project**, escolha o repositório `armario-goialli` e clique em **Deploy**. O `vercel.json` já diz tudo (Vite, `npm run build`, pasta `dist`).
3. O link fica no painel do projeto: `https://armario-goialli.vercel.app` (ou parecido).

Sem GitHub: instale a CLI (`npm i -g vercel`), rode `vercel` dentro da pasta do projeto e depois `vercel --prod`.

## Instalar no celular

1. Abra o link publicado no navegador do celular.
2. **Android (Chrome)**: menu ⋮ → **Instalar app** (ou "Adicionar à tela inicial").
3. **iPhone (Safari)**: botão Compartilhar → **Adicionar à Tela de Início**.
4. Abra uma vez com internet. Depois disso ele funciona offline.

## Levar os cenários do PC para o celular (e vice-versa)

Os cenários ficam no navegador de cada aparelho.

- **Por arquivo**: menu ⋯ → **Exportar cenários (JSON)**, mande o arquivo (WhatsApp, e-mail, Drive) e no outro aparelho ⋯ → **Importar cenários (JSON)**.
- **Por texto**: ⋯ → **Copiar cenários (texto)**, cole numa conversa e no outro aparelho ⋯ → **Colar cenários (texto)**.

A importação substitui os cenários do aparelho de destino.

## Versão para mostrar ao Jalles

Abra o endereço com `?jalles` no fim, por exemplo
`https://lopesfilholuizcesar-design.github.io/armario-goialli/?jalles`.

Nessa versão some tudo o que é divisão entre os sócios (cartões, tabela e gráfico do Painel, colunas
"Caixa antes", "Dividido" e de cada sócio no Fluxo, linhas de sócios no Mês típico e no Comparador,
grupo Sócios das Premissas, aba Sócios do Excel). As telas **Jalles sócio** e **Negociação** e o menu ⋯
também ficam escondidos, e a linha "Winston" aparece como "Investimento inicial".

Nessa versão a tela **Potencial para o Jalles** aparece logo depois do Painel. Ela segue o cenário: com adiantamento,
mostra quanto volta, quando quita e as contrapartidas; com o Jalles sócio (cenário C), quanto ele recebe como sócio
(capital, por mês, em 24 meses, parte do caixa e quando o capital volta), a comparação com o adiantamento e o
que a Goialli fatura com os produtos feitos com o cogumelo. Na versão completa ela fica depois de Jalles sócio.

O modo fica ativo na aba até ela ser fechada. Para voltar à versão completa na mesma aba, abra com
`?completo`. Os números são os mesmos dos cenários salvos no aparelho.

## Estrutura do código

```
src/engine/        motor de cálculo (funções puras, sem React) + testes
  tipos.ts         tipos
  padrao.ts        valores padrão e cenários A, B e C
  derivados.ts     custo do substrato, custo variável, equipe, rampa, sócios
  orcamento.ts     orçamento e saídas por mês
  fluxo.ts         fluxo mensal de 24 meses e resumo
  mesTipico.ts     mês típico, ponto de equilíbrio, preço mínimo
  capacidade.ts    capacidade, gargalo, insumos
  negociacao.ts    adiantamento mínimo
  formato.ts       formatação brasileira
src/state/         cenários salvos (localStorage), importação/exportação
src/lib/excel.ts   exportação .xlsx (SheetJS, carregado só quando usado)
src/components/    campos, cartões, tabela do fluxo, gráficos (Recharts)
src/telas/         as 10 telas
```

Pilha: Vite, React, TypeScript, Tailwind CSS, Recharts, SheetJS (`xlsx`), vite-plugin-pwa e Vitest.

Observação sobre o SheetJS: o pacote `xlsx` do npm (0.18.5) tem alertas de segurança conhecidos para **leitura** de planilhas de terceiros. O app só **gera** planilhas, então esses alertas não se aplicam. Se quiser a versão mais nova, troque a dependência por `https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`.
