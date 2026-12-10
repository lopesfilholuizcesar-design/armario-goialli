import type { Cenario, ItemOrcamento, Premissas } from './tipos'

export function premissasPadrao(): Premissas {
  return {
    anoInicio: 2027,
    mesesHorizonte: 24,
    caixaInicial: 0,

    containers: 3,
    sacosPorContainer: 3600,
    containersIncubacaoFase1: 1,
    mesGalpao: 4,
    capacidadeGalpaoSacos: 10800,
    diasIncubacao: 20,
    diasFrutificacao: 15,
    kgSubstratoPorSaco: 2.2,
    rendimentoBiologicoPct: 25,
    perdaContaminacaoPct: 10,
    sacosPorMassada: 550,
    massadasPorDia: 1,
    diasUteisMes: 22,
    rampa: [0, 2.0, 3.5, 4.4],
    producaoRegime: 5.9,

    preco: 18,
    impostoPct: 8,
    abatimentoPct: 25,
    mesInicioAbatimento: 4,
    prazoPagamentoDias: 0,
    royaltiesAtivo: false,
    royaltiesPct: 5,
    receitaGoialliPorKg: 52.98,
    mix: {
      pouchPct: 60,
      pouchKg: 0.11,
      lataPct: 30,
      lataKg: 0.25,
      baldePct: 10,
      baldeKg: 1.4,
      // estimativas: com o mix padrão dão ≈ R$ 52,95 por kg de cogumelo (referência: R$ 52,98)
      pouchPreco: 6.5,
      lataPreco: 12.2,
      baldePreco: 40,
    },

    custoSaco: 1.0,
    custoSpawn: 0.25,
    receita: [
      { id: 'serragem', nome: 'Serragem', kg: 4943.92, preco: 0.35 },
      { id: 'trigo', nome: 'Farelo de trigo', kg: 812.7, preco: 1.5 },
      { id: 'arroz', nome: 'Farelo de arroz', kg: 541.8, preco: 1.6 },
      { id: 'milho', nome: 'Quirera de milho', kg: 237.03, preco: 1.6 },
      { id: 'soja', nome: 'Farelo de soja', kg: 101.59, preco: 1.9 },
      { id: 'calcita', nome: 'Calcita', kg: 135.45, preco: 0.62 },
    ],
    massaLoteReceita: 15050,
    betoneirasQtd: 2,
    betoneiraAluguel: 400,
    energiaMensal: 0,
    goialliPagaEnergia: true,

    equipeOriginal: [
      { id: 'rafael', nome: 'Rafael', salario: 2500 },
      { id: 'f1', nome: 'Funcionário 1', salario: 2000 },
      { id: 'f2', nome: 'Funcionário 2', salario: 2000 },
      { id: 'f3', nome: 'Funcionário 3', salario: 2000 },
      { id: 'f4', nome: 'Funcionário 4', salario: 3000 },
    ],
    equipeGoialli: [
      { id: 'rafael', nome: 'Rafael', salario: 2500 },
      { id: 'f4', nome: 'Funcionário', salario: 3000 },
    ],
    goialliForneceFuncionarios: false,
    encargosPct: 0,

    winstonValor: 13000,
    winstonParcelas: 15,
    winstonMesInicio: 3,

    liberacoes: [
      { id: 'l1', mes: 1, valor: 100000, marco: 'Assinatura do contrato' },
      { id: 'l2', mes: 2, valor: 40000, marco: 'Containers instalados e massadas inoculadas' },
      { id: 'l3', mes: 3, valor: 50000, marco: 'Colheita, rendimento e lote piloto de lata aprovado' },
      { id: 'l4', mes: 4, valor: 30000, marco: 'Entregas na especificação e galpão operando' },
    ],
    reservaValor: 30000,
    reservaNoFluxo: false,
    reservaMes: 4,

    investidorAtivo: false,
    investidorNome: 'Jalles',
    investidorPct: 20,

    socios: [
      { id: 'winston', nome: 'Winston', pct: 55 },
      { id: 'luiz', nome: 'Luiz', pct: 35 },
      { id: 'rafael', nome: 'Rafael', pct: 10 },
    ],
    pctDividido: 60,

    cotacao: 'max',
    reservaOrcamentoPct: 15,
    incluirSpawnOrcamento: false,
    mesesOperacaoOrcamento: 3,
  }
}

export function orcamentoPadrao(): ItemOrcamento[] {
  const i = (
    id: string,
    nome: string,
    qtd: number,
    precoMin: number,
    precoMax: number,
    mes: number,
    forma: 'pix' | 'cartao',
    parcelas: number,
    extra: Partial<ItemOrcamento> = {},
  ): ItemOrcamento => ({ id, nome, qtd, precoMin, precoMax, mes, pagador: 'armario', forma, parcelas, ...extra })
  return [
    i('ac', 'Ar-condicionado split 24.000 BTUs on/off, 220V', 3, 3312.55, 3794.44, 1, 'cartao', 10),
    i('ac-inst', 'Instalação dos ar-condicionados', 3, 1000, 1000, 1, 'pix', 1),
    i('umid', 'Umidificador ultrassônico 8 kg/h, montado', 4, 2000, 2000, 1, 'cartao', 10),
    i('bod', 'Incubadora BOD 120 L, 220V', 1, 5148.34, 8609, 1, 'cartao', 10),
    i('transporte', 'Transporte dos 3 containers', 1, 6000, 8000, 1, 'pix', 1, { chave: 'transporte' }),
    i('energia', 'Instalação de energia', 1, 3000, 4000, 1, 'pix', 1, { chave: 'energia' }),
    i('prateleiras', 'Prateleiras para os containers', 8, 2000, 2000, 1, 'cartao', 10),
    i('flowhood', 'Flow hood (capela de fluxo laminar)', 2, 5000, 5000, 1, 'cartao', 10),
    i('mesa', 'Mesa inox para os flow hoods', 1, 800, 800, 1, 'cartao', 10),
    i('tampa', 'Tampa da mesa', 1, 1000, 1000, 1, 'cartao', 10),
    i('bal200', 'Balança digital 200 kg', 1, 350, 350, 1, 'cartao', 1),
    i('balcoz', 'Balança de cozinha', 2, 15, 15, 1, 'cartao', 1),
    i('caixas', 'Caixas plásticas de coleta', 40, 12.9, 12.9, 1, 'cartao', 1),
    i('camara', 'Câmara fria 3 × 3 m, 220V', 1, 17500, 17500, 2, 'pix', 1, { chave: 'camara' }),
    i('galpao', 'Galpão de incubação', 1, 0, 0, 3, 'pix', 1, { chave: 'galpao', aOrcar: true }),
  ]
}

export function cenarioA(): Cenario {
  return {
    id: 'cenario-a',
    nome: 'A. Plano original',
    descricao:
      'Preço R$ 18, equipe R$ 11.500, transporte, energia e câmara fria pagos pelo Armário, adiantamento 100/40/50/30, notas pagas no mês.',
    premissas: premissasPadrao(),
    orcamento: orcamentoPadrao(),
  }
}

export function cenarioB(): Cenario {
  const p = premissasPadrao()
  p.preco = 16
  p.goialliForneceFuncionarios = true
  p.prazoPagamentoDias = 30
  p.liberacoes = [{ id: 'l1', mes: 1, valor: 80000, marco: 'Assinatura do contrato' }]
  p.reservaValor = 30000
  p.reservaNoFluxo = false
  const orc = orcamentoPadrao().map((it) =>
    it.chave === 'transporte' || it.chave === 'energia' || it.chave === 'camara' ? { ...it, pagador: 'goialli' as const } : it,
  )
  return {
    id: 'cenario-b',
    nome: 'B. Goialli com contrapartidas',
    descricao:
      'Preço R$ 16, equipe R$ 5.500 (funcionários da Goialli), transporte, energia e câmara fria pela Goialli, adiantamento de R$ 80.000 em janeiro (+ reserva de R$ 30.000), notas em 30 dias.',
    premissas: p,
    orcamento: orc,
  }
}

export function cenarioC(): Cenario {
  const a = cenarioA()
  a.premissas.investidorAtivo = true
  return {
    ...a,
    id: 'cenario-c',
    nome: 'C. Jalles sócio',
    descricao: 'Igual ao A, mas o dinheiro entra como capital (sem abatimento) e o Jalles fica com 20%.',
  }
}

export function cenariosPadrao(): Cenario[] {
  return [cenarioA(), cenarioB(), cenarioC()]
}
