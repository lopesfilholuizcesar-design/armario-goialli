import { useState } from 'react'
import { Card, Grade, Kpi, NumCampo, NumInput, Rolavel, TituloTela } from '../components/ui'
import { capacidade, insumosPara, necessidadePorMes } from '../engine/capacidade'
import { kgVendavelPorSaco } from '../engine/derivados'
import { brl, num, rotuloMes } from '../engine/formato'
import type { Premissas } from '../engine/tipos'
import { useApp } from '../state/store'
import { MesSelect } from './Premissas'

export default function Producao() {
  const { ativo, setPremissas } = useApp()
  const p = ativo.premissas
  const set = <K extends keyof Premissas>(k: K) => (v: Premissas[K]) => setPremissas({ [k]: v } as Partial<Premissas>)
  const rot = (n: number) => rotuloMes(n, p.anoInicio)
  const [alvo, setAlvo] = useState(p.producaoRegime)
  const fases = [capacidade(p, 1), capacidade(p, 2)]
  const nec = necessidadePorMes(p)
  const ins = insumosPara(p, alvo)
  const maxSacos = Math.max(...fases.flatMap((f) => f.etapas.map((e) => e.sacosMes)))

  return (
    <div className="space-y-4">
      <TituloTela titulo="Produção e capacidade">
        Quanto os containers, o galpão e a autoclave conseguem produzir por mês, qual etapa limita a produção e quanto de saco e insumo é preciso.
      </TituloTela>

      <Card titulo="Parâmetros">
        <Grade cols="grid-cols-2 md:grid-cols-4 xl:grid-cols-6">
          <NumCampo rotulo="Containers" value={p.containers} casas={0} onChange={set('containers')} />
          <NumCampo rotulo="Sacos por container" value={p.sacosPorContainer} casas={0} onChange={set('sacosPorContainer')} />
          <NumCampo rotulo="Dias de incubação" value={p.diasIncubacao} casas={0} onChange={set('diasIncubacao')} min={1} />
          <NumCampo rotulo="Dias de frutificação" value={p.diasFrutificacao} casas={0} onChange={set('diasFrutificacao')} min={1} />
          <NumCampo rotulo="Sacos por massada" value={p.sacosPorMassada} casas={0} onChange={set('sacosPorMassada')} />
          <NumCampo rotulo="Massadas por dia" value={p.massadasPorDia} casas={1} onChange={set('massadasPorDia')} />
          <NumCampo rotulo="Dias úteis da autoclave" value={p.diasUteisMes} casas={0} onChange={set('diasUteisMes')} />
          <NumCampo rotulo="Containers de incubação (fase 1)" value={p.containersIncubacaoFase1} casas={0} onChange={set('containersIncubacaoFase1')} />
          <NumCampo rotulo="Capacidade do galpão (sacos)" value={p.capacidadeGalpaoSacos} casas={0} onChange={set('capacidadeGalpaoSacos')} />
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-600">Galpão a partir de</span>
            <MesSelect ariaLabel="Mês do galpão" value={p.mesGalpao} onChange={set('mesGalpao')} max={p.mesesHorizonte} anoInicio={p.anoInicio} />
          </div>
          <Kpi rotulo="Vendável por saco" valor={`${num(kgVendavelPorSaco(p), 3)} kg`} />
          <Kpi rotulo="Ciclo total" valor={`${p.diasIncubacao + p.diasFrutificacao} dias`} />
        </Grade>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {fases.map((f) => (
          <Card
            key={f.fase}
            titulo={`Fase ${f.fase}: ${f.descricao}`}
            subtitulo={f.fase === 1 ? `até ${rot(p.mesGalpao - 1)}` : `a partir de ${rot(p.mesGalpao)}`}
          >
            <div className="mb-3 flex items-baseline gap-2">
              <span className="text-3xl font-bold text-verde">{num(f.gargalo.toneladasMes, 1, 1)} t/mês</span>
              <span className="text-sm text-slate-500">capacidade</span>
            </div>
            <div className="space-y-2">
              {f.etapas.map((e) => {
                const gargalo = e === f.gargalo
                return (
                  <div key={e.nome}>
                    <div className="flex justify-between text-sm">
                      <span className={gargalo ? 'font-semibold text-red-700' : ''}>
                        {e.nome} {gargalo && <span className="ml-1 rounded bg-red-100 px-1.5 text-[11px] font-bold">gargalo</span>}
                      </span>
                      <span className="text-slate-600">
                        {num(e.sacosMes)} sacos · {num(e.toneladasMes, 1, 1)} t
                      </span>
                    </div>
                    <div className="mt-1 h-2.5 rounded-full bg-slate-100">
                      <div
                        className={`h-2.5 rounded-full ${gargalo ? 'bg-s2' : 'bg-s1'}`}
                        style={{ width: `${Math.min(100, (e.sacosMes / maxSacos) * 100)}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
            <p className="mt-3 text-xs text-slate-500">
              {num(f.gargalo.sacosMes / Math.max(1, p.sacosPorMassada), 1)} massadas por mês na capacidade máxima.
            </p>
          </Card>
        ))}
      </div>

      <Card titulo="Necessidade mês a mês" subtitulo="Sacos preparados para a venda de cada mês, comparados com a capacidade da fase.">
        <Rolavel>
          <table className="tabela">
            <thead>
              <tr>
                <th>Mês</th>
                <th>Venda (t)</th>
                <th>Sacos</th>
                <th>Massadas</th>
                <th>Substrato (kg)</th>
                <th>Fase</th>
                <th>Capacidade (t)</th>
                <th>Folga (t)</th>
              </tr>
            </thead>
            <tbody>
              {nec.map((m) => (
                <tr key={m.n}>
                  <td>{rot(m.n)}</td>
                  <td>{num(m.toneladas, 1, 1)}</td>
                  <td>{num(m.sacos)}</td>
                  <td>{num(m.massadas, 1)}</td>
                  <td>{num(m.substratoKg)}</td>
                  <td>{m.fase}</td>
                  <td>{num(m.capacidadeT, 1, 1)}</td>
                  <td className={m.folga < 0 ? 'neg font-semibold' : 'text-s3'}>{num(m.folga, 1, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Rolavel>
      </Card>

      <Card
        titulo="Sacos e insumos para um volume"
        acoes={
          <div className="flex items-center gap-2 text-sm">
            <span>Volume</span>
            <NumInput ariaLabel="Toneladas" className="w-20" value={alvo} onChange={setAlvo} casas={2} />
            <span>t/mês</span>
          </div>
        }
      >
        <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Kpi rotulo="Sacos por mês" valor={num(ins.sacos)} />
          <Kpi rotulo="Massadas por mês" valor={num(ins.massadas, 1)} detalhe={`${num(ins.massadas / Math.max(1, p.diasUteisMes), 1)} por dia útil`} />
          <Kpi rotulo="Substrato" valor={`${num(ins.substratoKg / 1000, 1)} t`} />
          <Kpi rotulo="Custo dos insumos" valor={brl(ins.itens.reduce((s, i) => s + i.custo, 0))} detalhe={`+ sacos ${brl(ins.sacos * p.custoSaco)} + spawn ${brl(ins.sacos * p.custoSpawn)}`} />
        </div>
        <Rolavel>
          <table className="tabela">
            <thead>
              <tr>
                <th>Insumo</th>
                <th>kg por mês</th>
                <th>Custo</th>
              </tr>
            </thead>
            <tbody>
              {ins.itens.map((i) => (
                <tr key={i.nome}>
                  <td>{i.nome}</td>
                  <td>{num(i.kg, 1)}</td>
                  <td>{brl(i.custo, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Rolavel>
      </Card>
    </div>
  )
}
