import {
  custoEquipe,
  custoSubstratoKg,
  energiaArmario,
  kgVendavelPorSaco,
  liberacaoNoMes,
  producaoT,
} from './derivados'
import { rotuloMes } from './formato'
import type { Cenario, Cotacao, Forma, ItemOrcamento, Pagador } from './tipos'

export interface LinhaOrcamento {
  id: string
  nome: string
  qtd: number
  unidade?: string
  precoMin: number
  precoMax: number
  totalMin: number
  totalMax: number
  mes: number
  pagador: Pagador
  forma: Forma
  parcelas: number
  /** true = linha calculada (sacos, insumos, equipe, aluguel); no fluxo já está em outras colunas */
  operacional: boolean
  aOrcar?: boolean
}

export function precoItem(it: { precoMin: number; precoMax: number }, cot: Cotacao): number {
  if (cot === 'min') return it.precoMin
  if (cot === 'max') return it.precoMax
  return (it.precoMin + it.precoMax) / 2
}

export function valorItem(it: { qtd: number; precoMin: number; precoMax: number }, cot: Cotacao): number {
  return it.qtd * precoItem(it, cot)
}

function paraLinha(it: ItemOrcamento): LinhaOrcamento {
  return {
    id: it.id,
    nome: it.nome,
    qtd: it.qtd,
    precoMin: it.precoMin,
    precoMax: it.precoMax,
    totalMin: it.qtd * it.precoMin,
    totalMax: it.qtd * it.precoMax,
    mes: it.mes,
    pagador: it.pagador,
    forma: it.forma,
    parcelas: Math.max(1, Math.round(it.parcelas || 1)),
    operacional: false,
    aOrcar: it.aOrcar,
  }
}

/** Linhas calculadas dos primeiros meses: sacos e insumos (um mês antes da colheita), equipe e aluguel. */
export function linhasOperacionais(c: Cenario): LinhaOrcamento[] {
  const p = c.premissas
  const out: LinhaOrcamento[] = []
  const kgV = kgVendavelPorSaco(p)
  const sub = custoSubstratoKg(p)
  const add = (id: string, nome: string, qtd: number, preco: number, mes: number, unidade?: string) =>
    out.push({
      id,
      nome,
      qtd,
      unidade,
      precoMin: preco,
      precoMax: preco,
      totalMin: qtd * preco,
      totalMax: qtd * preco,
      mes,
      pagador: 'armario',
      forma: 'pix',
      parcelas: 1,
      operacional: true,
    })
  for (let m = 1; m <= p.mesesOperacaoOrcamento; m++) {
    const kgProx = producaoT(p, m + 1) * 1000
    const sacos = kgV > 0 ? kgProx / kgV : 0
    const colheita = rotuloMes(m + 1, p.anoInicio)
    if (sacos > 0) {
      add(`op-sacos-${m}`, `Sacos de cultivo (colheita de ${colheita})`, sacos, p.custoSaco, m, 'sacos')
      add(`op-subs-${m}`, `Insumos do substrato (colheita de ${colheita})`, sacos * p.kgSubstratoPorSaco, sub, m, 'kg')
      if (p.incluirSpawnOrcamento) add(`op-spawn-${m}`, `Spawn (colheita de ${colheita})`, sacos, p.custoSpawn, m, 'sacos')
    }
    add(`op-equipe-${m}`, 'Equipe', 1, custoEquipe(p), m)
    add(`op-aluguel-${m}`, 'Aluguel das betoneiras', p.betoneirasQtd, p.betoneiraAluguel, m)
    const en = energiaArmario(p)
    if (en > 0) add(`op-energia-${m}`, 'Energia', 1, en, m)
  }
  return out
}

/** Saída de caixa por mês (índice 0 = mês 1). Pix sai no mês; cartão em parcelas a partir do mês da compra. */
export function saidasPorMes(linhas: LinhaOrcamento[], cot: Cotacao, horizonte: number): number[] {
  const out = new Array<number>(horizonte).fill(0)
  for (const l of linhas) {
    if (l.pagador !== 'armario') continue
    const v = cot === 'min' ? l.totalMin : cot === 'max' ? l.totalMax : (l.totalMin + l.totalMax) / 2
    if (v === 0) continue
    const parc = l.forma === 'cartao' ? l.parcelas : 1
    for (let k = 0; k < parc; k++) {
      const n = l.mes + k
      if (n >= 1 && n <= horizonte) out[n - 1] += v / parc
    }
  }
  return out
}

/** Coluna "Equipamentos" do fluxo: só itens de equipamento pagos pelo Armário. */
export function equipamentosPorMes(c: Cenario, horizonte = c.premissas.mesesHorizonte): number[] {
  return saidasPorMes(c.orcamento.map(paraLinha), c.premissas.cotacao, horizonte)
}

export interface Faixa {
  min: number
  max: number
}

export interface ResumoOrcamento {
  linhas: LinhaOrcamento[]
  subtotal: Faixa
  goialli: Faixa
  /** Itens feitos na fábrica (não saem do caixa do Armário). */
  fabrica: Faixa
  reserva: Faixa
  total: Faixa
  primeiroMes: Faixa
  saidaPrimeiroMes: Faixa
  primeiraLiberacao: number
  sobraPrimeiraParcela: Faixa
  saidaPorMes: { min: number[]; max: number[] }
}

export function resumoOrcamento(c: Cenario): ResumoOrcamento {
  const p = c.premissas
  const linhas = [...c.orcamento.map(paraLinha), ...linhasOperacionais(c)]
  const soma = (f: (l: LinhaOrcamento) => boolean): Faixa => ({
    min: linhas.filter(f).reduce((s, l) => s + l.totalMin, 0),
    max: linhas.filter(f).reduce((s, l) => s + l.totalMax, 0),
  })
  const subtotal = soma((l) => l.pagador === 'armario')
  const goialli = soma((l) => l.pagador === 'goialli')
  const fabrica = soma((l) => l.pagador === 'fabrica')
  const r = p.reservaOrcamentoPct / 100
  const reserva = { min: subtotal.min * r, max: subtotal.max * r }
  const total = { min: subtotal.min + reserva.min, max: subtotal.max + reserva.max }
  const primeiroMes = soma((l) => l.pagador === 'armario' && l.mes === 1)
  const H = Math.max(p.mesesHorizonte, 12)
  const sMin = saidasPorMes(linhas, 'min', H)
  const sMax = saidasPorMes(linhas, 'max', H)
  const primeiraLiberacao = liberacaoNoMes(p, 1)
  return {
    linhas,
    subtotal,
    goialli,
    fabrica,
    reserva,
    total,
    primeiroMes,
    saidaPrimeiroMes: { min: sMin[0], max: sMax[0] },
    primeiraLiberacao,
    sobraPrimeiraParcela: { min: primeiraLiberacao - sMin[0], max: primeiraLiberacao - sMax[0] },
    saidaPorMes: { min: sMin, max: sMax },
  }
}
