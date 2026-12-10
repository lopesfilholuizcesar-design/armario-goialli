import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from 'react'
import { useApp } from './state/store'
import { BotaoConfirmar } from './components/ui'
import { PainelProdutos } from './components/PainelProdutos'
import Painel from './telas/Painel'
import Premissas from './telas/Premissas'
import Orcamento from './telas/Orcamento'
import Producao from './telas/Producao'
import MesTipico from './telas/MesTipico'
import Fluxo from './telas/Fluxo'
import Jalles from './telas/Jalles'
import Comparador from './telas/Comparador'
import Negociacao from './telas/Negociacao'
import Guia from './telas/Guia'
import Potencial from './telas/Potencial'
import { MODO_JALLES } from './lib/modo'

interface Tela {
  id: string
  rotulo: string
  curto: string
  C: ComponentType<{ ir: (id: string) => void }>
}

const POTENCIAL: Tela = { id: 'potencial', rotulo: 'Potencial para o Jalles', curto: 'Potencial', C: Potencial }

export const TELAS: Tela[] = [
  { id: 'painel', rotulo: 'Painel', curto: 'Painel', C: Painel },
  ...(MODO_JALLES ? [POTENCIAL] : []),
  { id: 'premissas', rotulo: 'Premissas', curto: 'Premissas', C: Premissas },
  { id: 'orcamento', rotulo: 'Orçamento', curto: 'Orçamento', C: Orcamento },
  { id: 'producao', rotulo: 'Produção e capacidade', curto: 'Produção', C: Producao },
  { id: 'mes', rotulo: 'Mês típico', curto: 'Mês típico', C: MesTipico },
  { id: 'fluxo', rotulo: 'Fluxo mensal', curto: 'Fluxo', C: Fluxo },
  { id: 'jalles', rotulo: 'Jalles sócio', curto: 'Jalles', C: Jalles },
  ...(MODO_JALLES ? [] : [POTENCIAL]),
  { id: 'comparador', rotulo: 'Comparar cenários', curto: 'Comparar', C: Comparador },
  { id: 'negociacao', rotulo: 'Negociação', curto: 'Negociação', C: Negociacao },
  { id: 'guia', rotulo: 'Guia', curto: 'Guia', C: Guia },
].filter((t) => !(MODO_JALLES && (t.id === 'jalles' || t.id === 'negociacao')))

function telaDoHash(): string {
  const h = window.location.hash.replace(/^#\/?/, '')
  return TELAS.some((t) => t.id === h) ? h : 'painel'
}

export default function App() {
  const app = useApp()
  const [tela, setTela] = useState(telaDoHash)
  const [menu, setMenu] = useState(false)
  const [produtos, setProdutos] = useState(false)
  const fecharProdutos = useCallback(() => setProdutos(false), [])
  const [aviso, setAviso] = useState<string | null>(null)
  const [texto, setTexto] = useState<null | { modo: 'copiar' | 'colar'; valor: string }>(null)
  const arquivo = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const f = () => setTela(telaDoHash())
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])

  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), 3500)
    return () => clearTimeout(t)
  }, [aviso])

  const ir = (id: string) => {
    window.location.hash = id
    setTela(id)
    window.scrollTo({ top: 0 })
  }
  const atual = useMemo(() => TELAS.find((t) => t.id === tela) ?? TELAS[0], [tela])

  const exportar = () => {
    const blob = new Blob([app.exportarJson()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    const d = new Date()
    a.download = `armario-goialli-cenarios-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    setMenu(false)
    setAviso('Arquivo JSON exportado.')
  }
  const importar = async (f: File | undefined) => {
    if (!f) return
    try {
      app.importarJson(await f.text())
      setAviso('Cenários importados.')
    } catch (e) {
      setAviso(`Não foi possível importar: ${(e as Error).message}`)
    }
    setMenu(false)
    if (arquivo.current) arquivo.current.value = ''
  }

  const C = atual.C
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 bg-verde text-white shadow-md" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="mx-auto flex max-w-[1500px] items-center gap-3 px-4 py-2.5">
          <img src="./favicon.svg" alt="" className="h-8 w-8 rounded-lg" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold leading-tight sm:text-base"><span className="sm:hidden">Armário × Goialli</span><span className="hidden sm:inline">Armário dos Cogumelos × Goialli</span></div>
            <div className="hidden text-[11px] text-dourado sm:block">Simulador da parceria · jan/27 a dez/28</div>
          </div>
          <label className="sr-only" htmlFor="sel-cenario">
            Cenário ativo
          </label>
          <select
            id="sel-cenario"
            value={app.ativo.id}
            onChange={(e) => app.setAtivo(e.target.value)}
            className="max-w-[46vw] truncate rounded-lg border border-white/20 bg-verde-2 px-2 py-1.5 text-sm font-medium text-white outline-none focus:ring-2 focus:ring-dourado sm:max-w-xs"
          >
            {app.estado.cenarios.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
          {!MODO_JALLES && (
          <div className="relative">
            <button
              type="button"
              aria-label="Arquivo"
              onClick={() => setMenu((m) => !m)}
              className="rounded-lg border border-white/20 px-2.5 py-1.5 text-sm hover:bg-white/10"
            >
              ⋯
            </button>
            {menu && (
              <div className="absolute right-0 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-1.5 text-sm text-slate-700 shadow-xl">
                <button className="w-full rounded-lg px-3 py-2 text-left hover:bg-slate-100" onClick={exportar}>
                  Exportar cenários (JSON)
                </button>
                <button className="w-full rounded-lg px-3 py-2 text-left hover:bg-slate-100" onClick={() => arquivo.current?.click()}>
                  Importar cenários (JSON)
                </button>
                <button
                  className="w-full rounded-lg px-3 py-2 text-left hover:bg-slate-100"
                  onClick={async () => {
                    const valor = app.exportarJson()
                    setMenu(false)
                    try {
                      await navigator.clipboard.writeText(valor)
                      setAviso('Cenários copiados. Cole no outro aparelho em ⋯ → Colar cenários.')
                    } catch {
                      setTexto({ modo: 'copiar', valor })
                    }
                  }}
                >
                  Copiar cenários (texto)
                </button>
                <button
                  className="w-full rounded-lg px-3 py-2 text-left hover:bg-slate-100"
                  onClick={() => {
                    setMenu(false)
                    setTexto({ modo: 'colar', valor: '' })
                  }}
                >
                  Colar cenários (texto)
                </button>
                <BotaoConfirmar
                  className="w-full rounded-lg px-3 py-2 text-left text-red-700 hover:bg-red-50"
                  confirmar="Toque de novo para apagar tudo"
                  onConfirm={() => {
                    app.restaurarPadrao()
                    setAviso('Cenários padrão restaurados.')
                    setMenu(false)
                  }}
                >
                  Restaurar cenários padrão
                </BotaoConfirmar>
              </div>
            )}
            <input ref={arquivo} type="file" accept="application/json,.json" className="hidden" onChange={(e) => importar(e.target.files?.[0])} />
          </div>
          )}
        </div>
        <nav className="border-t border-white/10 lg:hidden">
          <div className="flex gap-1 overflow-x-auto px-3 py-1.5 [scrollbar-width:none]">
            {TELAS.map((t) => (
              <button
                key={t.id}
                onClick={() => ir(t.id)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${t.id === tela ? 'bg-dourado text-verde' : 'text-white/85 hover:bg-white/10'}`}
              >
                {t.curto}
              </button>
            ))}
          </div>
        </nav>
      </header>

      <div className="mx-auto flex max-w-[1500px] gap-6 px-4 py-4 lg:py-6">
        <aside className="hidden w-52 shrink-0 lg:block">
          <nav className="sticky top-20 flex flex-col gap-0.5">
            {TELAS.map((t, i) => (
              <button
                key={t.id}
                onClick={() => ir(t.id)}
                className={`rounded-lg px-3 py-2 text-left text-sm font-medium transition ${
                  t.id === tela ? 'bg-verde text-white shadow' : 'text-slate-600 hover:bg-white'
                }`}
              >
                <span className={`mr-2 text-xs ${t.id === tela ? 'text-dourado' : 'text-slate-400'}`}>{i + 1}</span>
                {t.rotulo}
              </button>
            ))}
            {!MODO_JALLES && (
              <p className="mt-4 px-3 text-[11px] leading-snug text-slate-500">
                Os dados ficam salvos neste navegador. Use ⋯ → Exportar para levar os cenários a outro aparelho.
              </p>
            )}
            <p className="mt-2 px-3 text-[11px] text-slate-400">Versão de {__VERSAO__}</p>
          </nav>
        </aside>
        <main className="min-w-0 flex-1 pb-16">
          <C ir={ir} />
          <p className="mt-8 text-center text-[11px] text-slate-400 lg:hidden">Versão de {__VERSAO__}</p>
        </main>
      </div>

      {texto && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={() => setTexto(null)}>
          <div className="w-full max-w-lg rounded-2xl bg-white p-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="mb-1 font-semibold text-verde">{texto.modo === 'copiar' ? 'Copiar cenários' : 'Colar cenários'}</h2>
            <p className="mb-2 text-xs text-slate-500">
              {texto.modo === 'copiar'
                ? 'Selecione todo o texto abaixo e copie. No outro aparelho, use ⋯ → Colar cenários.'
                : 'Cole aqui o texto copiado do outro aparelho. Os cenários deste aparelho serão substituídos.'}
            </p>
            <textarea
              aria-label="Cenários em texto (JSON)"
              className="campo campo-texto h-56 font-mono text-xs"
              readOnly={texto.modo === 'copiar'}
              value={texto.valor}
              onFocus={(e) => texto.modo === 'copiar' && e.currentTarget.select()}
              onChange={(e) => setTexto({ ...texto, valor: e.target.value })}
            />
            <div className="mt-3 flex justify-end gap-2">
              <button className="btn" onClick={() => setTexto(null)}>
                Fechar
              </button>
              {texto.modo === 'colar' && (
                <button
                  className="btn btn-primario"
                  onClick={() => {
                    try {
                      app.importarJson(texto.valor)
                      setTexto(null)
                      setAviso('Cenários importados.')
                    } catch (e) {
                      setAviso(`Texto inválido: ${(e as Error).message}`)
                    }
                  }}
                >
                  Importar
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setProdutos(true)}
        aria-label="Abrir faturamento dos produtos"
        className="fixed bottom-4 right-4 z-40 rounded-full bg-dourado px-4 py-2.5 text-sm font-bold text-verde shadow-lg hover:brightness-105 lg:bottom-auto lg:right-0 lg:top-1/2 lg:-translate-y-1/2 lg:rounded-l-xl lg:rounded-r-none lg:px-2 lg:py-4 lg:[writing-mode:vertical-rl]"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        Produtos · R$
      </button>
      <PainelProdutos aberto={produtos} fechar={fecharProdutos} />

      {aviso && (
        <div className="fixed inset-x-0 bottom-4 z-50 mx-auto w-fit max-w-[90vw] rounded-xl bg-verde px-4 py-2 text-sm text-white shadow-lg">
          {aviso}
        </div>
      )}
    </div>
  )
}
