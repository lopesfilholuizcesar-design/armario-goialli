import type { ReactNode } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { brl } from '../engine/formato'
import type { ResultadoFluxo } from '../engine/tipos'
import { MODO_JALLES } from '../lib/modo'

export const CORES = ['#257DE0', '#F47230', '#00B894', '#F2A600']

/** Rótulo curto para o eixo: "120 mil", "1,2 mi". */
export function eixoCurto(v: number): string {
  const a = Math.abs(v)
  if (a >= 1e6) return `${(v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi`
  if (a >= 1e3) return `${(v / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} mil`
  return v.toLocaleString('pt-BR', { maximumFractionDigits: 0 })
}

export function brlCurto(v: number): string {
  const a = Math.abs(v)
  if (a >= 1e6) return `R$ ${(v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi`
  if (a >= 1e3) return `R$ ${(v / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} mil`
  return `R$ ${v.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}`
}

const eixo = { fontSize: 11, fill: '#64748b' }
const tooltipProps = {
  formatter: (v: unknown) => brl(Number(v)),
  contentStyle: { borderRadius: 10, borderColor: '#cbd5e1', fontSize: 12 },
  labelStyle: { fontWeight: 600, color: '#1E3A2F' },
}
const legenda = { wrapperStyle: { fontSize: 12, paddingTop: 4 }, iconType: "circle" as const, iconSize: 8, itemSorter: null }

function Caixa({ titulo, children, altura = 260 }: { titulo: string; children: ReactNode; altura?: number }) {
  return (
    <figure className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">
      <figcaption className="mb-2 text-sm font-semibold text-verde">{titulo}</figcaption>
      <div style={{ height: altura }}>
        <ResponsiveContainer width="100%" height="100%">
          {children as React.ReactElement}
        </ResponsiveContainer>
      </div>
    </figure>
  )
}

export function GraficoFaturamentoSobra({ r }: { r: ResultadoFluxo }) {
  const dados = r.linhas.map((l) => ({ mes: l.rotulo, Faturamento: l.nota, 'Sobra do mês': l.sobra }))
  return (
    <Caixa titulo="Faturamento e sobra do mês">
      <ComposedChart data={dados} margin={{ top: 4, right: 8, left: 4, bottom: 0 }}>
        <CartesianGrid stroke="#e2e8f0" vertical={false} />
        <XAxis dataKey="mes" tick={eixo} interval="preserveStartEnd" tickLine={false} axisLine={{ stroke: '#cbd5e1' }} />
        <YAxis tick={eixo} tickFormatter={eixoCurto} width={62} tickLine={false} axisLine={false} />
        <Tooltip {...tooltipProps} />
        <Legend {...legenda} />
        <ReferenceLine y={0} stroke="#94a3b8" />
        <Bar isAnimationActive={false} dataKey="Faturamento" fill={CORES[0]} radius={[4, 4, 0, 0]} maxBarSize={22} />
        <Line isAnimationActive={false} dataKey="Sobra do mês" stroke={CORES[1]} strokeWidth={2} dot={{ r: 2.5 }} activeDot={{ r: 5 }} />
      </ComposedChart>
    </Caixa>
  )
}

export function GraficoSaldoCaixa({ r }: { r: ResultadoFluxo }) {
  const dados = r.linhas.map((l) => ({
    mes: l.rotulo,
    'Saldo do adiantamento': l.saldoAdiantamento,
    'Caixa da empresa': l.caixa,
  }))
  return (
    <Caixa titulo="Saldo do adiantamento e caixa da empresa">
      <LineChart data={dados} margin={{ top: 4, right: 8, left: 4, bottom: 0 }}>
        <CartesianGrid stroke="#e2e8f0" vertical={false} />
        <XAxis dataKey="mes" tick={eixo} interval="preserveStartEnd" tickLine={false} axisLine={{ stroke: '#cbd5e1' }} />
        <YAxis tick={eixo} tickFormatter={eixoCurto} width={62} tickLine={false} axisLine={false} />
        <Tooltip {...tooltipProps} />
        <Legend {...legenda} />
        <ReferenceLine y={0} stroke="#94a3b8" />
        <Line isAnimationActive={false} dataKey="Caixa da empresa" stroke={CORES[0]} strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
        <Line isAnimationActive={false} dataKey="Saldo do adiantamento" stroke={CORES[1]} strokeWidth={2} strokeDasharray="5 3" dot={false} activeDot={{ r: 5 }} />
      </LineChart>
    </Caixa>
  )
}

export function GraficoSocios({ r }: { r: ResultadoFluxo }) {
  const dados = r.linhas.map((l) => {
    const o: Record<string, number | string> = { mes: l.rotulo }
    r.socios.forEach((_, i) => (o['s' + i] = l.porSocio[i]))
    return o
  })
  return (
    <Caixa titulo="Quanto cada sócio recebe por mês">
      <BarChart data={dados} margin={{ top: 4, right: 8, left: 4, bottom: 0 }}>
        <CartesianGrid stroke="#e2e8f0" vertical={false} />
        <XAxis dataKey="mes" tick={eixo} interval="preserveStartEnd" tickLine={false} axisLine={{ stroke: '#cbd5e1' }} />
        <YAxis tick={eixo} tickFormatter={eixoCurto} width={62} tickLine={false} axisLine={false} />
        <Tooltip {...tooltipProps} />
        <Legend {...legenda} />
        {r.socios.map((s, i) => (
          <Bar isAnimationActive={false}
            key={s.id}
            dataKey={'s' + i}
            name={s.nome}
            stackId="s"
            fill={CORES[i % CORES.length]}
            stroke="#fff"
            strokeWidth={1}
            maxBarSize={22}
            radius={i === r.socios.length - 1 ? [4, 4, 0, 0] : 0}
          />
        ))}
      </BarChart>
    </Caixa>
  )
}

export interface SerieComparacao {
  nome: string
  r: ResultadoFluxo
}

export function GraficoComparacao({ series }: { series: SerieComparacao[] }) {
  const ls = series[0]?.r.linhas ?? []
  const mes12 = ls[Math.min(12, ls.length) - 1]?.rotulo ?? 'dez/27'
  const mesFim = ls[ls.length - 1]?.rotulo ?? 'fim'
  const metricas: { rotulo: string; f: (r: ResultadoFluxo) => number }[] = [
    ...(MODO_JALLES ? [] : [{ rotulo: 'Sócios (24 meses)', f: (r: ResultadoFluxo) => r.totalDividido }]),
    { rotulo: `Caixa ${mes12}`, f: (r) => r.caixaFimPrimeiroAno },
    { rotulo: `Caixa ${mesFim}`, f: (r) => r.caixaFinal },
    { rotulo: 'Menor caixa', f: (r) => r.menorCaixa.valor },
  ]
  const dados = metricas.map((m) => {
    const o: Record<string, number | string> = { metrica: m.rotulo }
    series.forEach((s, i) => (o['c' + i] = m.f(s.r)))
    return o
  })
  return (
    <Caixa titulo="Comparação dos cenários" altura={280}>
      <BarChart data={dados} margin={{ top: 4, right: 8, left: 4, bottom: 0 }}>
        <CartesianGrid stroke="#e2e8f0" vertical={false} />
        <XAxis dataKey="metrica" tick={eixo} tickLine={false} axisLine={{ stroke: '#cbd5e1' }} interval={0} />
        <YAxis tick={eixo} tickFormatter={eixoCurto} width={62} tickLine={false} axisLine={false} />
        <Tooltip {...tooltipProps} />
        <Legend {...legenda} />
        <ReferenceLine y={0} stroke="#94a3b8" />
        {series.map((s, i) => (
          <Bar isAnimationActive={false} key={s.nome + i} dataKey={'c' + i} name={s.nome} fill={CORES[i % CORES.length]} radius={[4, 4, 0, 0]} maxBarSize={34} />
        ))}
      </BarChart>
    </Caixa>
  )
}

/** Quanto o investidor recebe por mês, o acumulado e a linha do capital investido. */
export function GraficoPotencial({
  dados,
  capital,
  titulo,
  rotuloMensal,
  rotuloAcumulado,
  rotuloCapital = 'capital',
}: {
  dados: { mes: string; mensal: number; acumulado: number }[]
  capital: number
  titulo: string
  rotuloMensal: string
  rotuloAcumulado: string
  rotuloCapital?: string
}) {
  const d = dados.map((x) => ({ mes: x.mes, [rotuloMensal]: x.mensal, [rotuloAcumulado]: x.acumulado }))
  return (
    <Caixa titulo={titulo} altura={280}>
      <ComposedChart data={d} margin={{ top: 4, right: 8, left: 4, bottom: 0 }}>
        <CartesianGrid stroke="#e2e8f0" vertical={false} />
        <XAxis dataKey="mes" tick={eixo} interval="preserveStartEnd" tickLine={false} axisLine={{ stroke: '#cbd5e1' }} />
        <YAxis tick={eixo} tickFormatter={eixoCurto} width={62} tickLine={false} axisLine={false} domain={[0, (max: number) => Math.max(max, capital) * 1.08]} />
        <Tooltip {...tooltipProps} />
        <Legend {...legenda} />
        <ReferenceLine y={0} stroke="#94a3b8" />
        {capital > 0 && (
          <ReferenceLine
            y={capital}
            stroke={CORES[3]}
            strokeDasharray="5 3"
            label={{ value: `${rotuloCapital} ${brlCurto(capital)}`, position: 'insideTopLeft', fontSize: 11, fill: '#9a6b00' }}
          />
        )}
        <Bar isAnimationActive={false} dataKey={rotuloMensal} fill={CORES[2]} radius={[4, 4, 0, 0]} maxBarSize={22} />
        <Line isAnimationActive={false} dataKey={rotuloAcumulado} stroke={CORES[0]} strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
      </ComposedChart>
    </Caixa>
  )
}
