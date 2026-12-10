/** Quem arca com o item: Armário (sai do caixa), Goialli (paga) ou feito na fábrica (não sai do caixa do Armário). */
export type Pagador = 'armario' | 'goialli' | 'fabrica'
export type Forma = 'pix' | 'cartao'
export type Cotacao = 'min' | 'max' | 'media'

export interface ItemOrcamento {
  id: string
  nome: string
  qtd: number
  precoMin: number
  precoMax: number
  /** mês da compra, 1 = primeiro mês do horizonte (jan/27) */
  mes: number
  pagador: Pagador
  forma: Forma
  parcelas: number
  /** chave usada pelas contrapartidas da Goialli (transporte, energia, camara, galpao) */
  chave?: string
  aOrcar?: boolean
}

export interface Ingrediente {
  id: string
  nome: string
  kg: number
  preco: number
}

export interface Membro {
  id: string
  nome: string
  salario: number
}

export interface Socio {
  id: string
  nome: string
  /** percentual, ex.: 55 */
  pct: number
}

export interface Liberacao {
  id: string
  mes: number
  valor: number
  marco: string
}

export interface Mix {
  pouchPct: number
  pouchKg: number
  lataPct: number
  lataKg: number
  baldePct: number
  baldeKg: number
  /** Preço de venda de cada unidade pela Goialli (R$). */
  pouchPreco: number
  lataPreco: number
  baldePreco: number
}

export interface Premissas {
  anoInicio: number
  mesesHorizonte: number
  caixaInicial: number

  // Produção
  containers: number
  sacosPorContainer: number
  containersIncubacaoFase1: number
  mesGalpao: number
  capacidadeGalpaoSacos: number
  diasIncubacao: number
  diasFrutificacao: number
  kgSubstratoPorSaco: number
  rendimentoBiologicoPct: number
  perdaContaminacaoPct: number
  sacosPorMassada: number
  massadasPorDia: number
  diasUteisMes: number
  /** toneladas vendidas nos primeiros meses (jan, fev, mar, abr…) */
  rampa: number[]
  /** toneladas por mês depois da rampa */
  producaoRegime: number

  // Venda
  preco: number
  impostoPct: number
  abatimentoPct: number
  mesInicioAbatimento: number
  prazoPagamentoDias: number
  royaltiesAtivo: boolean
  royaltiesPct: number
  receitaGoialliPorKg: number
  mix: Mix

  // Custos
  custoSaco: number
  custoSpawn: number
  receita: Ingrediente[]
  massaLoteReceita: number
  betoneirasQtd: number
  betoneiraAluguel: number
  energiaMensal: number
  goialliPagaEnergia: boolean

  // Equipe
  equipeOriginal: Membro[]
  equipeGoialli: Membro[]
  goialliForneceFuncionarios: boolean
  encargosPct: number

  // Pagamento ao Winston pelo investimento inicial
  winstonValor: number
  winstonParcelas: number
  winstonMesInicio: number

  // Adiantamento
  liberacoes: Liberacao[]
  reservaValor: number
  reservaNoFluxo: boolean
  reservaMes: number

  // Sócio investidor (Jalles)
  investidorAtivo: boolean
  investidorNome: string
  investidorPct: number

  // Sócios
  socios: Socio[]
  pctDividido: number

  // Orçamento
  cotacao: Cotacao
  reservaOrcamentoPct: number
  incluirSpawnOrcamento: boolean
  mesesOperacaoOrcamento: number
}

export interface Cenario {
  id: string
  nome: string
  descricao: string
  premissas: Premissas
  orcamento: ItemOrcamento[]
}

export interface LinhaFluxo {
  n: number
  rotulo: string
  ano: number
  toneladas: number
  nota: number
  recebido: number
  abatimento: number
  royalties: number
  imposto: number
  custoVariavel: number
  equipeOutros: number
  winston: number
  sobra: number
  liberacao: number
  equipamentos: number
  saldoAdiantamento: number
  caixaAntes: number
  dividido: number
  caixa: number
  porSocio: number[]
}

export interface ResumoSocio {
  id: string
  nome: string
  pct: number
  total: number
  mediaPorAno: { ano: number; media: number }[]
  valorAposWinston: number
  parteCaixaFinal: number
  totalComCaixa: number
}

export interface ResultadoFluxo {
  linhas: LinhaFluxo[]
  socios: Socio[]
  faturamentoPorAno: { ano: number; valor: number }[]
  quitacao: number | null
  caixaFimPrimeiroAno: number
  caixaFinal: number
  menorCaixa: { valor: number; n: number }
  totalDividido: number
  mesAposWinston: number
  divididoAposWinston: number
  porSocio: ResumoSocio[]
}
