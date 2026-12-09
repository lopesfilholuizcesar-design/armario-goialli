import { useMemo } from 'react'
import { FluxoTabela } from '../components/FluxoTabela'
import { GraficoSocios } from '../components/graficos'
import { Card, Kpi, NumCampo, Nota, R, Rolavel, TituloTela } from '../components/ui'
import { simularFluxo } from '../engine/fluxo'
import { brl, num, rotuloMes } from '../engine/formato'
import type { Cenario } from '../engine/tipos'
import { exportarExcel } from '../lib/excel'
import { novoId, useApp } from '../state/store'

export default function Jalles() {
  const { ativo, setPremissas, adicionarCenario } = useApp()
  const p = ativo.premissas
  const rot = (n: number) => rotuloMes(n, p.anoInicio)
  const comInvestidor: Cenario = useMemo(() => ({ ...ativo, premissas: { ...ativo.premissas, investidorAtivo: true } }), [ativo])
  const semInvestidor: Cenario = useMemo(() => ({ ...ativo, premissas: { ...ativo.premissas, investidorAtivo: false } }), [ativo])
  const rJ = useMemo(() => simularFluxo(comInvestidor), [comInvestidor])
  const rA = useMemo(() => simularFluxo(semInvestidor), [semInvestidor])
  const nome = p.investidorNome || 'Investidor'
  const capital = p.liberacoes.reduce((s, l) => s + l.valor, 0) + (p.reservaNoFluxo ? p.reservaValor : 0)
  const jalles = rJ.porSocio.find((s) => s.id === 'investidor')!

  return (
    <div className="space-y-4">
      <TituloTela titulo={`Cenário com o ${nome} sócio`}>
        O mesmo dinheiro do calendário de liberações entra como <b>capital</b>: não há abatimento nas notas e o {nome} recebe sua
        participação na divisão. Os demais sócios são diluídos proporcionalmente. Base: <b>{ativo.nome}</b>.
      </TituloTela>

      <Card>
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-52">
            <NumCampo rotulo={`Participação do ${nome}`} sufixo="%" value={p.investidorPct} onChange={(v) => setPremissas({ investidorPct: v })} max={100} />
          </div>
          <p className="text-sm text-slate-600">
            Capital: <b>{brl(capital)}</b> ({p.liberacoes.map((l) => `${rot(l.mes)} ${brl(l.valor)}`).join(', ')})
          </p>
          {!p.investidorAtivo && (
            <button
              className="btn btn-dourado"
              onClick={() =>
                adicionarCenario({ ...structuredClone(comInvestidor), id: novoId('cen'), nome: `${ativo.nome} — ${nome} sócio` })
              }
            >
              Salvar como cenário
            </button>
          )}
          <button className="btn" onClick={() => exportarExcel(comInvestidor, rJ, `Fluxo com ${nome}`)}>
            Exportar Excel
          </button>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi rotulo={`${nome} recebe em ${p.mesesHorizonte} meses`} valor={brl(jalles.total)} detalhe={`+ ${brl(jalles.parteCaixaFinal)} do caixa em ${rot(p.mesesHorizonte)}`} tom="destaque" />
        <Kpi rotulo={`Retorno sobre o capital`} valor={capital > 0 ? `${num((jalles.totalComCaixa / capital) * 100, 0)}%` : '—'} detalhe="recebido + parte do caixa" />
        <Kpi rotulo={`Caixa em ${rot(Math.min(12, p.mesesHorizonte))}`} valor={<R v={rJ.caixaFimPrimeiroAno} />} detalhe={`com adiantamento: ${brl(rA.caixaFimPrimeiroAno)}`} />
        <Kpi rotulo="Menor caixa" valor={<R v={rJ.menorCaixa.valor} />} detalhe={`em ${rot(rJ.menorCaixa.n)}`} tom={rJ.menorCaixa.valor < 0 ? 'alerta' : 'normal'} />
      </div>

      <Card titulo="Adiantamento × sócio investidor" subtitulo={`Por sócio, em ${p.mesesHorizonte} meses. A parte do caixa é o caixa de ${rot(p.mesesHorizonte)} × participação.`}>
        <Rolavel>
          <table className="tabela">
            <thead>
              <tr>
                <th>Sócio</th>
                <th>% adiant.</th>
                <th>Recebido (adiant.)</th>
                <th>+ caixa</th>
                <th>Total (adiant.)</th>
                <th>% com {nome}</th>
                <th>Recebido (com {nome})</th>
                <th>+ caixa</th>
                <th>Total (com {nome})</th>
                <th>Diferença</th>
              </tr>
            </thead>
            <tbody>
              {rJ.porSocio.map((s) => {
                const a = rA.porSocio.find((x) => x.id === s.id)
                const dif = s.totalComCaixa - (a?.totalComCaixa ?? 0)
                return (
                  <tr key={s.id}>
                    <td>{s.nome}</td>
                    <td>{a ? `${num(a.pct, 1)}%` : '—'}</td>
                    <td>{a ? brl(a.total) : '—'}</td>
                    <td>{a ? brl(a.parteCaixaFinal) : '—'}</td>
                    <td>{a ? brl(a.totalComCaixa) : '—'}</td>
                    <td>{num(s.pct, 1)}%</td>
                    <td>{brl(s.total)}</td>
                    <td>{brl(s.parteCaixaFinal)}</td>
                    <td className="font-semibold">{brl(s.totalComCaixa)}</td>
                    <td><R v={dif} /></td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr>
                <td>Total</td>
                <td></td>
                <td>{brl(rA.totalDividido)}</td>
                <td>{brl(rA.caixaFinal)}</td>
                <td>{brl(rA.totalDividido + rA.caixaFinal)}</td>
                <td></td>
                <td>{brl(rJ.totalDividido)}</td>
                <td>{brl(rJ.caixaFinal)}</td>
                <td>{brl(rJ.totalDividido + rJ.caixaFinal)}</td>
                <td><R v={rJ.totalDividido + rJ.caixaFinal - rA.totalDividido - rA.caixaFinal} /></td>
              </tr>
            </tfoot>
          </table>
        </Rolavel>
        <div className="mt-3">
          <Nota>
            Com adiantamento, a empresa devolve {brl(capital)} à Goialli por abatimento nas notas. Com o {nome} sócio, esse dinheiro fica
            na empresa, mas {num(p.investidorPct)}% de toda divisão futura passa a ser dele.
          </Nota>
        </div>
      </Card>

      <GraficoSocios r={rJ} />

      <Card titulo={`Fluxo mensal com o ${nome} sócio`}>
        <FluxoTabela r={rJ} investidor />
      </Card>
    </div>
  )
}
