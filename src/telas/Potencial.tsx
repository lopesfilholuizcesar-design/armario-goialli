import { useMemo } from 'react'
import { GraficoPotencial } from '../components/graficos'
import { Card, Kpi, NumCampo, Nota, Rolavel, TituloTela } from '../components/ui'
import { custoEquipe, totalLiberado } from '../engine/derivados'
import { simularFluxo } from '../engine/fluxo'
import { brl, num, rotuloMes } from '../engine/formato'
import { resumoOrcamento } from '../engine/orcamento'
import type { Cenario } from '../engine/tipos'
import { useApp } from '../state/store'

/** O que a parceria rende para o Jalles: como sócio (capital) e como comprador do cogumelo (Goialli). */
export default function Potencial() {
  const { ativo, setPremissas } = useApp()
  const p = ativo.premissas
  const H = p.mesesHorizonte
  const rot = (n: number) => rotuloMes(n, p.anoInicio)
  const nome = p.investidorNome || 'Jalles'

  const comInvestidor: Cenario = useMemo(() => ({ ...ativo, premissas: { ...ativo.premissas, investidorAtivo: true } }), [ativo])
  const semInvestidor: Cenario = useMemo(() => ({ ...ativo, premissas: { ...ativo.premissas, investidorAtivo: false } }), [ativo])
  const rJ = useMemo(() => simularFluxo(comInvestidor), [comInvestidor])
  const rA = useMemo(() => simularFluxo(semInvestidor), [semInvestidor])

  const capital = totalLiberado(p)
  const idx = rJ.socios.findIndex((s) => s.id === 'investidor')
  const j = rJ.porSocio[idx]
  const mensal = rJ.linhas.map((l) => l.porSocio[idx] ?? 0)

  let acc = 0
  const dados = rJ.linhas.map((l, i) => {
    acc += mensal[i]
    return { mes: l.rotulo, mensal: mensal[i], acumulado: acc }
  })

  // Valor mensal de regime: o último mês do horizonte (produção estável, sem Winston).
  const regime = mensal[mensal.length - 1] ?? 0
  const recebidoHorizonte = j?.total ?? 0

  // Mês em que o recebido em dinheiro iguala o capital (estimado além do horizonte pelo valor de regime).
  let retorno: { n: number; estimado: boolean } | null = null
  const k = dados.findIndex((d) => d.acumulado >= capital - 0.005)
  if (capital > 0) {
    if (k >= 0) retorno = { n: k + 1, estimado: false }
    else if (regime > 0) retorno = { n: H + Math.ceil((capital - recebidoHorizonte) / regime), estimado: true }
  }

  // Goialli: o cogumelo comprado e o que ele vira em produto.
  const kgTotal = rA.linhas.reduce((s, l) => s + l.toneladas * 1000, 0)
  const pago = rA.linhas.reduce((s, l) => s + l.nota, 0)
  const receitaProdutos = kgTotal * p.receitaGoialliPorKg
  const kgRegime = p.producaoRegime * 1000
  const m = p.mix
  const unidades = (kg: number) => ({
    pouch: m.pouchKg > 0 ? (kg * m.pouchPct) / 100 / m.pouchKg : 0,
    lata: m.lataKg > 0 ? (kg * m.lataPct) / 100 / m.lataKg : 0,
    balde: m.baldeKg > 0 ? (kg * m.baldePct) / 100 / m.baldeKg : 0,
  })
  const uMes = unidades(kgRegime)
  const uTot = unidades(kgTotal)
  const pctCogumelo = p.receitaGoialliPorKg > 0 ? (p.preco / p.receitaGoialliPorKg) * 100 : 0

  // Adiantamento: o que volta para a Goialli pelo abatimento.
  const socio = p.investidorAtivo
  const devolvidoMes = rA.linhas.map((l) => l.abatimento)
  let accA = 0
  const dadosA = rA.linhas.map((l, i) => {
    accA += devolvidoMes[i]
    return { mes: l.rotulo, mensal: devolvidoMes[i], acumulado: accA }
  })
  const devolvido = accA
  const saldoFinal = rA.linhas[rA.linhas.length - 1]?.saldoAdiantamento ?? 0
  const resumo = resumoOrcamento(ativo)
  const naCotacao = (f: { min: number; max: number }) => (p.cotacao === 'min' ? f.min : p.cotacao === 'max' ? f.max : (f.min + f.max) / 2)
  const equipGoialli = naCotacao(resumo.goialli)
  const fabrica = naCotacao(resumo.fabrica)
  const itensFabrica = ativo.orcamento.filter((i) => i.pagador === 'fabrica').map((i) => i.nome.toLowerCase())
  const equipeOriginal = p.equipeOriginal.reduce((a, x) => a + x.salario, 0)
  const contrapartidas = [
    equipGoialli > 0 && `paga equipamentos e instalações no valor de ${brl(equipGoialli)} (orçamento)`,
    fabrica > 0 && `faz na fábrica: ${itensFabrica.length > 1 ? `${itensFabrica.slice(0, -1).join(', ')} e ${itensFabrica[itensFabrica.length - 1]}` : itensFabrica[0]}, no valor de ${brl(fabrica)} (orçamento)`,
    p.goialliForneceFuncionarios && `fornece os funcionários: a equipe paga pelo Armário cai de ${brl(equipeOriginal)} para ${brl(custoEquipe(p))} por mês`,
    p.goialliPagaEnergia && 'paga a energia',
  ].filter(Boolean) as string[]

  const listaContrapartidas = (titulo: string) =>
    contrapartidas.length > 0 && (
      <div className="mt-3 text-sm text-slate-700">
        <p className="font-medium text-verde">{titulo}</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-5">
          {contrapartidas.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <p className="mt-1">Em troca, compra o cogumelo a R$ {num(p.preco, 2)}/kg.</p>
      </div>
    )

  return (
    <div className="space-y-4">
      <TituloTela titulo={`Potencial para o ${nome}`}>
        O que a parceria pode render para o {nome} no cenário <b>{ativo.nome}</b> (preço R$ {num(p.preco, 2)}/kg):{' '}
        {socio ? (
          <>o dinheiro entra como <b>capital de sócio</b> e ele recebe parte da distribuição</>
        ) : (
          <>o dinheiro entra como <b>adiantamento</b> e volta pelo abatimento nas notas</>
        )}
        , e a Goialli <b>compra o cogumelo</b> para fazer os produtos.
      </TituloTela>

      {socio ? (
        <>
      <Card titulo={`1. Como sócio do Armário`} subtitulo={`O ${nome} coloca ${brl(capital)} como capital (sem abatimento nas notas) e recebe ${num(p.investidorPct)}% de tudo o que a empresa distribuir.`}>
        <div className="mb-3 w-56">
          <NumCampo rotulo={`Participação do ${nome}`} sufixo="%" value={p.investidorPct} onChange={(v) => setPremissas({ investidorPct: v })} max={100} />
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <Kpi rotulo="Capital investido" valor={brl(capital)} detalhe={p.liberacoes.map((l) => `${rot(l.mes)} ${brl(l.valor)}`).join(' · ')} />
          <Kpi rotulo={`Recebe em ${H} meses`} valor={brl(recebidoHorizonte)} detalhe={`${rot(1)} a ${rot(H)}`} tom="destaque" />
          <Kpi rotulo="Recebe por mês, com a produção estável" valor={brl(regime)} detalhe={`≈ ${brl(regime * 12)} por ano (valor de ${rot(H)})`} />
          <Kpi rotulo={`Parte dele no caixa em ${rot(H)}`} valor={brl(j?.parteCaixaFinal ?? 0)} detalhe={`${num(p.investidorPct)}% do caixa da empresa`} />
          <Kpi
            rotulo={`Total em ${H} meses`}
            valor={brl(j?.totalComCaixa ?? 0)}
            detalhe={capital > 0 ? `${num((j?.totalComCaixa ?? 0) / capital, 2)} × o capital (recebido + parte do caixa)` : 'recebido + parte do caixa'}
          />
          <Kpi
            rotulo="Capital de volta em dinheiro"
            valor={retorno ? `${retorno.estimado ? '≈ ' : ''}${rot(retorno.n)}` : '—'}
            detalhe={retorno ? (retorno.estimado ? 'estimado pelo valor mensal estável' : 'soma do recebido chega ao capital') : 'sem distribuição no período'}
          />
        </div>
        <div className="mt-4">
          <GraficoPotencial dados={dados} capital={capital} titulo={`O que o ${nome} recebe, mês a mês`} rotuloMensal={`${nome} recebe no mês`} rotuloAcumulado="Acumulado recebido" />
        </div>
        <div className="mt-3">
          <Nota>
            Depois de {rot(H)} a participação continua: com a produção estável, são cerca de {brl(regime)} por mês para o {nome}. Ele
            também continua dono de {num(p.investidorPct)}% da empresa e do caixa.
          </Nota>
        </div>
        {listaContrapartidas('Além do capital, a Goialli:')}
      </Card>

      <Card titulo="Sócio × adiantamento" subtitulo={`O mesmo ${brl(capital)} de dois jeitos.`}>
        <Rolavel>
          <table className="tabela">
            <thead>
              <tr>
                <th></th>
                <th>Adiantamento</th>
                <th>Sócio ({num(p.investidorPct)}%)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Como o dinheiro volta</td>
                <td>{num(p.abatimentoPct)}% das notas a partir de {rot(p.mesInicioAbatimento)}</td>
                <td>{num(p.investidorPct)}% da distribuição mensal</td>
              </tr>
              <tr>
                <td>Volta em {H} meses</td>
                <td>{brl(Math.min(capital, rA.linhas.reduce((s, l) => s + l.abatimento, 0)))}{rA.quitacao ? ` (quitado em ${rot(rA.quitacao)})` : ''}</td>
                <td>{brl(recebidoHorizonte)}</td>
              </tr>
              <tr>
                <td>Parte do caixa em {rot(H)}</td>
                <td>—</td>
                <td>{brl(j?.parteCaixaFinal ?? 0)}</td>
              </tr>
              <tr>
                <td>Depois de {rot(H)}</td>
                <td>nada (já foi devolvido)</td>
                <td>≈ {brl(regime)} por mês, sem prazo</td>
              </tr>
            </tbody>
          </table>
        </Rolavel>
      </Card>

        </>
      ) : (
      <Card titulo="1. O adiantamento" subtitulo={`A Goialli adianta ${brl(capital)} e recebe de volta ${num(p.abatimentoPct)}% de cada nota a partir de ${rot(p.mesInicioAbatimento)}, até zerar o saldo.`}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <Kpi rotulo="Adiantamento" valor={brl(capital)} detalhe={p.liberacoes.map((l) => `${rot(l.mes)} ${brl(l.valor)}`).join(' · ')} />
          <Kpi rotulo={`Volta para a Goialli em ${H} meses`} valor={brl(devolvido)} detalhe={`${num(p.abatimentoPct)}% das notas`} tom="destaque" />
          <Kpi
            rotulo="Quitação"
            valor={rA.quitacao ? rot(rA.quitacao) : 'não quita'}
            detalhe={rA.quitacao ? `${rA.quitacao - p.mesInicioAbatimento + 1} meses de abatimento` : `saldo em ${rot(H)}: ${brl(saldoFinal)}`}
            tom={rA.quitacao ? 'normal' : 'alerta'}
          />
        </div>
        <div className="mt-4">
          <GraficoPotencial dados={dadosA} capital={capital} titulo="O que volta para a Goialli, mês a mês" rotuloMensal="Abatimento do mês" rotuloAcumulado="Acumulado devolvido" rotuloCapital="adiantamento" />
        </div>
        {listaContrapartidas('Além do adiantamento, a Goialli:')}
      </Card>
      )}

      <Card titulo="2. Como comprador do cogumelo (Goialli)" subtitulo="O cogumelo vendido à Goialli vira pouch, lata e balde.">
        <div className="mb-3 w-72">
          <NumCampo
            rotulo="Receita da Goialli por kg de cogumelo"
            prefixo="R$"
            value={p.receitaGoialliPorKg}
            onChange={(v) => setPremissas({ receitaGoialliPorKg: v })}
            ajuda="venda dos produtos feitos com 1 kg de cogumelo"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <Kpi rotulo={`Cogumelo em ${H} meses`} valor={`${num(kgTotal / 1000, 1)} t`} detalhe={`${num(p.producaoRegime, 1)} t/mês com a produção estável`} />
          <Kpi rotulo="Paga pelo cogumelo" valor={brl(pago)} detalhe={`R$ ${num(p.preco, 2)}/kg`} />
          <Kpi rotulo={`Receita estimada com os produtos em ${H} meses`} valor={brl(receitaProdutos)} detalhe={`R$ ${num(p.receitaGoialliPorKg, 2)} por kg de cogumelo`} tom="destaque" />
          <Kpi rotulo="Receita por mês, produção estável" valor={brl(kgRegime * p.receitaGoialliPorKg)} detalhe={`≈ ${brl(kgRegime * p.receitaGoialliPorKg * 12)} por ano`} />
          <Kpi rotulo="Receita menos o cogumelo" valor={brl(receitaProdutos - pago)} detalhe={`em ${H} meses, antes dos custos da Goialli`} />
          <Kpi rotulo="Peso do cogumelo na receita" valor={`${num(pctCogumelo, 1)}%`} detalhe="preço do kg ÷ receita do kg" />
        </div>
        <div className="mt-4">
          <Rolavel>
            <table className="tabela">
              <thead>
                <tr>
                  <th>Produto</th>
                  <th>Mix</th>
                  <th>Por mês (produção estável)</th>
                  <th>Em {H} meses</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>Pouch {num(m.pouchKg * 1000)} g de cogumelo</td><td>{num(m.pouchPct)}%</td><td>{num(uMes.pouch)}</td><td>{num(uTot.pouch)}</td></tr>
                <tr><td>Lata {num(m.lataKg * 1000)} g de cogumelo</td><td>{num(m.lataPct)}%</td><td>{num(uMes.lata)}</td><td>{num(uTot.lata)}</td></tr>
                <tr><td>Balde {num(m.baldeKg, 1)} kg de cogumelo</td><td>{num(m.baldePct)}%</td><td>{num(uMes.balde)}</td><td>{num(uTot.balde)}</td></tr>
              </tbody>
            </table>
          </Rolavel>
        </div>
        <div className="mt-3">
          <Nota>
            A receita dos produtos não desconta os custos da Goialli (envase, embalagem, mão de obra, frete e venda). Ajuste a receita por kg
            acima para conferir com os números da Goialli.
          </Nota>
        </div>
      </Card>
    </div>
  )
}
