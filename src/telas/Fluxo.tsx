import { FluxoTabela } from '../components/FluxoTabela'
import { Card, Nota, TituloTela } from '../components/ui'
import { custoVariavelPorKg, prazoMeses } from '../engine/derivados'
import { brl, num, rotuloMes } from '../engine/formato'
import { exportarExcel } from '../lib/excel'
import { MODO_JALLES, NOME_WINSTON } from '../lib/modo'
import { useApp } from '../state/store'
import { useResultado } from '../state/useResultado'

export default function Fluxo() {
  const { ativo } = useApp()
  const r = useResultado(ativo)
  const p = ativo.premissas
  const rot = (n: number) => rotuloMes(n, p.anoInicio)
  return (
    <div className="space-y-4">
      <TituloTela titulo={`Fluxo mensal — ${rot(1)} a ${rot(p.mesesHorizonte)}`}>
        Uma linha por mês do cenário <b>{ativo.nome}</b>. Valores negativos em vermelho; o mês da quitação vem marcado.
      </TituloTela>
      <Card
        titulo="Fluxo"
        subtitulo={`Prazo das notas: ${p.prazoPagamentoDias} dias · custo variável ${brl(custoVariavelPorKg(p), 4)}/kg · equipamentos na cotação ${p.cotacao === 'max' ? 'máxima' : p.cotacao === 'min' ? 'mínima' : 'média'}`}
        acoes={
          <button className="btn btn-primario" onClick={() => exportarExcel(ativo, r)}>
            Exportar Excel (.xlsx)
          </button>
        }
      >
        <FluxoTabela r={r} investidor={p.investidorAtivo} />
      </Card>
      <Card titulo="Como cada coluna é calculada">
        <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
          <li><b>Produção</b>: rampa de venda ({p.rampa.map((t) => num(t, 1)).join(' / ')} t e {num(p.producaoRegime, 1)} t/mês depois).</li>
          <li><b>Nota</b> = t × 1.000 × preço (R$ {num(p.preco, 2)}).</li>
          <li><b>Recebido</b> = nota {prazoMeses(p) === 0 ? 'do próprio mês' : `de ${prazoMeses(p)} mês(es) antes`}.</li>
          <li><b>Abatimento</b> = a partir de {rot(p.mesInicioAbatimento)}: menor valor entre {num(p.abatimentoPct)}% do recebido e o saldo anterior + liberação do mês.</li>
          <li><b>Royalties</b> = {p.royaltiesAtivo ? `${num(p.royaltiesPct)}% × R$ ${num(p.receitaGoialliPorKg, 2)} × kg` : 'desligados'}.</li>
          <li><b>Imposto</b> = {num(p.impostoPct)}% × (nota + royalties), no mês da nota.</li>
          <li><b>Custo variável</b> = kg do mês seguinte × {brl(custoVariavelPorKg(p), 4)} (no último mês, o próprio mês).</li>
          <li><b>Equipe e outros</b> = equipe + aluguel das betoneiras{p.goialliPagaEnergia ? '' : ' + energia'}.</li>
          <li><b>{NOME_WINSTON}</b> = {brl(p.winstonValor)} de {rot(p.winstonMesInicio)} a {rot(p.winstonMesInicio + p.winstonParcelas - 1)}.</li>
          <li><b>Sobra do mês</b> = recebido − abatimento + royalties − imposto − custo variável − equipe e outros − {MODO_JALLES ? 'investimento inicial' : 'Winston'}.</li>
          <li><b>Liberação</b>: calendário do adiantamento{p.investidorAtivo ? ' (aqui como capital)' : ''}.</li>
          <li><b>Equipamentos</b> = compras à vista do mês + parcelas de cartão, só itens pagos pelo Armário.</li>
          <li><b>Saldo do adiantamento</b> = saldo anterior + liberação − abatimento.</li>
          {MODO_JALLES ? (
            <li><b>Caixa da empresa</b> = saldo de caixa no fim do mês.</li>
          ) : (
            <>
              <li><b>Caixa antes</b> = caixa anterior + liberação + sobra − equipamentos.</li>
              <li><b>Dividido</b> = se sobra &gt; 0 e caixa antes &gt; 0: menor valor entre {num(p.pctDividido)}% da sobra e o caixa antes.</li>
              <li><b>Caixa da empresa</b> = caixa antes − dividido.</li>
              <li><b>Parte de cada sócio</b> = dividido × percentual.</li>
            </>
          )}
        </ol>
        <div className="mt-3">
          <Nota>Os sacos, o substrato, a equipe e o aluguel dos 3 primeiros meses aparecem no Orçamento, mas no fluxo já estão nas colunas “Custo variável” e “Equipe e outros”. Por isso não entram de novo em “Equipamentos”.</Nota>
        </div>
      </Card>
    </div>
  )
}
