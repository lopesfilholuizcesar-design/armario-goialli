# Plano de estrutura

## Pilha
Vite + React 19 + TypeScript + Tailwind 4 + Recharts + SheetJS (xlsx) + vite-plugin-pwa + Vitest.
Site 100% estático (base relativa `./`), funciona em qualquer subpasta (GitHub Pages, Vercel, Netlify).

## Pastas
```
src/
  engine/            ← motor de cálculo: funções puras, sem React
    tipos.ts         tipos (Premissas, Cenario, ItemOrcamento, LinhaFluxo…)
    padrao.ts        valores padrão e cenários A, B e C
    derivados.ts     custo do substrato, custo variável/kg, equipe, rampa, sócios efetivos
    orcamento.ts     linhas operacionais calculadas, totais mín./máx., saída de jan., equipamentos/mês
    fluxo.ts         fluxo mensal de 24 meses + resumo (KPIs, por sócio)
    mesTipico.ts     mês típico, ponto de equilíbrio, preço mínimo, sensibilidade
    capacidade.ts    capacidade por fase, gargalo, massadas, sacos e insumos
    negociacao.ts    adiantamento mínimo (busca binária)
    formato.ts       R$ 1.234,56, jan/27, leitura de números digitados
    motor.test.ts    testes com os resultados de referência
  state/store.tsx    cenários no localStorage, importar/exportar JSON
  lib/excel.ts       exportação .xlsx (carregada sob demanda)
  components/        campos numéricos BR, cartões, tabela do fluxo, gráficos
  telas/             Painel, Premissas, Orçamento, Produção, Mês típico, Fluxo,
                     Jalles sócio, Comparador, Negociação, Guia
```

## Decisões de modelagem
- Toda premissa vive no objeto `Premissas` do cenário. Nada é constante no código.
- Custo do substrato = custo da receita ÷ massa do lote, arredondado a R$ 0,001/kg (0,29718 → 0,297).
  Custo variável = (saco + substrato × 2,2 + spawn) ÷ 0,495 = R$ 3,84525/kg.
- O orçamento tem itens de equipamento (editáveis) e linhas operacionais calculadas para os 3 primeiros meses:
  sacos e insumos (um mês antes da colheita), equipe e aluguel das betoneiras.
  No fluxo, as linhas operacionais já estão em "custo variável" e em "equipe e outros"; por isso só os
  equipamentos pagos pelo Armário entram na coluna "Equipamentos".
- Modo "sócio investidor" (Jalles): as liberações entram como capital, sem abatimento, e o investidor
  recebe sua participação da divisão; os demais sócios são diluídos proporcionalmente.
- Adiantamento mínimo: busca binária do valor exato e arredondamento para cima no passo escolhido (R$ 1.000).
