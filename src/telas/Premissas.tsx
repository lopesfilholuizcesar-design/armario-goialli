import type { ReactNode } from 'react'
import { Alternar, Card, Grade, NumCampo, NumInput, Nota, Segmentado, TituloTela } from '../components/ui'
import {
  aluguelMensal,
  custoEquipe,
  custoLoteReceita,
  custoPorSaco,
  custoSubstratoKg,
  custoVariavelPorKg,
  kgVendavelPorSaco,
  massaSecaReceita,
  sociosEfetivos,
} from '../engine/derivados'
import { brl, num, rotuloMes } from '../engine/formato'
import type { Membro, Premissas as P } from '../engine/tipos'
import { novoId, useApp } from '../state/store'
import { MODO_JALLES } from '../lib/modo'

export function MesSelect({
  value,
  onChange,
  max,
  anoInicio,
  ariaLabel,
}: {
  value: number
  onChange: (n: number) => void
  max: number
  anoInicio: number
  ariaLabel?: string
}) {
  return (
    <select aria-label={ariaLabel} className="campo campo-texto" value={value} onChange={(e) => onChange(Number(e.target.value))}>
      {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
        <option key={n} value={n}>
          {rotuloMes(n, anoInicio)}
        </option>
      ))}
    </select>
  )
}

function Grupo({ titulo, subtitulo, children, id }: { titulo: string; subtitulo?: ReactNode; children: ReactNode; id: string }) {
  return (
    <Card titulo={titulo} subtitulo={subtitulo} className="scroll-mt-28">
      <div id={id}>{children}</div>
    </Card>
  )
}

function Derivado({ rotulo, valor }: { rotulo: string; valor: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2 rounded-lg bg-verde-claro/60 px-3 py-1.5 text-sm">
      <span className="text-slate-600">{rotulo}</span>
      <span className="font-semibold text-verde">{valor}</span>
    </div>
  )
}

function ListaEquipe({ titulo, lista, onChange }: { titulo: string; lista: Membro[]; onChange: (l: Membro[]) => void }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">{titulo}</h3>
        <span className="text-sm font-semibold text-verde">{brl(lista.reduce((s, m) => s + m.salario, 0))}/mês</span>
      </div>
      {lista.map((m, i) => (
        <div key={m.id} className="flex items-center gap-2">
          <input
            aria-label="Nome"
            className="campo campo-texto flex-1"
            value={m.nome}
            onChange={(e) => onChange(lista.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)))}
          />
          <NumInput
            ariaLabel={`Salário de ${m.nome}`}
            className="w-28"
            value={m.salario}
            onChange={(v) => onChange(lista.map((x, j) => (j === i ? { ...x, salario: v } : x)))}
          />
          <button className="btn btn-perigo px-2" aria-label="Remover" onClick={() => onChange(lista.filter((_, j) => j !== i))}>
            ✕
          </button>
        </div>
      ))}
      <button className="btn" onClick={() => onChange([...lista, { id: novoId('m'), nome: 'Funcionário', salario: 2000 }])}>
        + pessoa
      </button>
    </div>
  )
}

export default function Premissas() {
  const { ativo, setPremissas, atualizarAtivo } = useApp()
  const p = ativo.premissas
  const set = <K extends keyof P>(k: K) => (v: P[K]) => setPremissas({ [k]: v } as Partial<P>)
  const H = p.mesesHorizonte
  const rot = (n: number) => rotuloMes(n, p.anoInicio)
  const somaSocios = p.socios.reduce((s, x) => s + x.pct, 0)
  const somaMix = p.mix.pouchPct + p.mix.lataPct + p.mix.baldePct
  const pagadorDe = (chave: string) => ativo.orcamento.find((i) => i.chave === chave)?.pagador
  const setPagador = (chave: string, goialli: boolean) =>
    atualizarAtivo((c) => ({
      ...c,
      orcamento: c.orcamento.map((i) => (i.chave === chave ? { ...i, pagador: goialli ? 'goialli' : 'armario' } : i)),
    }))

  const grupos = [
    ['producao', 'Produção'],
    ['venda', 'Venda'],
    ['custos', 'Custos'],
    ['equipe', 'Equipe'],
    ['adiantamento', 'Adiantamento'],
    ['socios', 'Sócios'],
    ['contrapartidas', 'Contrapartidas'],
  ].filter(([id]) => !(MODO_JALLES && id === 'socios'))

  return (
    <div className="space-y-4">
      <TituloTela titulo="Premissas">
        Todos os números do cenário <b>{ativo.nome}</b>. As mudanças valem na hora e ficam salvas neste aparelho.
      </TituloTela>

      <div className="flex flex-wrap gap-1.5">
        {grupos.map(([id, r]) => (
          <button type="button" key={id} onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })} className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:border-verde">
            {r}
          </button>
        ))}
      </div>

      <Card titulo="Cenário">
        <Grade cols="sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1 sm:col-span-2">
            <label className="text-xs font-medium text-slate-600" htmlFor="desc">Descrição</label>
            <textarea id="desc" rows={2} className="campo campo-texto" value={ativo.descricao} onChange={(e) => atualizarAtivo((c) => ({ ...c, descricao: e.target.value }))} />
          </div>
          <NumCampo rotulo="Caixa inicial da empresa" prefixo="R$" value={p.caixaInicial} onChange={set('caixaInicial')} min={-1e9} />
          <NumCampo rotulo="Ano do primeiro mês (janeiro)" value={p.anoInicio} casas={0} milhar={false} onChange={(v) => set('anoInicio')(Math.round(v))} min={2000} max={2100} />
        </Grade>
      </Card>

      <Grupo id="producao" titulo="Produção" subtitulo="Rampa de venda, saco e rendimento. Capacidade detalhada na tela Produção.">
        <div className="space-y-4">
          <div>
            <h3 className="mb-2 text-sm font-semibold text-slate-700">Rampa de venda (t/mês)</h3>
            <div className="flex flex-wrap items-end gap-2">
              {p.rampa.map((t, i) => (
                <div key={i} className="w-20">
                  <label className="text-xs text-slate-500">{rot(i + 1)}</label>
                  <NumInput ariaLabel={`Toneladas em ${rot(i + 1)}`} value={t} casas={2} onChange={(v) => set('rampa')(p.rampa.map((x, j) => (j === i ? v : x)))} />
                </div>
              ))}
              <div className="w-28">
                <label className="text-xs font-semibold text-verde">depois (regime)</label>
                <NumInput ariaLabel="Toneladas em regime" value={p.producaoRegime} onChange={set('producaoRegime')} />
              </div>
              <button className="btn" onClick={() => set('rampa')([...p.rampa, p.producaoRegime])}>+ mês</button>
              {p.rampa.length > 0 && <button className="btn" onClick={() => set('rampa')(p.rampa.slice(0, -1))}>− mês</button>}
            </div>
          </div>
          <Grade cols="sm:grid-cols-2 lg:grid-cols-4">
            <NumCampo rotulo="Substrato por saco" sufixo="kg" value={p.kgSubstratoPorSaco} onChange={set('kgSubstratoPorSaco')} casas={3} />
            <NumCampo rotulo="Rendimento biológico" sufixo="%" value={p.rendimentoBiologicoPct} onChange={set('rendimentoBiologicoPct')} />
            <NumCampo rotulo="Perda por contaminação" sufixo="%" value={p.perdaContaminacaoPct} onChange={set('perdaContaminacaoPct')} max={100} />
            <Derivado rotulo="Cogumelo vendável por saco" valor={`${num(kgVendavelPorSaco(p), 3)} kg`} />
            <NumCampo rotulo="Containers de 40 pés" value={p.containers} casas={0} onChange={set('containers')} />
            <NumCampo rotulo="Sacos por container" value={p.sacosPorContainer} casas={0} onChange={set('sacosPorContainer')} />
            <NumCampo rotulo="Dias de incubação" value={p.diasIncubacao} casas={0} onChange={set('diasIncubacao')} ajuda="15 a 20 dias" />
            <NumCampo rotulo="Dias de frutificação" value={p.diasFrutificacao} casas={0} onChange={set('diasFrutificacao')} ajuda={`ciclo total: ${p.diasIncubacao + p.diasFrutificacao} dias (30 a 40)`} />
            <NumCampo rotulo="Sacos por massada (autoclave)" value={p.sacosPorMassada} casas={0} onChange={set('sacosPorMassada')} />
            <NumCampo rotulo="Massadas por dia" value={p.massadasPorDia} casas={1} onChange={set('massadasPorDia')} />
            <NumCampo rotulo="Dias úteis da autoclave/mês" value={p.diasUteisMes} casas={0} onChange={set('diasUteisMes')} />
            <NumCampo rotulo="Containers de incubação (fase 1)" value={p.containersIncubacaoFase1} casas={0} onChange={set('containersIncubacaoFase1')} />
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-600">Galpão de incubação opera a partir de</span>
              <MesSelect ariaLabel="Mês do galpão" value={p.mesGalpao} onChange={set('mesGalpao')} max={H} anoInicio={p.anoInicio} />
            </div>
            <NumCampo rotulo="Capacidade do galpão" sufixo="sacos" value={p.capacidadeGalpaoSacos} casas={0} onChange={set('capacidadeGalpaoSacos')} ajuda="sacos incubando ao mesmo tempo (estimativa)" />
          </Grade>
        </div>
      </Grupo>

      <Grupo id="venda" titulo="Venda">
        <Grade cols="sm:grid-cols-2 lg:grid-cols-4">
          <NumCampo rotulo="Preço do cogumelo" prefixo="R$" sufixo="/kg" value={p.preco} onChange={set('preco')} />
          <NumCampo rotulo="Imposto (Simples) sobre a nota" sufixo="%" value={p.impostoPct} onChange={set('impostoPct')} />
          <NumCampo rotulo="Abatimento de cada nota" sufixo="%" value={p.abatimentoPct} onChange={set('abatimentoPct')} max={100} />
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-600">Abatimento a partir de</span>
            <MesSelect ariaLabel="Início do abatimento" value={p.mesInicioAbatimento} onChange={set('mesInicioAbatimento')} max={H} anoInicio={p.anoInicio} />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-600">Prazo de pagamento das notas</span>
            <div className="flex items-center gap-2">
              <Segmentado opcoes={[{ valor: 0, rotulo: '0 dias' }, { valor: 30, rotulo: '30 dias' }, { valor: 60, rotulo: '60 dias' }]} valor={p.prazoPagamentoDias} onChange={set('prazoPagamentoDias')} />
            </div>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <Alternar rotulo="Royalties ligados" valor={p.royaltiesAtivo} onChange={set('royaltiesAtivo')} ajuda="percentual sobre a receita da Goialli com o cogumelo" />
            <Grade cols="sm:grid-cols-2">
              <NumCampo rotulo="Royalties" sufixo="%" value={p.royaltiesPct} onChange={set('royaltiesPct')} />
              <NumCampo rotulo="Receita da Goialli por kg de cogumelo" prefixo="R$" value={p.receitaGoialliPorKg} onChange={set('receitaGoialliPorKg')} />
            </Grade>
          </div>
        </Grade>
        <h3 className="mb-2 mt-4 text-sm font-semibold text-slate-700">Mix de produtos (por peso de cogumelo fresco)</h3>
        <Grade cols="grid-cols-2 lg:grid-cols-6">
          <NumCampo rotulo="Pouch 80 g drenados" sufixo="%" value={p.mix.pouchPct} onChange={(v) => set('mix')({ ...p.mix, pouchPct: v })} />
          <NumCampo rotulo="kg de cogumelo por pouch" value={p.mix.pouchKg} casas={3} onChange={(v) => set('mix')({ ...p.mix, pouchKg: v })} />
          <NumCampo rotulo="Lata ~180 g escorridos" sufixo="%" value={p.mix.lataPct} onChange={(v) => set('mix')({ ...p.mix, lataPct: v })} />
          <NumCampo rotulo="kg por lata" value={p.mix.lataKg} casas={3} onChange={(v) => set('mix')({ ...p.mix, lataKg: v })} />
          <NumCampo rotulo="Balde food service 1 kg" sufixo="%" value={p.mix.baldePct} onChange={(v) => set('mix')({ ...p.mix, baldePct: v })} />
          <NumCampo rotulo="kg por balde" value={p.mix.baldeKg} casas={3} onChange={(v) => set('mix')({ ...p.mix, baldeKg: v })} />
        </Grade>
        {Math.abs(somaMix - 100) > 0.01 && <p className="mt-2 text-xs text-red-700">O mix soma {num(somaMix, 1)}%.</p>}
      </Grupo>

      <Grupo id="custos" titulo="Custos" subtitulo="Custo variável por saco e receita do substrato (calculada em tempo real).">
        <Grade cols="sm:grid-cols-2 lg:grid-cols-4">
          <NumCampo rotulo="Saco de cultivo" prefixo="R$" value={p.custoSaco} onChange={set('custoSaco')} casas={3} />
          <NumCampo rotulo="Spawn por saco" prefixo="R$" value={p.custoSpawn} onChange={set('custoSpawn')} casas={3} />
          <Derivado rotulo="Custo por saco" valor={brl(custoPorSaco(p), 4)} />
          <Derivado rotulo="Custo variável por kg" valor={brl(custoVariavelPorKg(p), 4)} />
        </Grade>

        <h3 className="mb-2 mt-4 text-sm font-semibold text-slate-700">Receita do substrato (lote de referência)</h3>
        <div className="overflow-x-auto">
          <table className="tabela">
            <thead>
              <tr>
                <th>Ingrediente</th>
                <th>Quantidade (kg)</th>
                <th>Preço (R$/kg)</th>
                <th>Custo</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {p.receita.map((ing, i) => (
                <tr key={ing.id}>
                  <td>
                    <input aria-label="Ingrediente" className="campo campo-texto min-w-36" value={ing.nome} onChange={(e) => set('receita')(p.receita.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)))} />
                  </td>
                  <td>
                    <NumInput ariaLabel={`kg de ${ing.nome}`} className="w-28" value={ing.kg} onChange={(v) => set('receita')(p.receita.map((x, j) => (j === i ? { ...x, kg: v } : x)))} />
                  </td>
                  <td>
                    <NumInput ariaLabel={`preço de ${ing.nome}`} className="w-24" value={ing.preco} onChange={(v) => set('receita')(p.receita.map((x, j) => (j === i ? { ...x, preco: v } : x)))} />
                  </td>
                  <td>{brl(ing.kg * ing.preco, 2)}</td>
                  <td>
                    <button className="btn btn-perigo px-2" aria-label="Remover" onClick={() => set('receita')(p.receita.filter((_, j) => j !== i))}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Matéria seca</td>
                <td>{num(massaSecaReceita(p), 2)} kg</td>
                <td></td>
                <td>{brl(custoLoteReceita(p), 2)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
        <div className="mt-2 flex flex-wrap items-end gap-3">
          <button className="btn" onClick={() => set('receita')([...p.receita, { id: novoId('ing'), nome: 'Ingrediente', kg: 0, preco: 0 }])}>+ ingrediente</button>
          <div className="w-44">
            <NumCampo rotulo="Massa total do lote (com água)" sufixo="kg" value={p.massaLoteReceita} onChange={set('massaLoteReceita')} />
          </div>
          <div className="min-w-64 flex-1">
            <Derivado rotulo="Substrato (R$/kg, arredondado a 0,001)" valor={`R$ ${num(custoSubstratoKg(p), 3, 3)}`} />
          </div>
        </div>

        <h3 className="mb-2 mt-4 text-sm font-semibold text-slate-700">Custos fixos</h3>
        <Grade cols="sm:grid-cols-2 lg:grid-cols-4">
          <NumCampo rotulo="Betoneiras alugadas" value={p.betoneirasQtd} casas={0} onChange={set('betoneirasQtd')} />
          <NumCampo rotulo="Aluguel por betoneira" prefixo="R$" value={p.betoneiraAluguel} onChange={set('betoneiraAluguel')} />
          <Derivado rotulo="Aluguel por mês" valor={brl(aluguelMensal(p))} />
        </Grade>
        <h3 className="mb-2 mt-4 text-sm font-semibold text-slate-700">{MODO_JALLES ? 'Parcelas do investimento inicial' : 'Pagamento ao Winston pelo investimento inicial'}</h3>
        <Grade cols="sm:grid-cols-3">
          <NumCampo rotulo="Valor da parcela" prefixo="R$" value={p.winstonValor} onChange={set('winstonValor')} />
          <NumCampo rotulo="Número de parcelas" value={p.winstonParcelas} casas={0} onChange={set('winstonParcelas')} ajuda={p.winstonParcelas > 0 ? `${rot(p.winstonMesInicio)} a ${rot(p.winstonMesInicio + p.winstonParcelas - 1)} · não sai do adiantamento` : undefined} />
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-600">Primeira parcela</span>
            <MesSelect ariaLabel="Primeira parcela do investimento inicial" value={p.winstonMesInicio} onChange={set('winstonMesInicio')} max={H} anoInicio={p.anoInicio} />
          </div>
        </Grade>
      </Grupo>

      <Grupo id="equipe" titulo="Equipe" subtitulo="Salários mensais. A lista usada depende da contrapartida &quot;Goialli fornece os funcionários&quot;.">
        <div className="grid gap-6 md:grid-cols-2">
          <div className={p.goialliForneceFuncionarios ? 'opacity-60' : ''}>
            <ListaEquipe titulo="Equipe original (Armário contrata)" lista={p.equipeOriginal} onChange={set('equipeOriginal')} />
          </div>
          <div className={p.goialliForneceFuncionarios ? '' : 'opacity-60'}>
            <ListaEquipe titulo="Equipe com funcionários da Goialli" lista={p.equipeGoialli} onChange={set('equipeGoialli')} />
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <NumCampo rotulo="Encargos sobre salários" sufixo="%" value={p.encargosPct} onChange={set('encargosPct')} ajuda="padrão: sem encargos" />
          <Derivado rotulo="Equipe em uso" valor={`${brl(custoEquipe(p))}/mês`} />
        </div>
      </Grupo>

      <Grupo id="adiantamento" titulo={p.investidorAtivo ? 'Capital do investidor (liberações)' : 'Adiantamento da Goialli'} subtitulo="Cada liberação depende de um marco.">
        <div className="space-y-2">
          {p.liberacoes.map((l, i) => (
            <div key={l.id} className="grid grid-cols-[6rem_8rem_1fr_auto] items-center gap-2 max-sm:grid-cols-[5.5rem_1fr_auto]">
              <MesSelect ariaLabel="Mês" value={l.mes} onChange={(v) => set('liberacoes')(p.liberacoes.map((x, j) => (j === i ? { ...x, mes: v } : x)))} max={H} anoInicio={p.anoInicio} />
              <NumInput ariaLabel="Valor" value={l.valor} onChange={(v) => set('liberacoes')(p.liberacoes.map((x, j) => (j === i ? { ...x, valor: v } : x)))} />
              <input aria-label="Marco" className="campo campo-texto max-sm:col-span-2 max-sm:row-start-2" value={l.marco} onChange={(e) => set('liberacoes')(p.liberacoes.map((x, j) => (j === i ? { ...x, marco: e.target.value } : x)))} />
              <button className="btn btn-perigo px-2" aria-label="Remover" onClick={() => set('liberacoes')(p.liberacoes.filter((_, j) => j !== i))}>✕</button>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-3">
            <button className="btn" onClick={() => set('liberacoes')([...p.liberacoes, { id: novoId('lib'), mes: Math.min(H, (p.liberacoes.at(-1)?.mes ?? 0) + 1), valor: 0, marco: '' }])}>+ liberação</button>
            <span className="text-sm">Total: <b className="text-verde">{brl(p.liberacoes.reduce((s, l) => s + l.valor, 0))}</b></span>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <NumCampo rotulo="Reserva (só com pedido justificado)" prefixo="R$" value={p.reservaValor} onChange={set('reservaValor')} />
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-600">Mês da reserva, se usada</span>
            <MesSelect ariaLabel="Mês da reserva" value={p.reservaMes} onChange={set('reservaMes')} max={H} anoInicio={p.anoInicio} />
          </div>
          <Alternar rotulo="Incluir a reserva no fluxo" valor={p.reservaNoFluxo} onChange={set('reservaNoFluxo')} ajuda="padrão: fora do fluxo" />
        </div>
        <div className="mt-4 rounded-xl border border-dourado/50 bg-dourado-claro/50 p-3">
          <Alternar
            rotulo={<>Dinheiro entra como <b>capital de sócio</b> (sem abatimento)</>}
            valor={p.investidorAtivo}
            onChange={set('investidorAtivo')}
            ajuda="cenário com o Jalles sócio"
          />
          <div className="mt-2 grid gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600" htmlFor="inv-nome">Nome do investidor</label>
              <input id="inv-nome" className="campo campo-texto" value={p.investidorNome} onChange={(e) => set('investidorNome')(e.target.value)} />
            </div>
            <NumCampo rotulo="Participação do investidor" sufixo="%" value={p.investidorPct} onChange={set('investidorPct')} max={100} />
          </div>
        </div>
      </Grupo>

      {!MODO_JALLES && (
      <Grupo id="socios" titulo="Sócios" subtitulo="Da sobra do mês, uma parte é dividida e o resto fica no caixa. A divisão nunca deixa o caixa negativo.">
        <div className="space-y-2">
          {p.socios.map((s, i) => (
            <div key={s.id} className="flex items-center gap-2">
              <input aria-label="Nome do sócio" className="campo campo-texto flex-1" value={s.nome} onChange={(e) => set('socios')(p.socios.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)))} />
              <NumInput ariaLabel={`% de ${s.nome}`} className="w-24" value={s.pct} onChange={(v) => set('socios')(p.socios.map((x, j) => (j === i ? { ...x, pct: v } : x)))} />
              <span className="w-4 text-xs text-slate-500">%</span>
              <button className="btn btn-perigo px-2" aria-label="Remover" disabled={p.socios.length <= 1} onClick={() => set('socios')(p.socios.filter((_, j) => j !== i))}>✕</button>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-3">
            <button className="btn" onClick={() => set('socios')([...p.socios, { id: novoId('soc'), nome: 'Sócio', pct: 0 }])}>+ sócio</button>
            <span className={`text-sm ${Math.abs(somaSocios - 100) > 0.01 ? 'font-semibold text-red-700' : 'text-slate-600'}`}>Soma: {num(somaSocios, 2)}%</span>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <NumCampo rotulo="Parte da sobra dividida entre os sócios" sufixo="%" value={p.pctDividido} onChange={set('pctDividido')} max={100} ajuda={`${num(100 - p.pctDividido)}% fica no caixa`} />
        </div>
        {p.investidorAtivo && (
          <Nota>
            Com {p.investidorNome} sócio ({num(p.investidorPct)}%), a divisão fica:{' '}
            {sociosEfetivos(p).map((s) => `${s.nome} ${num(s.pct, 1)}%`).join(' · ')}.
          </Nota>
        )}
      </Grupo>
      )}

      <Grupo id="contrapartidas" titulo="Contrapartidas da Goialli" subtitulo="O que a Goialli assume em troca de um preço menor.">
        <div className="grid gap-x-6 sm:grid-cols-2">
          <Alternar rotulo="Goialli fornece os funcionários" valor={p.goialliForneceFuncionarios} onChange={set('goialliForneceFuncionarios')} ajuda={`equipe: ${brl(p.equipeGoialli.reduce((s, m) => s + m.salario, 0))} em vez de ${brl(p.equipeOriginal.reduce((s, m) => s + m.salario, 0))}`} />
          <Alternar rotulo="Goialli paga a energia" valor={p.goialliPagaEnergia} onChange={set('goialliPagaEnergia')} ajuda="se desligado, a energia mensal entra em “equipe e outros”" />
          <Alternar
            rotulo="Goialli paga os demais equipamentos"
            valor={ativo.orcamento.filter((i) => !i.chave && i.pagador !== 'fabrica').length > 0 && ativo.orcamento.filter((i) => !i.chave && i.pagador !== 'fabrica').every((i) => i.pagador === 'goialli')}
            onChange={(v) =>
              atualizarAtivo((c) => ({
                ...c,
                orcamento: c.orcamento.map((i) => (i.chave || i.pagador === 'fabrica' ? i : { ...i, pagador: v ? 'goialli' : 'armario' })),
              }))
            }
            ajuda="ar-condicionado, umidificadores, BOD, prateleiras, flow hoods, mesa, balanças e caixas"
          />
          {[
            ['transporte', 'Goialli paga o transporte dos containers'],
            ['energia', 'Goialli paga a instalação de energia'],
            ['camara', 'Goialli paga a câmara fria'],
            ['galpao', 'Goialli paga o galpão de incubação'],
          ].map(([chave, rotulo]) =>
            pagadorDe(chave) ? (
              <Alternar key={chave} rotulo={rotulo} valor={pagadorDe(chave) === 'goialli'} onChange={(v) => setPagador(chave, v)} ajuda="item do orçamento" />
            ) : null,
          )}
        </div>
        {!p.goialliPagaEnergia && (
          <div className="mt-2 w-60">
            <NumCampo rotulo="Energia por mês (Armário)" prefixo="R$" value={p.energiaMensal} onChange={set('energiaMensal')} />
          </div>
        )}
        <p className="mt-2 text-xs text-slate-500">A autoclave da Goialli ({num(p.sacosPorMassada)} sacos por massada) é usada pelo Armário.</p>
      </Grupo>
    </div>
  )
}
