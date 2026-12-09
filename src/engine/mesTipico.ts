import { custoVariavelPorKg, equipeOutrosMensal } from './derivados'
import type { Premissas } from './tipos'

export interface MesTipico {
  toneladas: number
  kg: number
  nota: number
  abatimento: number
  recebido: number
  royalties: number
  imposto: number
  custoVariavel: number
  fixos: number
  winston: number
  sobra: number
  pouch: number
  lata: number
  balde: number
}

export interface OpcoesMesTipico {
  /** depois da quitação o abatimento é 0 */
  quitado: boolean
  /** inclui o pagamento ao Winston nos fixos (padrão: sim) */
  incluirWinston?: boolean
}

function royaltiesPorKg(p: Premissas): number {
  return p.royaltiesAtivo ? (p.royaltiesPct / 100) * p.receitaGoialliPorKg : 0
}

export function mesTipico(p: Premissas, toneladas: number, o: OpcoesMesTipico): MesTipico {
  const kg = toneladas * 1000
  const nota = kg * p.preco
  const abatimento = o.quitado ? 0 : nota * (p.abatimentoPct / 100)
  const recebido = nota - abatimento
  const royalties = kg * royaltiesPorKg(p)
  const imposto = (p.impostoPct / 100) * (nota + royalties)
  const custoVariavel = kg * custoVariavelPorKg(p)
  const fixos = equipeOutrosMensal(p)
  const winston = o.incluirWinston === false ? 0 : p.winstonValor
  const sobra = recebido + royalties - imposto - custoVariavel - fixos - winston
  const m = p.mix
  return {
    toneladas,
    kg,
    nota,
    abatimento,
    recebido,
    royalties,
    imposto,
    custoVariavel,
    fixos,
    winston,
    sobra,
    pouch: m.pouchKg > 0 ? (kg * m.pouchPct) / 100 / m.pouchKg : 0,
    lata: m.lataKg > 0 ? (kg * m.lataPct) / 100 / m.lataKg : 0,
    balde: m.baldeKg > 0 ? (kg * m.baldePct) / 100 / m.baldeKg : 0,
  }
}

/** Margem por kg = preço × (1 − abatimento − imposto) + royalties × (1 − imposto) − custo variável. */
export function margemPorKg(p: Premissas, quitado: boolean): number {
  const ab = quitado ? 0 : p.abatimentoPct / 100
  const imp = p.impostoPct / 100
  return p.preco * (1 - ab - imp) + royaltiesPorKg(p) * (1 - imp) - custoVariavelPorKg(p)
}

/** Ponto de equilíbrio em toneladas por mês (null se a margem por kg não for positiva). */
export function pontoEquilibrioT(p: Premissas, o: OpcoesMesTipico): number | null {
  const m = margemPorKg(p, o.quitado)
  if (m <= 0) return null
  const fixos = equipeOutrosMensal(p) + (o.incluirWinston === false ? 0 : p.winstonValor)
  return fixos / m / 1000
}

/** Preço mínimo por kg para a sobra do mês atingir `sobraAlvo` (0 = empate). */
export function precoMinimo(p: Premissas, toneladas: number, o: OpcoesMesTipico & { sobraAlvo?: number }): number | null {
  const kg = toneladas * 1000
  if (kg <= 0) return null
  const ab = o.quitado ? 0 : p.abatimentoPct / 100
  const imp = p.impostoPct / 100
  const fator = 1 - ab - imp
  if (fator <= 0) return null
  const fixos = equipeOutrosMensal(p) + (o.incluirWinston === false ? 0 : p.winstonValor) + (o.sobraAlvo ?? 0)
  return (fixos / kg + custoVariavelPorKg(p) - royaltiesPorKg(p) * (1 - imp)) / fator
}
