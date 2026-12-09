import { useMemo, useState } from 'react'
import { Alternar, Card, NumCampo, NumInput, Nota, Rolavel, TituloTela } from '../components/ui'
import { custoVariavelPorKg, equipeOutrosMensal } from '../engine/derivados'
import { simularFluxo } from '../engine/fluxo'
import { brl, num, rotuloMes } from '../engine/formato'
import { precoMinimo } from '../engine/mesTipico'
import { adiantamentoMinimo } from '../engine/negociacao'
import { useApp } from '../state/store'

export default function Negociacao() {
  const { ativo } = useApp()
  const p = ativo.premissas
  const rot = (n: number | null) => (n === null ? (p.investidorAtivo ? 'não se aplica' : 'não quita') : rotuloMes(n, p.anoInicio))
  const [volumes, setVolumes] = useState<number[]>([3.5, 4, 5.9])
  const [alvo, setAlvo] = useState(10000)
  const [comWinston, setComWinston] = useState(true)
  const [passo, setPasso] = useState(1000)
  const o = { incluirWinston: comWinston }

  const quitacaoCom = (preco: number | null) => (preco === null ? null : simularFluxo({ ...ativo, premissas: { ...p, preco } }).quitacao)

  const adiant = useMemo(() => [0, 30].map((d) => adiantamentoMinimo(ativo, d, passo)), [ativo, passo])

  return (
    <div className="space-y-4">
      <TituloTela titulo="Ferramentas de negociação">
        Até onde dá para ceder no preço e no adiantamento, com as demais premissas do cenário <b>{ativo.nome}</b>.
      </TituloTela>

      <Card
        titulo="Preço mínimo por kg"
        subtitulo={`Mês típico: fixos ${brl(equipeOutrosMensal(p))} (equipe e outros)${comWinston ? ` + Winston ${brl(p.winstonValor)}` : ''}, custo variável ${brl(custoVariavelPorKg(p), 3)}/kg, imposto ${num(p.impostoPct)}%, abatimento ${num(p.abatimentoPct)}% durante a quitação.`}
      >
        <div className="mb-3 flex flex-wrap items-end gap-4">
          <div className="w-48">
            <NumCampo rotulo="Sobra-alvo por mês" prefixo="R$" value={alvo} onChange={setAlvo} />
          </div>
          <Alternar rotulo="Incluir o pagamento ao Winston" valor={comWinston} onChange={setComWinston} />
          <div className="flex items-end gap-2">
            {volumes.map((v, i) => (
              <div key={i} className="w-20">
                <label className="text-xs text-slate-500">Volume {i + 1}</label>
                <NumInput ariaLabel={`Volume ${i + 1}`} value={v} onChange={(x) => setVolumes(volumes.map((y, j) => (j === i ? x : y)))} />
              </div>
            ))}
            <button className="btn" onClick={() => setVolumes([...volumes, p.producaoRegime])}>+</button>
            {volumes.length > 1 && <button className="btn" onClick={() => setVolumes(volumes.slice(0, -1))}>−</button>}
          </div>
        </div>
        <Rolavel>
          <table className="tabela">
            <thead>
              <tr>
                <th>Volume</th>
                <th>Empate (durante)</th>
                <th>Empate (depois)</th>
                <th>Sobra {brl(alvo)} (durante)</th>
                <th>Sobra {brl(alvo)} (depois)</th>
                <th>Quitação no preço de empate</th>
                <th>Quitação com sobra-alvo</th>
              </tr>
            </thead>
            <tbody>
              {volumes.map((v, i) => {
                const e1 = precoMinimo(p, v, { ...o, quitado: false })
                const e2 = precoMinimo(p, v, { ...o, quitado: true })
                const a1 = precoMinimo(p, v, { ...o, quitado: false, sobraAlvo: alvo })
                const a2 = precoMinimo(p, v, { ...o, quitado: true, sobraAlvo: alvo })
                const f = (x: number | null) => (x === null ? '—' : `R$ ${num(x, 2, 2)}`)
                return (
                  <tr key={i}>
                    <td className="font-semibold">{num(v, 1, 1)} t</td>
                    <td className="font-semibold">{f(e1)}</td>
                    <td>{f(e2)}</td>
                    <td>{f(a1)}</td>
                    <td>{f(a2)}</td>
                    <td>{rot(quitacaoCom(e1))}</td>
                    <td>{rot(quitacaoCom(a1))}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Rolavel>
        <p className="mt-2 text-xs text-slate-500">
          Preço = (fixos ÷ kg + custo variável) ÷ (1 − abatimento − imposto). Depois da quitação o abatimento é zero. A quitação usa esse preço
          no fluxo de 24 meses do cenário (com a rampa).
        </p>
      </Card>

      <Card
        titulo="Adiantamento mínimo"
        subtitulo="Menor valor liberado de uma vez em janeiro que mantém o caixa ≥ 0 em todos os meses (busca binária)."
      >
        <div className="mb-3 w-48">
          <NumCampo rotulo="Arredondar para cima em" prefixo="R$" value={passo} onChange={setPasso} casas={0} />
        </div>
        <Rolavel>
          <table className="tabela">
            <thead>
              <tr>
                <th>Prazo das notas</th>
                <th>Mínimo exato</th>
                <th>Mínimo arredondado</th>
                <th>Quitação</th>
                <th>Menor caixa</th>
              </tr>
            </thead>
            <tbody>
              {adiant.map((a, i) => (
                <tr key={i}>
                  <td className="font-semibold">{[0, 30][i]} dias</td>
                  {a ? (
                    <>
                      <td>{brl(a.exato)}</td>
                      <td className="font-semibold text-verde">{brl(a.arredondado)}</td>
                      <td>{a.quitacao ? rotuloMes(a.quitacao, p.anoInicio) : 'não quita'}</td>
                      <td>{brl(a.menorCaixa)}</td>
                    </>
                  ) : (
                    <td colSpan={4}>Nem R$ 100 milhões mantêm o caixa positivo.</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </Rolavel>
        <div className="mt-3">
          <Nota>
            Usa o cenário ativo (preço R$ {num(p.preco, 2)}, equipe e outros {brl(equipeOutrosMensal(p))}, equipamentos pagos pelo Armário na
            cotação {p.cotacao === 'max' ? 'máxima' : p.cotacao === 'min' ? 'mínima' : 'média'}), troca o calendário por uma liberação única em
            janeiro, sem a reserva, e mantém o abatimento de {num(p.abatimentoPct)}% a partir de {rotuloMes(p.mesInicioAbatimento, p.anoInicio)}.
            Para reproduzir a referência, ative o cenário B.
          </Nota>
        </div>
      </Card>
    </div>
  )
}
