import { useEffect, useId, useState, type ReactNode } from 'react'
import { brl, lerNumero, num } from '../engine/formato'

export function Card({
  titulo,
  subtitulo,
  acoes,
  children,
  className = '',
}: {
  titulo?: ReactNode
  subtitulo?: ReactNode
  acoes?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm ${className}`}>
      {(titulo || acoes) && (
        <header className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            {titulo && <h2 className="text-base font-semibold text-verde">{titulo}</h2>}
            {subtitulo && <p className="text-xs text-slate-500">{subtitulo}</p>}
          </div>
          {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
        </header>
      )}
      {children}
    </section>
  )
}

export function Kpi({
  rotulo,
  valor,
  detalhe,
  tom = 'normal',
}: {
  rotulo: string
  valor: ReactNode
  detalhe?: ReactNode
  tom?: 'normal' | 'destaque' | 'alerta'
}) {
  const cores =
    tom === 'destaque'
      ? 'bg-verde text-white border-verde'
      : tom === 'alerta'
        ? 'bg-red-50 border-red-200 text-red-900'
        : 'bg-white border-slate-200/80 text-slate-800'
  return (
    <div className={`rounded-2xl border p-3 shadow-sm ${cores}`}>
      <div className={`text-xs font-medium ${tom === 'destaque' ? 'text-dourado' : 'text-slate-500'}`}>{rotulo}</div>
      <div className="mt-0.5 text-xl font-bold leading-tight sm:text-2xl">{valor}</div>
      {detalhe && <div className={`mt-0.5 text-xs ${tom === 'destaque' ? 'text-white/80' : 'text-slate-500'}`}>{detalhe}</div>}
    </div>
  )
}

/** Campo numérico no formato brasileiro (aceita "1.234,56" e "0.495"). */
export function NumInput({
  value,
  onChange,
  casas = 2,
  min,
  max,
  className = '',
  ariaLabel,
  id,
  milhar = true,
}: {
  value: number
  onChange: (v: number) => void
  casas?: number
  min?: number
  max?: number
  className?: string
  ariaLabel?: string
  id?: string
  /** false = sem separador de milhar (ex.: ano) */
  milhar?: boolean
}) {
  const [txt, setTxt] = useState<string | null>(null)
  const mostrado = txt ?? (milhar ? num(value, casas, 0) : num(value, casas, 0).replace(/\./g, ''))
  return (
    <input
      id={id}
      aria-label={ariaLabel}
      className={`campo ${className}`}
      inputMode="decimal"
      value={mostrado}
      onFocus={(e) => {
        setTxt(num(value, casas, 0).replace(/\./g, ''))
        const el = e.currentTarget
        requestAnimationFrame(() => el.select())
      }}
      onChange={(e) => {
        setTxt(e.target.value)
        const v = lerNumero(e.target.value)
        if (v === null) return
        let r = v
        if (min !== undefined) r = Math.max(min, r)
        if (max !== undefined) r = Math.min(max, r)
        onChange(r)
      }}
      onBlur={() => setTxt(null)}
    />
  )
}

export function Campo({
  rotulo,
  ajuda,
  sufixo,
  prefixo,
  children,
}: {
  rotulo: ReactNode
  ajuda?: ReactNode
  sufixo?: string
  prefixo?: string
  children: (id: string) => ReactNode
}) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs font-medium text-slate-600">
        {rotulo}
      </label>
      <div className="flex items-center gap-1.5">
        {prefixo && <span className="text-xs text-slate-500">{prefixo}</span>}
        <div className="min-w-0 flex-1">{children(id)}</div>
        {sufixo && <span className="w-10 shrink-0 text-xs text-slate-500">{sufixo}</span>}
      </div>
      {ajuda && <p className="text-[11px] leading-snug text-slate-500">{ajuda}</p>}
    </div>
  )
}

export function NumCampo({
  rotulo,
  value,
  onChange,
  casas = 2,
  sufixo,
  prefixo,
  ajuda,
  min = 0,
  max,
  milhar,
}: {
  rotulo: ReactNode
  value: number
  onChange: (v: number) => void
  casas?: number
  sufixo?: string
  prefixo?: string
  ajuda?: ReactNode
  min?: number
  max?: number
  milhar?: boolean
}) {
  return (
    <Campo rotulo={rotulo} ajuda={ajuda} sufixo={sufixo} prefixo={prefixo}>
      {(id) => <NumInput id={id} value={value} onChange={onChange} casas={casas} min={min} max={max} milhar={milhar} />}
    </Campo>
  )
}

export function Alternar({
  rotulo,
  valor,
  onChange,
  ajuda,
}: {
  rotulo: ReactNode
  valor: boolean
  onChange: (v: boolean) => void
  ajuda?: ReactNode
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 py-1">
      <button
        type="button"
        role="switch"
        aria-checked={valor}
        onClick={() => onChange(!valor)}
        className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition ${valor ? 'bg-verde' : 'bg-slate-300'}`}
      >
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${valor ? 'left-[18px]' : 'left-0.5'}`} />
      </button>
      <span className="text-sm">
        {rotulo}
        {ajuda && <span className="block text-[11px] text-slate-500">{ajuda}</span>}
      </span>
    </label>
  )
}

export function Segmentado<T extends string | number>({
  opcoes,
  valor,
  onChange,
}: {
  opcoes: { valor: T; rotulo: string }[]
  valor: T
  onChange: (v: T) => void
}) {
  return (
    <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 text-sm">
      {opcoes.map((o) => (
        <button
          key={String(o.valor)}
          type="button"
          onClick={() => onChange(o.valor)}
          className={`rounded-md px-3 py-1 font-medium transition ${o.valor === valor ? 'bg-verde text-white' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          {o.rotulo}
        </button>
      ))}
    </div>
  )
}

export function Grade({ children, cols = 'sm:grid-cols-2 lg:grid-cols-3' }: { children: ReactNode; cols?: string }) {
  return <div className={`grid grid-cols-1 gap-3 ${cols}`}>{children}</div>
}

/** Valor em R$ com vermelho para negativo. */
export function R({ v, casas = 0 }: { v: number; casas?: number }) {
  return <span className={v < -0.5 ? 'neg' : ''}>{brl(v, casas)}</span>
}

export function Nota({ children }: { children: ReactNode }) {
  return <p className="rounded-lg bg-dourado-claro px-3 py-2 text-xs leading-relaxed text-slate-700">{children}</p>
}

export function TituloTela({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="mb-4">
      <h1 className="text-xl font-bold text-verde sm:text-2xl">{titulo}</h1>
      {children && <p className="mt-1 max-w-3xl text-sm text-slate-600">{children}</p>}
    </div>
  )
}

export function Rolavel({ children }: { children: ReactNode }) {
  return <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">{children}</div>
}

/** Botão de exclusão com confirmação em dois toques (não depende de window.confirm). */
export function BotaoConfirmar({
  onConfirm,
  children,
  confirmar = 'Confirmar?',
  className = 'btn btn-perigo',
  ariaLabel,
  disabled,
}: {
  onConfirm: () => void
  children: ReactNode
  confirmar?: string
  className?: string
  ariaLabel?: string
  disabled?: boolean
}) {
  const [armado, setArmado] = useState(false)
  useEffect(() => {
    if (!armado) return
    const t = setTimeout(() => setArmado(false), 3000)
    return () => clearTimeout(t)
  }, [armado])
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      disabled={disabled}
      className={`${className} ${armado ? 'bg-red-600! text-white! border-red-600!' : ''}`}
      onClick={() => {
        if (armado) {
          setArmado(false)
          onConfirm()
        } else setArmado(true)
      }}
    >
      {armado ? confirmar : children}
    </button>
  )
}
