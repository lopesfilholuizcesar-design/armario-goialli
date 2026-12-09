import {
  custoVariavelPorKg,
  equipeOutrosMensal,
  liberacaoNoMes,
  prazoMeses,
  producaoT,
  sociosEfetivos,
  winstonNoMes,
} from './derivados'
import { anoDoMes, rotuloMes } from './formato'
import { equipamentosPorMes } from './orcamento'
import type { Cenario, LinhaFluxo, ResultadoFluxo, ResumoSocio } from './tipos'

const EPS = 0.005

/** Fluxo mensal (jan/27 a dez/28 no padrão), seguindo as fórmulas da especificação. */
export function simularFluxo(c: Cenario): ResultadoFluxo {
  const p = c.premissas
  const H = Math.max(1, Math.round(p.mesesHorizonte))
  const inv = p.investidorAtivo
  const cv = custoVariavelPorKg(p)
  const prazo = prazoMeses(p)
  const equip = equipamentosPorMes(c, H)
  const equipeOutros = equipeOutrosMensal(p)
  const socios = sociosEfetivos(p)
  const ab = p.abatimentoPct / 100
  const imp = p.impostoPct / 100
  const div = p.pctDividido / 100
  const notas: number[] = []
  for (let n = 1; n <= H; n++) notas.push(producaoT(p, n) * 1000 * p.preco)

  // liberações ainda por vir (para não "quitar" antes de receber tudo)
  const libs: number[] = []
  for (let n = 1; n <= H; n++) libs.push(liberacaoNoMes(p, n))
  const libFutura = (n: number) => libs.slice(n).reduce((s, v) => s + v, 0)

  let saldo = 0
  let caixa = p.caixaInicial
  let quitacao: number | null = null
  let liberadoAte = 0
  const linhas: LinhaFluxo[] = []

  for (let n = 1; n <= H; n++) {
    const t = producaoT(p, n)
    const kg = t * 1000
    const nota = notas[n - 1]
    const recebido = n - prazo >= 1 ? notas[n - prazo - 1] : 0
    const liberacao = libs[n - 1]
    liberadoAte += liberacao
    const abatimento = !inv && n >= p.mesInicioAbatimento ? Math.max(0, Math.min(recebido * ab, saldo + liberacao)) : 0
    const royalties = p.royaltiesAtivo ? (p.royaltiesPct / 100) * p.receitaGoialliPorKg * kg : 0
    const imposto = imp * (nota + royalties)
    const kgCv = n < H ? producaoT(p, n + 1) * 1000 : kg
    const custoVariavel = kgCv * cv
    const winston = winstonNoMes(p, n)
    const sobra = recebido - abatimento + royalties - imposto - custoVariavel - equipeOutros - winston
    const equipamentos = equip[n - 1]
    saldo = inv ? 0 : saldo + liberacao - abatimento
    const caixaAntes = caixa + liberacao + sobra - equipamentos
    const dividido = sobra > 0 && caixaAntes > 0 ? Math.min(sobra * div, caixaAntes) : 0
    caixa = caixaAntes - dividido
    if (
      !inv &&
      quitacao === null &&
      n >= p.mesInicioAbatimento &&
      liberadoAte > 0 &&
      saldo <= EPS &&
      libFutura(n) <= 0
    )
      quitacao = n

    linhas.push({
      n,
      rotulo: rotuloMes(n, p.anoInicio),
      ano: anoDoMes(n, p.anoInicio),
      toneladas: t,
      nota,
      recebido,
      abatimento,
      royalties,
      imposto,
      custoVariavel,
      equipeOutros,
      winston,
      sobra,
      liberacao,
      equipamentos,
      saldoAdiantamento: saldo,
      caixaAntes,
      dividido,
      caixa,
      porSocio: socios.map((s) => (dividido * s.pct) / 100),
    })
  }

  const anos = [...new Set(linhas.map((l) => l.ano))]
  const faturamentoPorAno = anos.map((ano) => ({
    ano,
    valor: linhas.filter((l) => l.ano === ano).reduce((s, l) => s + l.nota, 0),
  }))
  let menor = { valor: Infinity, n: 1 }
  for (const l of linhas) if (l.caixa < menor.valor - 1e-9) menor = { valor: l.caixa, n: l.n }
  const totalDividido = linhas.reduce((s, l) => s + l.dividido, 0)
  const caixaFinal = linhas[linhas.length - 1].caixa
  const mesAposWinston = Math.min(H, Math.max(1, p.winstonMesInicio + p.winstonParcelas))
  const divididoAposWinston = linhas[mesAposWinston - 1].dividido

  const porSocio: ResumoSocio[] = socios.map((s, i) => {
    const total = linhas.reduce((acc, l) => acc + l.porSocio[i], 0)
    const parteCaixaFinal = (caixaFinal * s.pct) / 100
    return {
      id: s.id,
      nome: s.nome,
      pct: s.pct,
      total,
      mediaPorAno: anos.map((ano) => {
        const ls = linhas.filter((l) => l.ano === ano)
        return { ano, media: ls.reduce((acc, l) => acc + l.porSocio[i], 0) / ls.length }
      }),
      valorAposWinston: linhas[mesAposWinston - 1].porSocio[i],
      parteCaixaFinal,
      totalComCaixa: total + parteCaixaFinal,
    }
  })

  return {
    linhas,
    socios,
    faturamentoPorAno,
    quitacao,
    caixaFimPrimeiroAno: linhas[Math.min(12, H) - 1].caixa,
    caixaFinal,
    menorCaixa: menor,
    totalDividido,
    mesAposWinston,
    divididoAposWinston,
    porSocio,
  }
}
