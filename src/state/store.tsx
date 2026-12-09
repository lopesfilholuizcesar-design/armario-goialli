import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { cenarioA, cenarioB, cenarioC, cenariosPadrao, premissasPadrao } from '../engine/padrao'
import type { Cenario, Premissas } from '../engine/tipos'

const CHAVE = 'armario-goialli:v1'

export interface Estado {
  versao: 2
  cenarios: Cenario[]
  ativoId: string
  comparar: string[]
}

export function novoId(prefixo = 'id'): string {
  return `${prefixo}-${Math.random().toString(36).slice(2, 9)}`
}

function estadoInicial(): Estado {
  const cenarios = cenariosPadrao()
  return { versao: 2, cenarios, ativoId: cenarios[0].id, comparar: cenarios.map((c) => c.id) }
}

/** Completa campos que faltem (arquivos de versões antigas) com os valores padrão. */
function normalizarCenario(c: Partial<Cenario>): Cenario {
  const base = premissasPadrao()
  const p = { ...base, ...(c.premissas ?? {}) } as Premissas
  p.mix = { ...base.mix, ...(c.premissas?.mix ?? {}) }
  return {
    id: c.id ?? novoId('cen'),
    nome: c.nome ?? 'Cenário',
    descricao: c.descricao ?? '',
    premissas: p,
    orcamento: Array.isArray(c.orcamento) ? c.orcamento : cenarioA().orcamento,
  }
}

export function validarEstado(dados: unknown): Estado {
  const d = dados as Partial<Estado>
  if (!d || !Array.isArray(d.cenarios) || d.cenarios.length === 0) throw new Error('Arquivo sem cenários.')
  const cenarios = d.cenarios.map(normalizarCenario)
  // versão 1 → 2: a autoclave faz 1 massada por dia (antes o padrão era 2)
  if ((Number((d as { versao?: unknown }).versao) || 1) < 2)
    for (const c of cenarios) if (c.premissas.massadasPorDia === 2) c.premissas.massadasPorDia = 1
  const ids = new Set(cenarios.map((c) => c.id))
  const ativoId = d.ativoId && ids.has(d.ativoId) ? d.ativoId : cenarios[0].id
  const comparar = (Array.isArray(d.comparar) ? d.comparar : []).filter((id) => ids.has(id)).slice(0, 3)
  return { versao: 2, cenarios, ativoId, comparar }
}

function carregar(): Estado {
  try {
    const txt = localStorage.getItem(CHAVE)
    if (txt) return validarEstado(JSON.parse(txt))
  } catch {
    /* usa o padrão */
  }
  return estadoInicial()
}

interface Api {
  estado: Estado
  ativo: Cenario
  setAtivo: (id: string) => void
  atualizarCenario: (id: string, f: (c: Cenario) => Cenario) => void
  atualizarAtivo: (f: (c: Cenario) => Cenario) => void
  setPremissas: (patch: Partial<Premissas>) => void
  adicionarCenario: (c: Cenario, ativar?: boolean) => void
  duplicar: (id: string) => void
  renomear: (id: string, nome: string) => void
  excluir: (id: string) => void
  setComparar: (ids: string[]) => void
  exportarJson: () => string
  importarJson: (txt: string) => void
  restaurarPadrao: () => void
  modelos: { nome: string; criar: () => Cenario }[]
}

const Ctx = createContext<Api | null>(null)

export function ProvedorEstado({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>(carregar)

  useEffect(() => {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(estado))
    } catch {
      /* armazenamento indisponível */
    }
  }, [estado])

  const ativo = useMemo(
    () => estado.cenarios.find((c) => c.id === estado.ativoId) ?? estado.cenarios[0],
    [estado.cenarios, estado.ativoId],
  )

  const atualizarCenario = useCallback((id: string, f: (c: Cenario) => Cenario) => {
    setEstado((e) => ({ ...e, cenarios: e.cenarios.map((c) => (c.id === id ? f(c) : c)) }))
  }, [])

  const adicionarCenario = useCallback((c: Cenario, ativar = true) => {
    setEstado((e) => ({
      ...e,
      cenarios: [...e.cenarios, c],
      ativoId: ativar ? c.id : e.ativoId,
      comparar: e.comparar.length < 3 ? [...e.comparar, c.id] : e.comparar,
    }))
  }, [])

  const api: Api = {
    estado,
    ativo,
    setAtivo: (id) => setEstado((e) => ({ ...e, ativoId: id })),
    atualizarCenario,
    atualizarAtivo: (f) => atualizarCenario(ativo.id, f),
    setPremissas: (patch) => atualizarCenario(ativo.id, (c) => ({ ...c, premissas: { ...c.premissas, ...patch } })),
    adicionarCenario,
    duplicar: (id) => {
      const c = estado.cenarios.find((x) => x.id === id)
      if (!c) return
      adicionarCenario({ ...structuredClone(c), id: novoId('cen'), nome: `${c.nome} (cópia)` })
    },
    renomear: (id, nome) => atualizarCenario(id, (c) => ({ ...c, nome })),
    excluir: (id) =>
      setEstado((e) => {
        if (e.cenarios.length <= 1) return e
        const cenarios = e.cenarios.filter((c) => c.id !== id)
        return {
          ...e,
          cenarios,
          ativoId: e.ativoId === id ? cenarios[0].id : e.ativoId,
          comparar: e.comparar.filter((x) => x !== id),
        }
      }),
    setComparar: (ids) => setEstado((e) => ({ ...e, comparar: ids.slice(0, 3) })),
    exportarJson: () => JSON.stringify({ ...estado, exportadoEm: new Date().toISOString() }, null, 2),
    importarJson: (txt) => setEstado(validarEstado(JSON.parse(txt))),
    restaurarPadrao: () => setEstado(estadoInicial()),
    modelos: [
      { nome: 'A. Plano original', criar: cenarioA },
      { nome: 'B. Goialli com contrapartidas', criar: cenarioB },
      { nome: 'C. Jalles sócio', criar: cenarioC },
    ],
  }
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export function useApp(): Api {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp fora do provedor')
  return v
}
