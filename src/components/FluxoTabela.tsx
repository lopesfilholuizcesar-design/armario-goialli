import { brl, num } from '../engine/formato'
import type { LinhaFluxo, ResultadoFluxo } from '../engine/tipos'
import { MODO_JALLES, NOME_WINSTON } from '../lib/modo'

export interface ColunaFluxo {
  chave: string
  rotulo: string
  valor: (l: LinhaFluxo) => number
  /** soma no rodapé (false = mostra o último valor, para saldos) */
  soma?: boolean
  casas?: number
  t?: boolean
  destaque?: boolean
}

export function colunasFluxo(r: ResultadoFluxo, investidor = false): ColunaFluxo[] {
  const cols: ColunaFluxo[] = [
    { chave: 'toneladas', rotulo: 'Produção (t)', valor: (l) => l.toneladas, soma: true, t: true },
    { chave: 'nota', rotulo: 'Nota', valor: (l) => l.nota, soma: true },
    { chave: 'recebido', rotulo: 'Recebido', valor: (l) => l.recebido, soma: true },
    { chave: 'abatimento', rotulo: 'Abatimento', valor: (l) => l.abatimento, soma: true },
    { chave: 'royalties', rotulo: 'Royalties', valor: (l) => l.royalties, soma: true },
    { chave: 'imposto', rotulo: 'Imposto', valor: (l) => l.imposto, soma: true },
    { chave: 'custoVariavel', rotulo: 'Custo variável', valor: (l) => l.custoVariavel, soma: true },
    { chave: 'equipeOutros', rotulo: 'Equipe e outros', valor: (l) => l.equipeOutros, soma: true },
    { chave: 'winston', rotulo: NOME_WINSTON, valor: (l) => l.winston, soma: true },
    { chave: 'sobra', rotulo: 'Sobra do mês', valor: (l) => l.sobra, soma: true, destaque: true },
    { chave: 'liberacao', rotulo: investidor ? 'Capital' : 'Liberação', valor: (l) => l.liberacao, soma: true },
    { chave: 'equipamentos', rotulo: 'Equipamentos', valor: (l) => l.equipamentos, soma: true },
    { chave: 'saldo', rotulo: 'Saldo adiant.', valor: (l) => l.saldoAdiantamento },
    { chave: 'caixaAntes', rotulo: 'Caixa antes', valor: (l) => l.caixaAntes },
    { chave: 'dividido', rotulo: 'Dividido', valor: (l) => l.dividido, soma: true, destaque: true },
    { chave: 'caixa', rotulo: 'Caixa da empresa', valor: (l) => l.caixa, destaque: true },
  ]
  if (!MODO_JALLES)
    r.socios.forEach((s, i) =>
      cols.push({ chave: `socio-${s.id}`, rotulo: `${s.nome} (${num(s.pct, 1)}%)`, valor: (l) => l.porSocio[i], soma: true }),
    )
  const fora = new Set<string>(investidor ? ['abatimento', 'saldo'] : [])
  if (MODO_JALLES) ['caixaAntes', 'dividido'].forEach((c) => fora.add(c))
  return cols.filter((c) => !fora.has(c.chave))
}

export function FluxoTabela({ r, investidor = false }: { r: ResultadoFluxo; investidor?: boolean }) {
  const cols = colunasFluxo(r, investidor)
  const ultima = r.linhas[r.linhas.length - 1]
  const fmt = (c: ColunaFluxo, v: number) => (c.t ? num(v, 1, 1) : brl(v))
  return (
    <div className="max-h-[70vh] overflow-auto rounded-xl border border-slate-200 bg-white">
      <table className="tabela">
        <thead className="sticky top-0 z-20">
          <tr>
            <th className="fixa">Mês</th>
            {cols.map((c) => (
              <th key={c.chave}>{c.rotulo}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {r.linhas.map((l) => (
            <tr key={l.n} className={r.quitacao === l.n ? 'font-semibold' : ''}>
              <td className="fixa font-medium text-verde">
                {l.rotulo}
                {r.quitacao === l.n && (
                  <span className="ml-1 rounded bg-dourado px-1 text-[10px] font-bold text-verde" title="Mês da quitação do adiantamento">
                    quitado
                  </span>
                )}
              </td>
              {cols.map((c) => {
                const v = c.valor(l)
                return (
                  <td key={c.chave} className={`${v < -0.5 ? 'neg' : ''} ${c.destaque ? 'bg-verde-claro/40 font-medium' : ''}`}>
                    {fmt(c, v)}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td className="fixa">Total / {ultima.rotulo}</td>
            {cols.map((c) => {
              const v = c.soma ? r.linhas.reduce((s, l) => s + c.valor(l), 0) : c.valor(ultima)
              return (
                <td key={c.chave} className={v < -0.5 ? 'neg' : ''}>
                  {fmt(c, v)}
                </td>
              )
            })}
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
