const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

/** n = 1 → jan/27 (quando anoInicio = 2027) */
export function rotuloMes(n: number, anoInicio = 2027): string {
  const ano = anoInicio + Math.floor((n - 1) / 12)
  return `${MESES[(((n - 1) % 12) + 12) % 12]}/${String(ano % 100).padStart(2, '0')}`
}

export function anoDoMes(n: number, anoInicio = 2027): number {
  return anoInicio + Math.floor((n - 1) / 12)
}

export function nomeMes(n: number): string {
  return MESES[(((n - 1) % 12) + 12) % 12]
}

const cacheMoeda = new Map<number, Intl.NumberFormat>()
const cacheNum = new Map<string, Intl.NumberFormat>()

export function brl(v: number, casas = 0): string {
  if (!Number.isFinite(v)) return '—'
  let f = cacheMoeda.get(casas)
  if (!f) {
    f = new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: casas,
      maximumFractionDigits: casas,
    })
    cacheMoeda.set(casas, f)
  }
  // evita "-R$ 0"
  const r = Math.abs(v) < 0.5 / 10 ** casas ? 0 : v
  return f.format(r).replace(/ /g, ' ')
}

export function num(v: number, casas = 0, minCasas = casas): string {
  if (!Number.isFinite(v)) return '—'
  const k = `${casas}-${minCasas}`
  let f = cacheNum.get(k)
  if (!f) {
    f = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: minCasas, maximumFractionDigits: casas })
    cacheNum.set(k, f)
  }
  const r = Math.abs(v) < 0.5 / 10 ** casas ? 0 : v
  return f.format(r)
}

export function pct(v: number, casas = 0): string {
  return `${num(v, casas)}%`
}

/** Lê um número digitado no formato brasileiro ("1.234,56", "0,495", "12,9") ou com ponto decimal ("0.495"). */
export function lerNumero(txt: string): number | null {
  let s = txt.trim().replace(/\s/g, '').replace(/^R\$/i, '').replace(/%$/, '')
  if (s === '' || s === '-') return null
  if (s.includes(',')) {
    s = s.replace(/\./g, '').replace(',', '.')
  } else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, '')
  }
  const v = Number(s)
  return Number.isFinite(v) ? v : null
}
