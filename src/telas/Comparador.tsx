import { useMemo, type ReactNode } from 'react'
import { CORES, GraficoComparacao } from '../components/graficos'
import { BotaoConfirmar, Card, Nota, R, Rolavel, TituloTela } from '../components/ui'
import { custoEquipe, totalLiberado } from '../engine/derivados'
import { simularFluxo } from '../engine/fluxo'
import { brl, num, rotuloMes } from '../engine/formato'
import { resumoOrcamento } from '../engine/orcamento'
import { novoId, useApp } from '../state/store'
import { MODO_JALLES } from '../lib/modo'

export default function Comparador({ ir }: { ir: (id: string) => void }) {
  const app = useApp()
  const { estado } = app
  const sel = estado.cenarios.filter((c) => estado.comparar.includes(c.id))
  const res = useMemo(() => sel.map((c) => ({ c, r: simularFluxo(c), o: resumoOrcamento(c) })), [sel])

  const alternar = (id: string) => {
    const on = estado.comparar.includes(id)
    if (on) app.setComparar(estado.comparar.filter((x) => x !== id))
    else if (estado.comparar.length < 3) app.setComparar([...estado.comparar, id])
  }

  // todos os sócios que aparecem em algum cenário (por nome)
  const nomesSocios = [...new Set(res.flatMap(({ r }) => r.porSocio.map((s) => s.nome)))]

  const linhas: { rotulo: string; v: (x: (typeof res)[number]) => ReactNode }[] = [
    { rotulo: 'Preço (R$/kg)', v: ({ c }) => num(c.premissas.preco, 2) },
    { rotulo: 'Equipe por mês', v: ({ c }) => brl(custoEquipe(c.premissas)) },
    { rotulo: 'Prazo das notas', v: ({ c }) => `${c.premissas.prazoPagamentoDias} dias` },
    { rotulo: 'Dinheiro da Goialli/Jalles', v: ({ c }) => `${brl(totalLiberado(c.premissas))}${c.premissas.investidorAtivo ? ' (capital)' : ''}` },
    { rotulo: 'Equipamentos (Armário, cotação do fluxo)', v: ({ r }) => brl(r.linhas.reduce((s, l) => s + l.equipamentos, 0)) },
    { rotulo: 'Pago pela Goialli (orçamento)', v: ({ o }) => brl(o.goialli.max) },
    ...(res.some(({ o }) => o.fabrica.max > 0) ? [{ rotulo: 'Feito na fábrica (orçamento)', v: ({ o }: (typeof res)[number]) => brl(o.fabrica.max) }] : []),
    ...[0, 1].map((k) => ({ rotulo: `Faturamento ${res[0]?.r.faturamentoPorAno[k]?.ano ?? ''}`, v: ({ r }: (typeof res)[number]) => brl(r.faturamentoPorAno[k]?.valor ?? 0) })),
    { rotulo: 'Quitação', v: ({ c, r }) => (c.premissas.investidorAtivo ? 'não se aplica' : r.quitacao ? rotuloMes(r.quitacao, c.premissas.anoInicio) : 'não quita') },
    { rotulo: `Caixa em ${rotuloMes(12, res[0]?.c.premissas.anoInicio)}`, v: ({ r }) => <R v={r.caixaFimPrimeiroAno} /> },
    { rotulo: `Caixa em ${rotuloMes(res[0]?.c.premissas.mesesHorizonte ?? 24, res[0]?.c.premissas.anoInicio)}`, v: ({ r }) => <R v={r.caixaFinal} /> },
    { rotulo: 'Menor caixa', v: ({ c, r }) => <><R v={r.menorCaixa.valor} /> <span className="text-xs text-slate-500">({rotuloMes(r.menorCaixa.n, c.premissas.anoInicio)})</span></> },
  ]
  if (!MODO_JALLES)
    linhas.push(
      { rotulo: 'Sócios por mês (regime)', v: ({ r }) => brl(r.divididoAposWinston) },
      { rotulo: 'Total dos sócios', v: ({ r }) => <b>{brl(r.totalDividido)}</b> },
    )

  return (
    <div className="space-y-4">
      <TituloTela titulo="Comparador de cenários">
        Salve, duplique e renomeie cenários. Marque até 3 para comparar lado a lado.
      </TituloTela>

      <Card
        titulo="Cenários salvos"
        acoes={
          <div className="flex flex-wrap gap-2">
            {app.modelos.map((m) => (
              <button key={m.nome} className="btn" onClick={() => app.adicionarCenario({ ...m.criar(), id: novoId('cen') })}>
                + {m.nome.split('.')[0]}
              </button>
            ))}
          </div>
        }
      >
        <ul className="divide-y divide-slate-100">
          {estado.cenarios.map((c) => {
            const marcado = estado.comparar.includes(c.id)
            const idx = estado.comparar.indexOf(c.id)
            return (
              <li key={c.id} className="flex flex-wrap items-center gap-2 py-2">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-verde"
                    checked={marcado}
                    disabled={!marcado && estado.comparar.length >= 3}
                    onChange={() => alternar(c.id)}
                    aria-label={`Comparar ${c.nome}`}
                  />
                  {marcado && <span className="h-2.5 w-2.5 rounded-full" style={{ background: CORES[sel.findIndex((s) => s.id === c.id) % 4] }} title={`posição ${idx + 1}`} />}
                </label>
                <input
                  aria-label="Nome do cenário"
                  className="campo campo-texto min-w-48 flex-1 font-medium"
                  value={c.nome}
                  onChange={(e) => app.renomear(c.id, e.target.value)}
                />
                {c.id === app.ativo.id ? (
                  <span className="rounded-full bg-verde px-2 py-0.5 text-xs font-semibold text-white">ativo</span>
                ) : (
                  <button className="btn" onClick={() => app.setAtivo(c.id)}>Ativar</button>
                )}
                <button className="btn" onClick={() => { app.setAtivo(c.id); ir('premissas') }}>Editar</button>
                <button className="btn" onClick={() => app.duplicar(c.id)}>Duplicar</button>
                <BotaoConfirmar disabled={estado.cenarios.length <= 1} confirmar="Excluir mesmo?" onConfirm={() => app.excluir(c.id)}>
                  Excluir
                </BotaoConfirmar>
              </li>
            )
          })}
        </ul>
      </Card>

      {res.length === 0 ? (
        <Nota>Marque ao menos um cenário para comparar.</Nota>
      ) : (
        <>
          <Card titulo="Lado a lado">
            <Rolavel>
              <table className="tabela">
                <thead>
                  <tr>
                    <th></th>
                    {res.map(({ c }, i) => (
                      <th key={c.id}>
                        <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ background: CORES[i] }} />
                        {c.nome}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {linhas.map((l) => (
                    <tr key={l.rotulo}>
                      <td>{l.rotulo}</td>
                      {res.map((x) => (
                        <td key={x.c.id}>{l.v(x)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </Rolavel>
          </Card>

          {!MODO_JALLES && (
          <Card titulo="Por sócio" subtitulo={`Recebido em 24 meses + parte do caixa em ${rotuloMes(res[0]?.c.premissas.mesesHorizonte ?? 24, res[0]?.c.premissas.anoInicio)} (caixa × participação).`}>
            <Rolavel>
              <table className="tabela">
                <thead>
                  <tr>
                    <th rowSpan={2}>Sócio</th>
                    {res.map(({ c }) => (
                      <th key={c.id} colSpan={3} className="text-center!">
                        {c.nome}
                      </th>
                    ))}
                  </tr>
                  <tr>
                    {res.map(({ c }) => [
                      <th key={c.id + 'r'}>Recebido</th>,
                      <th key={c.id + 'c'}>Parte do caixa</th>,
                      <th key={c.id + 't'}>Total</th>,
                    ])}
                  </tr>
                </thead>
                <tbody>
                  {nomesSocios.map((nome) => (
                    <tr key={nome}>
                      <td>{nome}</td>
                      {res.map(({ c, r }) => {
                        const s = r.porSocio.find((x) => x.nome === nome)
                        return s
                          ? [
                              <td key={c.id + 'r'}>{brl(s.total)}</td>,
                              <td key={c.id + 'c'}>{brl(s.parteCaixaFinal)}</td>,
                              <td key={c.id + 't'} className="font-semibold">{brl(s.totalComCaixa)}</td>,
                            ]
                          : [<td key={c.id + 'r'}>—</td>, <td key={c.id + 'c'}>—</td>, <td key={c.id + 't'}>—</td>]
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </Rolavel>
          </Card>
          )}

          <GraficoComparacao series={res.map(({ c, r }) => ({ nome: c.nome, r }))} />
        </>
      )}
    </div>
  )
}
