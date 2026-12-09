import type { Membro, Premissas, Socio } from './tipos'

/** Custo da receita do lote de referência (R$). */
export function custoLoteReceita(p: Premissas): number {
  return p.receita.reduce((s, i) => s + i.kg * i.preco, 0)
}

export function massaSecaReceita(p: Premissas): number {
  return p.receita.reduce((s, i) => s + i.kg, 0)
}

/** Custo do substrato por kg, calculado da receita e arredondado a R$ 0,001. */
export function custoSubstratoKg(p: Premissas): number {
  if (p.massaLoteReceita <= 0) return 0
  return Math.round((custoLoteReceita(p) / p.massaLoteReceita) * 1000) / 1000
}

/** kg de cogumelo vendável por saco = substrato × rendimento × (1 − perda). */
export function kgVendavelPorSaco(p: Premissas): number {
  return p.kgSubstratoPorSaco * (p.rendimentoBiologicoPct / 100) * (1 - p.perdaContaminacaoPct / 100)
}

export function custoInsumosPorSaco(p: Premissas): number {
  return custoSubstratoKg(p) * p.kgSubstratoPorSaco
}

export function custoPorSaco(p: Premissas): number {
  return p.custoSaco + custoInsumosPorSaco(p) + p.custoSpawn
}

export function custoVariavelPorKg(p: Premissas): number {
  const kg = kgVendavelPorSaco(p)
  return kg > 0 ? custoPorSaco(p) / kg : 0
}

export function equipeAtiva(p: Premissas): Membro[] {
  return p.goialliForneceFuncionarios ? p.equipeGoialli : p.equipeOriginal
}

export function custoEquipe(p: Premissas): number {
  const base = equipeAtiva(p).reduce((s, m) => s + m.salario, 0)
  return base * (1 + p.encargosPct / 100)
}

export function aluguelMensal(p: Premissas): number {
  return p.betoneirasQtd * p.betoneiraAluguel
}

export function energiaArmario(p: Premissas): number {
  return p.goialliPagaEnergia ? 0 : p.energiaMensal
}

/** "Equipe e outros" do fluxo: equipe + aluguel das betoneiras (+ energia, se for do Armário). */
export function equipeOutrosMensal(p: Premissas): number {
  return custoEquipe(p) + aluguelMensal(p) + energiaArmario(p)
}

export function producaoT(p: Premissas, n: number): number {
  if (n < 1) return 0
  return n <= p.rampa.length ? p.rampa[n - 1] : p.producaoRegime
}

export function prazoMeses(p: Premissas): number {
  return Math.max(0, Math.round(p.prazoPagamentoDias / 30))
}

export function liberacaoNoMes(p: Premissas, n: number): number {
  let v = p.liberacoes.filter((l) => l.mes === n).reduce((s, l) => s + l.valor, 0)
  if (p.reservaNoFluxo && p.reservaMes === n) v += p.reservaValor
  return v
}

export function totalLiberado(p: Premissas): number {
  return p.liberacoes.reduce((s, l) => s + l.valor, 0) + (p.reservaNoFluxo ? p.reservaValor : 0)
}

export function winstonNoMes(p: Premissas, n: number): number {
  return n >= p.winstonMesInicio && n < p.winstonMesInicio + p.winstonParcelas ? p.winstonValor : 0
}

/** Sócios considerados na divisão. Com investidor, os demais são diluídos proporcionalmente. */
export function sociosEfetivos(p: Premissas): Socio[] {
  if (!p.investidorAtivo) return p.socios
  const f = 1 - p.investidorPct / 100
  return [
    ...p.socios.map((s) => ({ ...s, pct: s.pct * f })),
    { id: 'investidor', nome: p.investidorNome || 'Investidor', pct: p.investidorPct },
  ]
}
