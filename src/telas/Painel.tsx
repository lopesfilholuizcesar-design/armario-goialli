import { useMemo } from 'react'
import { GraficoComparacao, GraficoFaturamentoSobra, GraficoSaldoCaixa, GraficoSocios, CORES } from '../components/graficos'
import { Card, Kpi, Nota, R, Rolavel, TituloTela } from '../components/ui'
import { simularFluxo } from '../engine/fluxo'
import { brl, num, rotuloMes } from '../engine/formato'
import { useApp } from '../state/store'
import { useResultado } from '../state/useResultado'
import { exportarExcel } from '../lib/excel'
import { MODO_JALLES } from '../lib/modo'

export default function Painel({ ir }: { ir: (id: string) => void }) {
  const { ativo, estado } = useApp()
  const r = useResultado(ativo)
  const p = ativo.premissas
  const rot = (n: number) => rotuloMes(n, p.anoInicio)
  const comparados = useMemo(() => {
    const ids = estado.comparar.length ? estado.comparar : estado.cenarios.slice(0, 3).map((c) => c.id)
    return estado.cenarios.filter((c) => ids.includes(c.id)).map((c) => ({ nome: c.nome, r: simularFluxo(c) }))
  }, [estado.cenarios, estado.comparar])

  const fat = r.faturamentoPorAno
  const regime = r.divididoAposWinston
  const somaPct = p.socios.reduce((s, x) => s + x.pct, 0)

  return (
    <div className="space-y-4">
      <TituloTela titulo="Painel">
        <span className="font-semibold text-verde">{ativo.nome}</span> — {ativo.descricao}
      </TituloTela>

      {!MODO_JALLES && Math.abs(somaPct - 100) > 0.01 && (
        <Nota>
          Atenção: os percentuais dos sócios somam {num(somaPct, 1)}%, não 100%. Ajuste em{' '}
          <button className="underline" onClick={() => ir('premissas')}>
            Premissas
          </button>
          .
        </Nota>
      )}

      <div className={`grid grid-cols-2 gap-3 ${MODO_JALLES ? 'md:grid-cols-3' : 'md:grid-cols-4'}`}>
        {fat.slice(0, 2).map((f) => (
          <Kpi key={f.ano} rotulo={`Faturamento ${f.ano}`} valor={brl(f.valor)} detalhe={`preço R$ ${num(p.preco, 2)}/kg`} />
        ))}
        <Kpi
          rotulo={p.investidorAtivo ? 'Quitação' : 'Quitação do adiantamento'}
          valor={p.investidorAtivo ? 'não se aplica' : r.quitacao ? rot(r.quitacao) : 'não quita'}
          detalhe={p.investidorAtivo ? `${p.investidorNome} entra com capital` : `abatimento de ${num(p.abatimentoPct)}% das notas`}
          tom={!p.investidorAtivo && !r.quitacao ? 'alerta' : 'normal'}
        />
        <Kpi
          rotulo="Menor caixa do período"
          valor={<R v={r.menorCaixa.valor} />}
          detalhe={`em ${rot(r.menorCaixa.n)}`}
          tom={r.menorCaixa.valor < 0 ? 'alerta' : 'normal'}
        />
        <Kpi
          rotulo={`Caixa da empresa em ${rot(Math.min(12, p.mesesHorizonte))}`}
          valor={<R v={r.caixaFimPrimeiroAno} />}
          detalhe={MODO_JALLES ? 'no fim do mês' : 'depois da divisão do mês'}
          tom={r.caixaFimPrimeiroAno < 0 ? 'alerta' : 'normal'}
        />
        <Kpi
          rotulo={`Caixa da empresa em ${rot(p.mesesHorizonte)}`}
          valor={<R v={r.caixaFinal} />}
          detalhe={`${r.caixaFinal >= r.caixaFimPrimeiroAno ? '+' : '−'} ${brl(Math.abs(r.caixaFinal - r.caixaFimPrimeiroAno))} no ano`}
          tom={r.caixaFinal < 0 ? 'alerta' : 'normal'}
        />
        {!MODO_JALLES && (<>
        <Kpi
          rotulo="Para os sócios por mês"
          valor={brl(regime)}
          detalhe={`desde ${rot(r.mesAposWinston)} (${num(p.pctDividido)}% da sobra)`}
          tom="destaque"
        />
        <Kpi rotulo={`Total para os sócios em ${p.mesesHorizonte} meses`} valor={brl(r.totalDividido)} detalhe={`${rot(1)} a ${rot(p.mesesHorizonte)}`} />
        </>)}
      </div>

      {!MODO_JALLES && (
      <Card
        titulo="Quanto cada sócio recebe"
        subtitulo={`Total para os sócios em ${p.mesesHorizonte} meses: ${brl(r.totalDividido)}`}
        acoes={
          <button className="btn" onClick={() => exportarExcel(ativo, r)}>
            Exportar Excel
          </button>
        }
      >
        <Rolavel>
          <table className="tabela">
            <thead>
              <tr>
                <th>Sócio</th>
                <th>%</th>
                {r.faturamentoPorAno.map((f) => (
                  <th key={f.ano}>Média/mês {f.ano}</th>
                ))}
                <th>Por mês desde {rot(r.mesAposWinston)}</th>
                <th>Total em {p.mesesHorizonte} meses</th>
              </tr>
            </thead>
            <tbody>
              {r.porSocio.map((s, i) => (
                <tr key={s.id}>
                  <td>
                    <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: CORES[i % CORES.length] }} />
                    {s.nome}
                  </td>
                  <td>{num(s.pct, 1)}%</td>
                  {s.mediaPorAno.map((m) => (
                    <td key={m.ano}>{brl(m.media)}</td>
                  ))}
                  <td>{brl(s.valorAposWinston)}</td>
                  <td className="font-semibold">{brl(s.total)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Total</td>
                <td>{num(r.socios.reduce((a, s) => a + s.pct, 0), 1)}%</td>
                {r.faturamentoPorAno.map((f, k) => (
                  <td key={f.ano}>{brl(r.porSocio.reduce((a, s) => a + s.mediaPorAno[k].media, 0))}</td>
                ))}
                <td>{brl(r.divididoAposWinston)}</td>
                <td>{brl(r.totalDividido)}</td>
              </tr>
            </tfoot>
          </table>
        </Rolavel>
      </Card>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <GraficoFaturamentoSobra r={r} />
        <GraficoSaldoCaixa r={r} />
        {!MODO_JALLES && <GraficoSocios r={r} />}
        <div>
          <GraficoComparacao series={comparados} />
          <p className="mt-1 text-right text-xs text-slate-500">
            Cenários escolhidos em{' '}
            <button className="underline" onClick={() => ir('comparador')}>
              Comparar cenários
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
