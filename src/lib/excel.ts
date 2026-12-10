import { colunasFluxo } from '../components/FluxoTabela'
import { custoSubstratoKg, custoVariavelPorKg, equipeOutrosMensal } from '../engine/derivados'
import { rotuloMes } from '../engine/formato'
import { resumoOrcamento } from '../engine/orcamento'
import type { Cenario, ResultadoFluxo } from '../engine/tipos'
import { MODO_JALLES, NOME_WINSTON } from './modo'

const FMT_RS = '"R$" #,##0.00;[Red]-"R$" #,##0.00'
const FMT_T = '0.0'

type Celula = string | number | null

function nomeArquivo(c: Cenario, sufixo: string): string {
  const base = c.nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\w-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return `${base || 'cenario'}-${sufixo}.xlsx`
}

/** Exporta fluxo mensal, orçamento, sócios e premissas para um arquivo .xlsx (SheetJS, carregado sob demanda). */
export async function exportarExcel(c: Cenario, r: ResultadoFluxo, tituloFluxo = 'Fluxo mensal'): Promise<void> {
  const XLSX = await import('xlsx')
  const wb = XLSX.utils.book_new()

  const formatar = (ws: import('xlsx').WorkSheet, dados: Celula[][], colsMoeda: (ci: number, ri: number) => string | null) => {
    dados.forEach((linha, ri) =>
      linha.forEach((v, ci) => {
        if (typeof v !== 'number') return
        const ref = XLSX.utils.encode_cell({ r: ri, c: ci })
        const z = colsMoeda(ci, ri)
        if (ws[ref] && z) ws[ref].z = z
      }),
    )
  }

  // Fluxo
  const investidor = c.premissas.investidorAtivo
  const cols = colunasFluxo(r, investidor)
  const fluxo: Celula[][] = [['Mês', ...cols.map((x) => x.rotulo)]]
  for (const l of r.linhas) fluxo.push([l.rotulo, ...cols.map((x) => x.valor(l))])
  const ult = r.linhas[r.linhas.length - 1]
  fluxo.push([`Total / ${ult.rotulo}`, ...cols.map((x) => (x.soma ? r.linhas.reduce((s, l) => s + x.valor(l), 0) : x.valor(ult)))])
  const wsF = XLSX.utils.aoa_to_sheet(fluxo)
  formatar(wsF, fluxo, (ci, ri) => (ri === 0 ? null : cols[ci - 1]?.t ? FMT_T : FMT_RS))
  wsF['!cols'] = [{ wch: 14 }, ...cols.map(() => ({ wch: 16 }))]
  wsF['!freeze'] = { xSplit: 1, ySplit: 1 }
  XLSX.utils.book_append_sheet(wb, wsF, tituloFluxo.slice(0, 31))

  // Sócios
  const anos = r.faturamentoPorAno.map((f) => f.ano)
  const socios: Celula[][] = [
    [
      'Sócio',
      '%',
      ...anos.map((a) => `Média/mês ${a}`),
      `Por mês desde ${rotuloMes(r.mesAposWinston, c.premissas.anoInicio)}`,
      'Total recebido',
      `Parte do caixa em ${rotuloMes(c.premissas.mesesHorizonte, c.premissas.anoInicio)}`,
      'Total + caixa',
    ],
  ]
  for (const s of r.porSocio)
    socios.push([s.nome, s.pct / 100, ...s.mediaPorAno.map((m) => m.media), s.valorAposWinston, s.total, s.parteCaixaFinal, s.totalComCaixa])
  const wsS = XLSX.utils.aoa_to_sheet(socios)
  formatar(wsS, socios, (ci, ri) => (ri === 0 ? null : ci === 1 ? '0.0%' : FMT_RS))
  wsS['!cols'] = socios[0].map(() => ({ wch: 18 }))
  if (!MODO_JALLES) XLSX.utils.book_append_sheet(wb, wsS, 'Sócios')

  // Orçamento
  const o = resumoOrcamento(c)
  const orc: Celula[][] = [
    ['Item', 'Qtd', 'Preço mín.', 'Preço máx.', 'Total mín.', 'Total máx.', 'Mês', 'Quem paga', 'Pagamento', 'Parcelas', 'Tipo'],
  ]
  for (const l of o.linhas)
    orc.push([
      l.nome,
      l.qtd,
      l.precoMin,
      l.precoMax,
      l.totalMin,
      l.totalMax,
      rotuloMes(l.mes, c.premissas.anoInicio),
      l.pagador === 'armario' ? 'Armário' : l.pagador === 'goialli' ? 'Goialli' : 'Feito na fábrica',
      l.forma === 'pix' ? 'Pix/dinheiro' : 'Cartão',
      l.parcelas,
      l.operacional ? 'Operação (calculado)' : 'Equipamento',
    ])
  orc.push([])
  const tot = (rot: string, f: { min: number; max: number }) => orc.push([rot, null, null, null, f.min, f.max])
  tot('Subtotal (Armário)', o.subtotal)
  tot(`Reserva (${c.premissas.reservaOrcamentoPct}%)`, o.reserva)
  tot('Total (Armário)', o.total)
  tot('Pago pela Goialli', o.goialli)
  tot('Feito na fábrica', o.fabrica)
  tot(`Total de ${rotuloMes(1, c.premissas.anoInicio)}`, o.primeiroMes)
  tot(`Sai do caixa em ${rotuloMes(1, c.premissas.anoInicio)}`, o.saidaPrimeiroMes)
  tot('Sobra da primeira parcela', o.sobraPrimeiraParcela)
  const wsO = XLSX.utils.aoa_to_sheet(orc)
  formatar(wsO, orc, (ci, ri) => (ri === 0 ? null : ci >= 2 && ci <= 5 ? FMT_RS : ci === 1 ? '#,##0.##' : null))
  wsO['!cols'] = [{ wch: 52 }, { wch: 10 }, { wch: 13 }, { wch: 13 }, { wch: 14 }, { wch: 14 }, { wch: 8 }, { wch: 10 }, { wch: 13 }, { wch: 9 }, { wch: 20 }]
  XLSX.utils.book_append_sheet(wb, wsO, 'Orçamento')

  // Premissas (resumo)
  const p = c.premissas
  const prem: Celula[][] = [
    ['Cenário', c.nome],
    ['Descrição', c.descricao],
    ['Preço (R$/kg)', p.preco],
    ['Imposto (%)', p.impostoPct],
    ['Abatimento (%)', p.abatimentoPct],
    ['Início do abatimento', rotuloMes(p.mesInicioAbatimento, p.anoInicio)],
    ['Prazo das notas (dias)', p.prazoPagamentoDias],
    ['Custo do substrato (R$/kg)', custoSubstratoKg(p)],
    ['Custo variável (R$/kg de cogumelo)', custoVariavelPorKg(p)],
    ['Equipe e outros (R$/mês)', equipeOutrosMensal(p)],
    [NOME_WINSTON, `${p.winstonParcelas} × R$ ${p.winstonValor} a partir de ${rotuloMes(p.winstonMesInicio, p.anoInicio)}`],
    ['Preço por unidade (pouch / lata / balde 1 kg)', `R$ ${p.mix.pouchPreco} / R$ ${p.mix.lataPreco} / R$ ${p.mix.baldePreco}`],
    ['Rampa (t)', `${p.rampa.join(' / ')} e ${p.producaoRegime} t/mês depois`],
    [investidor ? 'Capital' : 'Liberações', p.liberacoes.map((l) => `${rotuloMes(l.mes, p.anoInicio)}: R$ ${l.valor}`).join('; ')],
    ...(MODO_JALLES
      ? []
      : [
          ['Divisão da sobra (%)', p.pctDividido],
          ['Sócios', r.socios.map((s) => `${s.nome} ${s.pct.toFixed(1)}%`).join('; ')],
        ]),
    ['Cotação dos equipamentos', p.cotacao === 'min' ? 'mínima' : p.cotacao === 'max' ? 'máxima' : 'média'],
  ]
  const wsP = XLSX.utils.aoa_to_sheet(prem)
  wsP['!cols'] = [{ wch: 36 }, { wch: 90 }]
  XLSX.utils.book_append_sheet(wb, wsP, 'Premissas')

  XLSX.writeFile(wb, nomeArquivo(c, investidor ? 'fluxo-investidor' : 'fluxo-e-orcamento'))
}
