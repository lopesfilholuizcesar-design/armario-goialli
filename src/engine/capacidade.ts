import { kgVendavelPorSaco, massaSecaReceita, producaoT } from './derivados'
import type { Premissas } from './tipos'

export interface Etapa {
  nome: string
  sacosMes: number
  toneladasMes: number
}

export interface CapacidadeFase {
  fase: 1 | 2
  descricao: string
  etapas: Etapa[]
  gargalo: Etapa
}

const DIAS_MES = 30

function etapa(p: Premissas, nome: string, sacosMes: number): Etapa {
  return { nome, sacosMes, toneladasMes: (sacosMes * kgVendavelPorSaco(p)) / 1000 }
}

export function capacidadeAutoclaveSacos(p: Premissas): number {
  return p.sacosPorMassada * p.massadasPorDia * p.diasUteisMes
}

export function capacidade(p: Premissas, fase: 1 | 2): CapacidadeFase {
  const incubContainers = fase === 1 ? Math.min(p.containers, p.containersIncubacaoFase1) : 0
  const frutContainers = p.containers - incubContainers
  const incubSacos =
    fase === 1
      ? (incubContainers * p.sacosPorContainer * DIAS_MES) / Math.max(1, p.diasIncubacao)
      : (p.capacidadeGalpaoSacos * DIAS_MES) / Math.max(1, p.diasIncubacao)
  const frutSacos = (frutContainers * p.sacosPorContainer * DIAS_MES) / Math.max(1, p.diasFrutificacao)
  const etapas = [
    etapa(p, fase === 1 ? `Incubação (${incubContainers} container${incubContainers === 1 ? '' : 's'})` : 'Incubação (galpão)', incubSacos),
    etapa(p, `Frutificação (${frutContainers} container${frutContainers === 1 ? '' : 's'})`, frutSacos),
    etapa(p, 'Autoclave da Goialli', capacidadeAutoclaveSacos(p)),
  ]
  const gargalo = etapas.reduce((a, b) => (b.sacosMes < a.sacosMes ? b : a))
  return {
    fase,
    descricao:
      fase === 1
        ? `${incubContainers} de incubação e ${frutContainers} de frutificação`
        : `incubação no galpão e ${frutContainers} containers em frutificação`,
    etapas,
    gargalo,
  }
}

export interface NecessidadeMes {
  n: number
  toneladas: number
  sacos: number
  massadas: number
  substratoKg: number
  fase: 1 | 2
  capacidadeT: number
  folga: number
}

/** Sacos preparados no mês n para a colheita do mês n + 1. */
export function necessidadePorMes(p: Premissas): NecessidadeMes[] {
  const kgV = kgVendavelPorSaco(p)
  const c1 = capacidade(p, 1).gargalo.toneladasMes
  const c2 = capacidade(p, 2).gargalo.toneladasMes
  const out: NecessidadeMes[] = []
  for (let n = 1; n <= p.mesesHorizonte; n++) {
    const t = producaoT(p, n)
    const sacos = kgV > 0 ? (t * 1000) / kgV : 0
    const fase: 1 | 2 = n >= p.mesGalpao ? 2 : 1
    const capacidadeT = fase === 1 ? c1 : c2
    out.push({
      n,
      toneladas: t,
      sacos,
      massadas: p.sacosPorMassada > 0 ? sacos / p.sacosPorMassada : 0,
      substratoKg: sacos * p.kgSubstratoPorSaco,
      fase,
      capacidadeT,
      folga: capacidadeT - t,
    })
  }
  return out
}

export interface InsumoNecessario {
  nome: string
  kg: number
  custo: number
}

/** Insumos para produzir `toneladas` de cogumelo vendável, escalando a receita de referência. */
export function insumosPara(p: Premissas, toneladas: number): { sacos: number; massadas: number; substratoKg: number; itens: InsumoNecessario[] } {
  const kgV = kgVendavelPorSaco(p)
  const sacos = kgV > 0 ? (toneladas * 1000) / kgV : 0
  const substratoKg = sacos * p.kgSubstratoPorSaco
  const f = p.massaLoteReceita > 0 ? substratoKg / p.massaLoteReceita : 0
  const itens: InsumoNecessario[] = p.receita.map((i) => ({ nome: i.nome, kg: i.kg * f, custo: i.kg * f * i.preco }))
  const agua = p.massaLoteReceita - massaSecaReceita(p)
  if (agua > 0) itens.push({ nome: 'Água (restante do lote)', kg: agua * f, custo: 0 })
  return { sacos, massadas: p.sacosPorMassada > 0 ? sacos / p.sacosPorMassada : 0, substratoKg, itens }
}
