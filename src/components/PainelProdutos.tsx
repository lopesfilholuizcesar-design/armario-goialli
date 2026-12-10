import { useEffect, useState } from 'react'
import { brl, num } from '../engine/formato'
import { faturamentoProdutos } from '../engine/produtos'
import type { Mix } from '../engine/tipos'
import { useApp } from '../state/store'
import { NumInput } from './ui'

const FAIXA_PRECO: Record<'pouch' | 'lata' | 'balde', number> = { pouch: 20, lata: 40, balde: 120 }
const CHAVE_PRECO = { pouch: 'pouchPreco', lata: 'lataPreco', balde: 'baldePreco' } as const
const CHAVE_PCT = { pouch: 'pouchPct', lata: 'lataPct', balde: 'baldePct' } as const

/** Painel que desliza da direita: preços de pouch, lata e balde, toneladas por mês e faturamento dos produtos. */
export function PainelProdutos({ aberto, fechar }: { aberto: boolean; fechar: () => void }) {
  const { ativo, setPremissas } = useApp()
  const p = ativo.premissas
  const [t, setT] = useState(p.producaoRegime)

  // volta às toneladas do cenário quando troca de cenário
  useEffect(() => setT(ativo.premissas.producaoRegime), [ativo.id, ativo.premissas.producaoRegime])

  useEffect(() => {
    if (!aberto) return
    const f = (e: KeyboardEvent) => e.key === 'Escape' && fechar()
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [aberto, fechar])

  const f = faturamentoProdutos(p.mix, t)
  const setMix = (patch: Partial<Mix>) => setPremissas({ mix: { ...p.mix, ...patch } })
  const pagoCogumelo = f.kg * p.preco
  const pctCogumelo = f.total > 0 ? (pagoCogumelo / f.total) * 100 : 0
  const diferenteDoCenario = Math.abs(f.porKg - p.receitaGoialliPorKg) >= 0.005

  return (
    <>
      <div
        className={`fixed inset-0 z-50 bg-black/25 transition-opacity ${aberto ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        onClick={fechar}
        aria-hidden
      />
      <aside
        role="dialog"
        aria-label="Faturamento dos produtos"
        aria-hidden={!aberto}
        inert={!aberto}
        className={`fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-fundo shadow-2xl transition-transform duration-300 sm:w-[28rem] ${
          aberto ? 'translate-x-0' : 'translate-x-full'
        }`}
        style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="flex items-start gap-3 bg-verde px-4 py-3 text-white">
          <div className="min-w-0 flex-1">
            <h2 className="font-bold leading-tight">Faturamento dos produtos</h2>
            <p className="truncate text-xs text-dourado">{ativo.nome}</p>
          </div>
          <button type="button" onClick={fechar} aria-label="Fechar" className="rounded-lg border border-white/20 px-2.5 py-1 text-sm hover:bg-white/10">
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          <section className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="prod-t" className="text-sm font-semibold text-verde">
                Cogumelo por mês
              </label>
              <div className="flex items-center gap-1.5">
                <div className="w-20"><NumInput id="prod-t" value={t} min={0} max={50} casas={1} onChange={setT} /></div>
                <span className="text-sm text-slate-500">t</span>
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={10}
              step={0.1}
              value={Math.min(t, 10)}
              onChange={(e) => setT(Number(e.target.value))}
              className="mt-2 w-full accent-verde"
              aria-label="Toneladas por mês"
            />
            <div className="mt-1 flex flex-wrap gap-1.5">
              {[2, 4, p.producaoRegime, 8].map((x, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setT(x)}
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${Math.abs(t - x) < 0.05 ? 'border-verde bg-verde text-white' : 'border-slate-300 bg-white text-slate-600 hover:border-verde'}`}
                >
                  {num(x, 1)} t{x === p.producaoRegime ? ' (cenário)' : ''}
                </button>
              ))}
            </div>
          </section>

          {f.itens.map((it) => (
            <section key={it.id} className="rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-verde">{it.nome}</h3>
                <span className="text-xs text-slate-500">{num(it.kgUnidade * 1000)} g de cogumelo por unidade</span>
              </div>
              <div className="mt-2 grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1">
                <input
                  type="range"
                  min={0}
                  max={FAIXA_PRECO[it.id]}
                  step={0.1}
                  value={Math.min(it.preco, FAIXA_PRECO[it.id])}
                  onChange={(e) => setMix({ [CHAVE_PRECO[it.id]]: Number(e.target.value) })}
                  className="w-full accent-dourado"
                  aria-label={`Preço ${it.nome}`}
                />
                <div className="flex items-center gap-1">
                  <span className="text-xs text-slate-500">R$</span>
                  <div className="w-20"><NumInput ariaLabel={`Preço por unidade ${it.nome}`} value={it.preco} min={0} onChange={(v) => setMix({ [CHAVE_PRECO[it.id]]: v })} /></div>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-sm">
                <div className="flex items-center gap-1">
                  <div className="w-16"><NumInput ariaLabel={`Mix ${it.nome}`} casas={1} value={it.pct} min={0} max={100} onChange={(v) => setMix({ [CHAVE_PCT[it.id]]: v })} /></div>
                  <span className="whitespace-nowrap text-xs text-slate-500">% do cogumelo</span>
                </div>
                <div className="text-right leading-tight">
                  <div className="whitespace-nowrap text-xs text-slate-500">{num(it.unidades)} un./mês</div>
                  <div className="whitespace-nowrap font-semibold">{brl(it.faturamento)}</div>
                </div>
              </div>
            </section>
          ))}

          {Math.abs(f.somaPct - 100) > 0.01 && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
              O mix soma {num(f.somaPct, 1)}%, não 100%.
            </p>
          )}

          <section className="rounded-2xl border border-slate-200/80 bg-white p-3 text-sm shadow-sm">
            <div className="flex justify-between gap-2">
              <span className="text-slate-600">Cogumelo pago ao Armário (R$ {num(p.preco, 2)}/kg)</span>
              <b>{brl(pagoCogumelo)}</b>
            </div>
            <div className="mt-1 flex justify-between gap-2">
              <span className="text-slate-600">Faturamento menos o cogumelo</span>
              <b>{brl(f.total - pagoCogumelo)}</b>
            </div>
            <div className="mt-1 flex justify-between gap-2">
              <span className="text-slate-600">Peso do cogumelo no faturamento</span>
              <b>{num(pctCogumelo, 1)}%</b>
            </div>
            <p className="mt-2 text-xs text-slate-500">Não desconta os custos da Goialli (envase, embalagem, mão de obra, frete e venda).</p>
          </section>

          {diferenteDoCenario && (
            <button type="button" className="btn btn-dourado w-full" onClick={() => setPremissas({ receitaGoialliPorKg: Math.round(f.porKg * 100) / 100 })}>
              Usar {brl(f.porKg, 2)}/kg como receita da Goialli no cenário
            </button>
          )}
          <p className="text-xs leading-snug text-slate-500">
            Preços e mix ficam salvos no cenário. As toneladas daqui servem só para simular: o fluxo continua com a rampa das Premissas.
            {diferenteDoCenario && ` Hoje o cenário usa ${brl(p.receitaGoialliPorKg, 2)}/kg (tela Potencial e royalties).`}
          </p>
        </div>
        <div className="border-t border-white/10 bg-verde px-4 py-3 text-white">
          <div className="text-xs font-medium text-dourado">Faturamento por mês com {num(t, 1)} t</div>
          <div className="text-2xl font-bold">{brl(f.total)}</div>
          <div className="mt-0.5 text-xs text-white/80">
            ≈ {brl(f.total * 12)} por ano · {brl(f.porKg, 2)} por kg de cogumelo
          </div>
        </div>
      </aside>
    </>
  )
}
