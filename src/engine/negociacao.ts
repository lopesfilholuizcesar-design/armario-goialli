import { simularFluxo } from './fluxo'
import type { Cenario } from './tipos'

export interface ResultadoAdiantamentoMinimo {
  prazoDias: number
  /** valor exato encontrado pela busca binária */
  exato: number
  /** valor arredondado para cima no passo escolhido */
  arredondado: number
  quitacao: number | null
  /** menor caixa nos meses exigidos (1 a ateMes) */
  menorCaixa: number
  /** menor caixa nos 24 meses, com esse valor */
  menorCaixaHorizonte: number
  menorCaixaHorizonteMes: number
  ateMes: number
}

/** Cenário com uma única liberação em janeiro e o prazo informado (sem reserva, sem investidor). */
export function cenarioLiberacaoUnica(c: Cenario, valor: number, prazoDias: number): Cenario {
  return {
    ...c,
    premissas: {
      ...c.premissas,
      prazoPagamentoDias: prazoDias,
      investidorAtivo: false,
      reservaNoFluxo: false,
      liberacoes: [{ id: 'unica', mes: 1, valor, marco: 'Liberação única' }],
    },
  }
}

function menorCaixa(c: Cenario, valor: number, prazoDias: number, ateMes: number): number {
  const ls = simularFluxo(cenarioLiberacaoUnica(c, valor, prazoDias)).linhas.slice(0, ateMes)
  return Math.min(...ls.map((l) => l.caixa))
}

/**
 * Busca binária do menor valor liberado em janeiro que mantém o caixa ≥ 0 do mês 1 até `ateMes`
 * (padrão: todos os meses). Retorna null se nem R$ 100 milhões resolvem.
 */
export function adiantamentoMinimo(
  c: Cenario,
  prazoDias: number,
  passo = 1000,
  ateMes = c.premissas.mesesHorizonte,
): ResultadoAdiantamentoMinimo | null {
  const ate = Math.max(1, Math.min(ateMes, c.premissas.mesesHorizonte))
  const ok = (v: number) => menorCaixa(c, v, prazoDias, ate) >= -0.005
  let lo = 0
  let hi = 100000
  if (ok(0)) {
    hi = 0
  } else {
    while (!ok(hi)) {
      lo = hi
      hi *= 2
      if (hi > 1e8) return null
    }
    for (let i = 0; i < 60 && hi - lo > 0.01; i++) {
      const m = (lo + hi) / 2
      if (ok(m)) hi = m
      else lo = m
    }
  }
  const exato = hi
  const arredondado = passo > 0 ? Math.ceil(exato / passo - 1e-9) * passo : exato
  const r = simularFluxo(cenarioLiberacaoUnica(c, arredondado, prazoDias))
  return {
    prazoDias,
    exato,
    arredondado,
    quitacao: r.quitacao,
    menorCaixa: Math.min(...r.linhas.slice(0, ate).map((l) => l.caixa)),
    menorCaixaHorizonte: r.menorCaixa.valor,
    menorCaixaHorizonteMes: r.menorCaixa.n,
    ateMes: ate,
  }
}
