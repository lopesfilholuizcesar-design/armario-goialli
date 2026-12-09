import { BotaoConfirmar, Card, Kpi, NumCampo, NumInput, Nota, Alternar, R, Rolavel, Segmentado, TituloTela } from '../components/ui'
import { brl, num, rotuloMes } from '../engine/formato'
import { resumoOrcamento } from '../engine/orcamento'
import type { Cotacao, ItemOrcamento } from '../engine/tipos'
import { exportarExcel } from '../lib/excel'
import { novoId, useApp } from '../state/store'
import { useResultado } from '../state/useResultado'
import { MesSelect } from './Premissas'

// colunas da tabela de itens em telas largas
const COLS = 'grid-cols-[minmax(11rem,1fr)_4rem_6rem_6rem_5.5rem_9.5rem_7.5rem_4.5rem_7.5rem_2.5rem]'
const COLS_XL = 'xl:grid-cols-[minmax(11rem,1fr)_4rem_6rem_6rem_5.5rem_9.5rem_7.5rem_4.5rem_7.5rem_2.5rem]'

export default function Orcamento() {
  const { ativo, atualizarAtivo, setPremissas } = useApp()
  const r = useResultado(ativo)
  const p = ativo.premissas
  const o = resumoOrcamento(ativo)
  const rot = (n: number) => rotuloMes(n, p.anoInicio)
  const H = p.mesesHorizonte
  const faixa = (f: { min: number; max: number }) => (Math.abs(f.max - f.min) < 0.005 ? brl(f.max) : `${brl(f.min)} a ${brl(f.max)}`)

  const setItem = (id: string, patch: Partial<ItemOrcamento>) =>
    atualizarAtivo((c) => ({ ...c, orcamento: c.orcamento.map((i) => (i.id === id ? { ...i, ...patch } : i)) }))
  const remover = (id: string) => atualizarAtivo((c) => ({ ...c, orcamento: c.orcamento.filter((i) => i.id !== id) }))
  const adicionar = () =>
    atualizarAtivo((c) => ({
      ...c,
      orcamento: [
        ...c.orcamento,
        { id: novoId('item'), nome: 'Novo item', qtd: 1, precoMin: 0, precoMax: 0, mes: 1, pagador: 'armario', forma: 'pix', parcelas: 1 },
      ],
    }))

  const operacionais = o.linhas.filter((l) => l.operacional)
  const mesesOp = [...new Set(operacionais.map((l) => l.mes))]

  return (
    <div className="space-y-4">
      <TituloTela titulo="Orçamento de instalação e dos 3 primeiros meses">
        Equipamentos editáveis e linhas de operação calculadas a partir das premissas. Totais na cotação mínima e máxima.
      </TituloTela>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi rotulo="Subtotal (Armário)" valor={brl(o.subtotal.max)} detalhe={`mín. ${brl(o.subtotal.min)}`} />
        <Kpi rotulo={`Reserva (${num(p.reservaOrcamentoPct)}%)`} valor={brl(o.reserva.max)} detalhe={`mín. ${brl(o.reserva.min)}`} />
        <Kpi rotulo="Total com reserva" valor={brl(o.total.max)} detalhe={`mín. ${brl(o.total.min)}`} tom="destaque" />
        <Kpi rotulo={`Total de ${rot(1)}`} valor={brl(o.primeiroMes.max)} detalhe={`mín. ${brl(o.primeiroMes.min)}`} />
        <Kpi rotulo={`Sai do caixa em ${rot(1)}`} valor={brl(o.saidaPrimeiroMes.max)} detalhe={`mín. ${brl(o.saidaPrimeiroMes.min)} · cartão parcelado`} />
        <Kpi
          rotulo="Sobra da 1ª parcela"
          valor={<R v={o.sobraPrimeiraParcela.max} />}
          detalhe={`liberação de ${brl(o.primeiraLiberacao)} · mín. ${brl(o.sobraPrimeiraParcela.min)}`}
          tom={o.sobraPrimeiraParcela.max < 0 ? 'alerta' : 'normal'}
        />
      </div>

      <Card
        titulo="Equipamentos e instalação"
        subtitulo={
          o.goialli.max > 0 || o.fabrica.max > 0
            ? [
                o.goialli.max > 0 && `Pagos pela Goialli: ${faixa(o.goialli)}.`,
                o.fabrica.max > 0 && `Feitos na fábrica da Goialli: ${faixa(o.fabrica)}.`,
                'Esses itens não saem do caixa do Armário.',
              ]
                .filter(Boolean)
                .join(' ')
            : 'Todos os itens pagos pelo Armário.'
        }
        acoes={
          <>
            <button className="btn" onClick={adicionar}>+ item</button>
            <button className="btn" onClick={() => exportarExcel(ativo, r)}>Exportar Excel</button>
          </>
        }
      >
        <div className="xl:overflow-x-auto">
        <div className="xl:min-w-[64rem]">
        <div className={`hidden ${COLS} gap-2 border-b border-slate-200 px-1 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500 xl:grid`}>
          <span>Item</span><span className="text-right">Qtd</span><span className="text-right">Preço mín.</span><span className="text-right">Preço máx.</span><span>Mês</span><span>Quem paga</span><span>Pagamento</span><span>Parcelas</span><span className="text-right">Total mín. / máx.</span><span></span>
        </div>
        <div className="space-y-2 xl:space-y-0">
          {ativo.orcamento.map((it) => {
            const apagar = (
              <BotaoConfirmar className="btn btn-perigo px-2" ariaLabel={`Remover ${it.nome}`} confirmar="Remover?" onConfirm={() => remover(it.id)}>✕</BotaoConfirmar>
            )
            return (
            <div
              key={it.id}
              className={`grid grid-cols-2 gap-2 rounded-xl border p-2 sm:grid-cols-4 ${COLS_XL} xl:items-center xl:rounded-none xl:border-0 xl:border-b xl:border-slate-100 xl:px-1 xl:py-1 ${
                it.pagador === 'goialli' ? 'border-s3/40 bg-s3/5' : it.pagador === 'fabrica' ? 'border-dourado/50 bg-dourado-claro/40' : 'border-slate-200'
              }`}
            >
              <div className="col-span-2 flex items-center gap-2 sm:col-span-4 xl:col-span-1">
                <div className="min-w-0 flex-1">
                  <input aria-label="Item" className="campo campo-texto font-medium" value={it.nome} onChange={(e) => setItem(it.id, { nome: e.target.value })} />
                </div>
                {it.aOrcar && <span className="shrink-0 rounded bg-amber-100 px-1.5 text-[11px] font-medium text-amber-800">a orçar</span>}
                {it.pagador === 'goialli' && <span className="shrink-0 rounded bg-s3/15 px-1.5 text-[11px] font-medium text-emerald-800">Goialli</span>}
                {it.pagador === 'fabrica' && <span className="shrink-0 rounded bg-amber-100 px-1.5 text-[11px] font-medium text-amber-800">Fábrica</span>}
                <div className="xl:hidden">{apagar}</div>
              </div>
              <Rot t="Qtd"><NumInput ariaLabel="Quantidade" value={it.qtd} onChange={(v) => setItem(it.id, { qtd: v })} /></Rot>
              <Rot t="Preço mín."><NumInput ariaLabel="Preço mínimo" value={it.precoMin} onChange={(v) => setItem(it.id, { precoMin: v })} /></Rot>
              <Rot t="Preço máx."><NumInput ariaLabel="Preço máximo" value={it.precoMax} onChange={(v) => setItem(it.id, { precoMax: v })} /></Rot>
              <Rot t="Mês"><MesSelect ariaLabel="Mês da compra" value={it.mes} onChange={(v) => setItem(it.id, { mes: v })} max={H} anoInicio={p.anoInicio} /></Rot>
              <Rot t="Quem paga">
                <select aria-label="Quem paga" className="campo campo-texto" value={it.pagador} onChange={(e) => setItem(it.id, { pagador: e.target.value as ItemOrcamento['pagador'] })}>
                  <option value="armario">Armário</option>
                  <option value="goialli">Goialli</option>
                  <option value="fabrica">Feito na fábrica</option>
                </select>
              </Rot>
              <Rot t="Pagamento">
                <select aria-label="Forma de pagamento" className="campo campo-texto" value={it.forma} onChange={(e) => setItem(it.id, { forma: e.target.value as ItemOrcamento['forma'] })}>
                  <option value="pix">Pix/dinheiro</option>
                  <option value="cartao">Cartão</option>
                </select>
              </Rot>
              <Rot t="Parcelas">
                {it.forma === 'cartao' ? (
                  <NumInput ariaLabel="Parcelas" casas={0} value={it.parcelas} min={1} max={24} onChange={(v) => setItem(it.id, { parcelas: Math.max(1, Math.round(v)) })} />
                ) : (
                  <div className="py-1.5 text-center text-sm text-slate-400">à vista</div>
                )}
              </Rot>
              <Rot t="Total mín. / máx.">
                <div className="text-right text-sm leading-tight">
                  <div className="text-xs text-slate-500">{brl(it.qtd * it.precoMin, 2)}</div>
                  <div className="font-semibold">{brl(it.qtd * it.precoMax, 2)}</div>
                </div>
              </Rot>
              <div className="hidden justify-end xl:flex">{apagar}</div>
            </div>
            )
          })}
        </div>
        </div>
        </div>
      </Card>

      <Card titulo="Operação dos primeiros meses (calculado)" subtitulo="Sacos e insumos entram um mês antes da colheita. No fluxo mensal, estas linhas já estão em “custo variável” e “equipe e outros”.">
        <Rolavel>
          <table className="tabela">
            <thead>
              <tr>
                <th>Mês</th>
                <th className="text-left!">Item</th>
                <th>Quantidade</th>
                <th>Preço</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {operacionais.map((l) => (
                <tr key={l.id}>
                  <td>{rot(l.mes)}</td>
                  <td className="text-left!">{l.nome}</td>
                  <td>
                    {num(l.qtd, l.unidade ? 1 : 0)} {l.unidade ?? ''}
                  </td>
                  <td>{brl(l.precoMin, l.precoMin < 10 ? 3 : 2)}</td>
                  <td>{brl(l.totalMin, 2)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              {mesesOp.map((m) => (
                <tr key={m}>
                  <td>{rot(m)}</td>
                  <td className="text-left!">Subtotal da operação</td>
                  <td></td>
                  <td></td>
                  <td>{brl(operacionais.filter((l) => l.mes === m).reduce((s, l) => s + l.totalMin, 0), 2)}</td>
                </tr>
              ))}
            </tfoot>
          </table>
        </Rolavel>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card titulo="Opções">
          <div className="space-y-3">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-600">Cotação usada no fluxo mensal</span>
              <Segmentado<Cotacao>
                opcoes={[
                  { valor: 'min', rotulo: 'Mínima' },
                  { valor: 'media', rotulo: 'Média' },
                  { valor: 'max', rotulo: 'Máxima' },
                ]}
                valor={p.cotacao}
                onChange={(v) => setPremissas({ cotacao: v })}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <NumCampo rotulo="Reserva para imprevistos" sufixo="%" value={p.reservaOrcamentoPct} onChange={(v) => setPremissas({ reservaOrcamentoPct: v })} />
              <NumCampo rotulo="Meses de operação no orçamento" value={p.mesesOperacaoOrcamento} casas={0} max={12} onChange={(v) => setPremissas({ mesesOperacaoOrcamento: Math.round(v) })} />
            </div>
            <Alternar rotulo="Incluir spawn nas linhas de operação" valor={p.incluirSpawnOrcamento} onChange={(v) => setPremissas({ incluirSpawnOrcamento: v })} ajuda="padrão: desligado (o spawn está no custo variável do fluxo)" />
          </div>
        </Card>
        <Card titulo="Saída de caixa por mês (orçamento)" subtitulo="Pix no mês da compra; cartão em parcelas a partir do mês da compra. Só o que o Armário paga.">
          <Rolavel>
            <table className="tabela">
              <thead>
                <tr>
                  <th>Mês</th>
                  <th>Cotação mín.</th>
                  <th>Cotação máx.</th>
                </tr>
              </thead>
              <tbody>
                {o.saidaPorMes.max.map((v, i) =>
                  v > 0 || o.saidaPorMes.min[i] > 0 ? (
                    <tr key={i}>
                      <td>{rot(i + 1)}</td>
                      <td>{brl(o.saidaPorMes.min[i], 2)}</td>
                      <td>{brl(v, 2)}</td>
                    </tr>
                  ) : null,
                )}
              </tbody>
            </table>
          </Rolavel>
          <div className="mt-2">
            <Nota>O cartão é do próprio Armário: as parcelas saem do caixa do Armário a partir do mês da compra.</Nota>
          </div>
        </Card>
      </div>
    </div>
  )
}

function Rot({ t, children }: { t: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="mb-0.5 text-[11px] font-medium text-slate-500 xl:hidden">{t}</div>
      {children}
    </div>
  )
}
