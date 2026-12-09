import { useState } from 'react'
import { Alternar, Card, Kpi, NumInput, R, Rolavel, TituloTela } from '../components/ui'
import { brl, num } from '../engine/formato'
import { mesTipico, pontoEquilibrioT, type MesTipico as M } from '../engine/mesTipico'
import { useApp } from '../state/store'
import { MODO_JALLES, NOME_WINSTON } from '../lib/modo'

export default function MesTipico() {
  const { ativo } = useApp()
  const p = ativo.premissas
  const [t, setT] = useState(p.producaoRegime)
  const [comWinston, setComWinston] = useState(true)
  const o = { incluirWinston: comWinston }
  const durante = mesTipico(p, t, { ...o, quitado: p.investidorAtivo })
  const depois = mesTipico(p, t, { ...o, quitado: true })
  const peDurante = pontoEquilibrioT(p, { ...o, quitado: p.investidorAtivo })
  const peDepois = pontoEquilibrioT(p, { ...o, quitado: true })
  const div = p.pctDividido / 100
  const sens: number[] = []
  for (let x = 2; x <= 7.0001; x += 0.5) sens.push(Math.round(x * 10) / 10)

  const linhas: { rotulo: string; f: (m: M) => number; sinal?: number; forte?: boolean }[] = [
    { rotulo: 'Nota', f: (m) => m.nota },
    { rotulo: `Abatimento (${num(p.abatimentoPct)}%)`, f: (m) => m.abatimento, sinal: -1 },
    { rotulo: 'Recebido', f: (m) => m.recebido, forte: true },
    { rotulo: 'Royalties', f: (m) => m.royalties },
    { rotulo: `Imposto (${num(p.impostoPct)}%)`, f: (m) => m.imposto, sinal: -1 },
    { rotulo: 'Custo variável', f: (m) => m.custoVariavel, sinal: -1 },
    { rotulo: 'Equipe e outros (fixos)', f: (m) => m.fixos, sinal: -1 },
    { rotulo: NOME_WINSTON, f: (m) => m.winston, sinal: -1 },
    { rotulo: 'Sobra do mês', f: (m) => m.sobra, forte: true },
    ...(MODO_JALLES ? [] : [{ rotulo: `Para os sócios (${num(p.pctDividido)}%)`, f: (m: M) => Math.max(0, m.sobra) * div }]),
  ]

  return (
    <div className="space-y-4">
      <TituloTela titulo="Simulador de um mês típico">
        Um mês com produção estável, nota recebida no mês, antes e depois de quitar o adiantamento.
      </TituloTela>
      <Card>
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm font-medium">
            Volume vendido
            <NumInput ariaLabel="Toneladas no mês" className="w-24" value={t} onChange={setT} />
            t/mês
          </label>
          <input type="range" min={0} max={10} step={0.1} value={t} onChange={(e) => setT(Number(e.target.value))} className="w-48 accent-verde" aria-label="Volume" />
          <Alternar rotulo={MODO_JALLES ? 'Incluir as parcelas do investimento inicial' : 'Incluir o pagamento ao Winston'} valor={comWinston} onChange={setComWinston} />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_20rem]">
        <Card titulo={`Mês típico com ${num(t, 1)} t (R$ ${num(p.preco, 2)}/kg)`}>
          <Rolavel>
            <table className="tabela">
              <thead>
                <tr>
                  <th></th>
                  <th>{p.investidorAtivo ? 'Sem abatimento' : 'Durante a quitação'}</th>
                  <th>Depois da quitação</th>
                </tr>
              </thead>
              <tbody>
                {linhas.map((l) => (
                  <tr key={l.rotulo} className={l.forte ? 'font-semibold' : ''}>
                    <td>{l.rotulo}</td>
                    <td><R v={(l.sinal ?? 1) * l.f(durante)} /></td>
                    <td><R v={(l.sinal ?? 1) * l.f(depois)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Rolavel>
        </Card>
        <div className="space-y-3">
          <Kpi rotulo="Ponto de equilíbrio (durante)" valor={peDurante === null ? 'sem margem' : `${num(peDurante, 2)} t`} detalhe="sobra = 0" />
          <Kpi rotulo="Ponto de equilíbrio (depois)" valor={peDepois === null ? 'sem margem' : `${num(peDepois, 2)} t`} />
          <Card titulo="Unidades produzidas pela Goialli">
            <ul className="space-y-1 text-sm">
              <li className="flex justify-between"><span>Pouch 80 g ({num(p.mix.pouchPct)}%)</span><b>{num(durante.pouch)}</b></li>
              <li className="flex justify-between"><span>Lata ~180 g ({num(p.mix.lataPct)}%)</span><b>{num(durante.lata)}</b></li>
              <li className="flex justify-between"><span>Balde 1 kg ({num(p.mix.baldePct)}%)</span><b>{num(durante.balde)}</b></li>
            </ul>
          </Card>
        </div>
      </div>

      <Card titulo="Sensibilidade de 2 a 7 t" subtitulo={MODO_JALLES ? 'Sobra do mês por volume vendido.' : 'Sobra do mês e parte dos sócios por volume vendido.'}>
        <Rolavel>
          <table className="tabela">
            <thead>
              <tr>
                <th>Volume</th>
                <th>Nota</th>
                <th>Sobra durante</th>
                {!MODO_JALLES && <th>Sócios durante</th>}
                <th>Sobra depois</th>
                {!MODO_JALLES && <th>Sócios depois</th>}
              </tr>
            </thead>
            <tbody>
              {sens.map((x) => {
                const a = mesTipico(p, x, { ...o, quitado: p.investidorAtivo })
                const b = mesTipico(p, x, { ...o, quitado: true })
                return (
                  <tr key={x} className={Math.abs(x - t) < 0.05 ? 'bg-dourado-claro font-semibold' : ''}>
                    <td>{num(x, 1, 1)} t</td>
                    <td>{brl(a.nota)}</td>
                    <td><R v={a.sobra} /></td>
                    {!MODO_JALLES && <td>{brl(Math.max(0, a.sobra) * div)}</td>}
                    <td><R v={b.sobra} /></td>
                    {!MODO_JALLES && <td>{brl(Math.max(0, b.sobra) * div)}</td>}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Rolavel>
      </Card>
    </div>
  )
}
