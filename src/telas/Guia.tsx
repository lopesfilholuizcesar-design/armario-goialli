import type { ReactNode } from 'react'
import { Card, TituloTela } from '../components/ui'
import { MODO_JALLES } from '../lib/modo'

function Item({ t, children }: { t: string; children: ReactNode }) {
  return (
    <div className="py-2">
      <dt className="font-semibold text-verde">{t}</dt>
      <dd className="mt-0.5 text-sm leading-relaxed text-slate-700">{children}</dd>
    </div>
  )
}

export default function Guia({ ir }: { ir: (id: string) => void }) {
  const L = ({ id, children }: { id: string; children: ReactNode }) => (
    <button className="font-semibold text-verde underline" onClick={() => ir(id)}>
      {children}
    </button>
  )
  return (
    <div className="space-y-4">
      <TituloTela titulo="Guia">
        Explicação curta de cada tela e de cada premissa, para conferência. Todos os números são editáveis e ficam salvos no navegador do aparelho.
      </TituloTela>

      <Card titulo="Telas">
        <dl className="divide-y divide-slate-100">
          <Item t="Painel">
            {MODO_JALLES ? (
              <>
                Resumo do cenário ativo: faturamento de cada ano, mês em que o adiantamento fica quitado, menor caixa do período e caixa da
                empresa em dez/27 e dez/28. Gráficos: faturamento e sobra, saldo do adiantamento e caixa e a comparação dos cenários marcados
                no comparador.
              </>
            ) : (
              <>
                Resumo do cenário ativo: faturamento de cada ano, mês em que o adiantamento fica quitado, caixa da empresa em dez/27, quanto vai
                para os sócios por mês depois do fim do pagamento ao Winston e o menor caixa do período. A tabela mostra cada sócio (média por
                mês em cada ano, valor mensal depois de mai/28 e total). Gráficos: faturamento e sobra, saldo do adiantamento e caixa, quanto
                cada sócio recebe por mês e a comparação dos cenários marcados no comparador.
              </>
            )}{' '}
            <L id="painel">Abrir</L>
          </Item>
          <Item t="Potencial para o Jalles">
            O que a parceria rende para o Jalles no cenário ativo. Se o dinheiro é adiantamento: quanto volta, quando quita e as
            contrapartidas da Goialli. Se ele é sócio (cenário C): quanto recebe por mês e em 24 meses, parte do caixa e quando o capital
            volta. Nos dois casos, o que a Goialli compra de cogumelo e quanto fatura com os produtos. <L id="potencial">Abrir</L>
          </Item>
          <Item t="Produtos · R$ (botão à direita)">
            Abre um painel pela direita, em qualquer tela: toneladas de cogumelo por mês (campo e barra deslizante), preço por unidade do
            pouch 80 g, da lata ~180 g e do balde 1 kg para restaurante, e o mix de cada um. Mostra unidades, faturamento por produto, total
            por mês e por ano, e quanto disso é o cogumelo pago ao Armário. Preços e mix ficam salvos no cenário.
          </Item>
          <Item t="Premissas">
            Todos os parâmetros do cenário ativo: produção, venda, custos, equipe, adiantamento{MODO_JALLES ? '' : ', sócios'} e contrapartidas da
            Goialli.{' '}
            <L id="premissas">Abrir</L>
          </Item>
          <Item t="Orçamento">
            Lista de equipamentos com quantidade, preço mínimo e máximo, mês da compra, quem paga (Armário ou Goialli), forma de pagamento e
            parcelas. Abaixo, as linhas de operação dos 3 primeiros meses (sacos, insumos, equipe, aluguel), calculadas. Mostra subtotal,
            reserva, total, total de janeiro, o que sai do caixa em janeiro (cartão conta só a 1ª parcela) e quanto sobra da 1ª liberação.{' '}
            <L id="orcamento">Abrir</L>
          </Item>
          <Item t="Produção e capacidade">
            Capacidade por fase (fase 1: 1 container incubando e 2 frutificando; fase 2: incubação no galpão e 3 containers frutificando),
            com a etapa que limita a produção (gargalo), a necessidade de sacos e massadas mês a mês e os insumos para um volume.{' '}
            <L id="producao">Abrir</L>
          </Item>
          <Item t="Mês típico">
            Um mês com volume fixo, durante e depois da quitação: nota, abatimento, recebido, royalties, imposto, custo variável, fixos,
            {MODO_JALLES ? 'parcelas do investimento inicial' : 'Winston'} e sobra. Mostra unidades de pouch, lata e balde, o ponto de equilíbrio em toneladas e uma tabela de 2 a 7 t.{' '}
            <L id="mes">Abrir</L>
          </Item>
          <Item t="Fluxo mensal">
            Uma linha por mês (jan/27 a dez/28) com todas as colunas do cálculo, total no rodapé e exportação para Excel.{' '}
            <L id="fluxo">Abrir</L>
          </Item>
          {!MODO_JALLES && (
          <Item t="Jalles sócio">
            O mesmo dinheiro entra como capital (sem abatimento) e o Jalles fica com uma participação (padrão 20%). Compara, sócio por sócio,
            com o cenário de adiantamento. <L id="jalles">Abrir</L>
          </Item>
          )}
          <Item t="Comparar cenários">
            {MODO_JALLES
              ? 'Cria, duplica, renomeia, ativa e exclui cenários. Até 3 lado a lado: preço, equipe, prazo, adiantamento, faturamento, quitação e caixa.'
              : 'Cria, duplica, renomeia, ativa e exclui cenários. Até 3 lado a lado, com o recebido por sócio, a parte de cada um no caixa de dez/28 (último mês) e o total.'}{' '}
            <L id="comparador">Abrir</L>
          </Item>
          {!MODO_JALLES && (
          <Item t="Negociação">
            Preço mínimo por kg (empate e com sobra-alvo) por volume, durante e depois da quitação; e adiantamento mínimo em janeiro para notas
            pagas em 0 e em 30 dias. Ambos mostram o mês de quitação resultante. <L id="negociacao">Abrir</L>
          </Item>
          )}
        </dl>
      </Card>

      <Card titulo="Premissas e regras de cálculo">
        <dl className="divide-y divide-slate-100">
          <Item t="Rampa de venda">Toneladas vendidas em cada mês: jan 0, fev 2,0, mar 3,5, abr 4,4 e 5,9 t a partir de maio.</Item>
          <Item t="Saco e rendimento">
            Cada saco leva 2,2 kg de substrato. Rendimento biológico de 25% e perda de 10% por contaminação: 2,2 × 25% × 90% = 0,495 kg de
            cogumelo vendável por saco.
          </Item>
          <Item t="Custo variável">
            Por saco: saco R$ 1,00 + substrato (R$/kg × 2,2) + spawn R$ 0,25 = R$ 1,90. Dividido por 0,495 kg dá ≈ R$ 3,845 por kg de
            cogumelo. O custo do substrato vem da receita (custo do lote ÷ 15.050 kg) e é arredondado a R$ 0,001 (R$ 0,297).
          </Item>
          <Item t="Custo variável no fluxo">
            Os sacos de um mês são preparados no mês anterior: o custo variável do mês é o kg do mês seguinte × custo por kg (no último mês,
            usa o próprio mês).
          </Item>
          <Item t="Preço e imposto">Nota = toneladas × 1.000 × preço. Imposto de 8% (Simples) sobre nota + royalties, no mês da nota.</Item>
          <Item t="Prazo das notas">Com 30 dias, a nota de um mês é recebida no mês seguinte. O imposto continua no mês da nota.</Item>
          <Item t="Abatimento">
            A partir das notas de abril/27, 25% do valor recebido é retido pela Goialli para pagar o adiantamento, até zerar o saldo.
          </Item>
          <Item t="Quitação">Primeiro mês, a partir do início do abatimento, em que o saldo do adiantamento chega a zero.</Item>
          <Item t="Royalties">Liga/desliga. Se ligado, 5% da receita da Goialli (R$ 52,98 por kg de cogumelo) entram como receita do Armário.</Item>
          <Item t="Equipe e outros">
            Equipe (original R$ 11.500 ou com funcionários da Goialli R$ 5.500) + aluguel de 2 betoneiras (R$ 800). Energia por conta da
            Goialli.
          </Item>
          <Item t={MODO_JALLES ? 'Investimento inicial' : 'Winston'}>15 parcelas de R$ 13.000, de mar/27 a mai/28, pelo investimento inicial. Saem da sobra, não do adiantamento.</Item>
          <Item t="Equipamentos">
            Só os itens pagos pelo Armário. Pix sai no mês da compra; cartão (do próprio Armário) sai em parcelas a partir do mês da compra.
            No fluxo, usa a cotação escolhida no Orçamento (padrão: a mais cara).
          </Item>
          {!MODO_JALLES && (
          <Item t="Divisão entre os sócios">
            Da sobra do mês, 60% é dividido (Winston 55%, Luiz 35%, Rafael 10%) e 40% fica no caixa. Só há divisão se a sobra for positiva e
            houver caixa, e a divisão nunca deixa o caixa negativo.
          </Item>
          )}
          <Item t="Adiantamento da Goialli">
            Cenário original: jan R$ 100.000, fev R$ 40.000, mar R$ 50.000 e abr R$ 30.000, cada um liberado por um marco. Reserva de até
            R$ 30.000 só com pedido justificado (fora do fluxo, a menos que seja ligada).
          </Item>
          <Item t="Mix de produtos">60% pouch (0,110 kg por pouch), 30% lata (0,250 kg por lata) e 10% balde (1,4 kg por balde).</Item>
        </dl>
      </Card>

      <Card titulo="Cenários pré-carregados">
        <dl className="divide-y divide-slate-100">
          <Item t="A. Plano original">Preço R$ 18, equipe R$ 11.500, transporte, energia e câmara fria pelo Armário, adiantamento 100/40/50/30, notas no mês.</Item>
          <Item t="B. Goialli com contrapartidas">
            Preço R$ 16, equipe R$ 5.500 (funcionários da Goialli), transporte, instalação de energia e câmara fria pela Goialli, adiantamento
            de R$ 80.000 em janeiro (+ reserva de R$ 30.000), notas em 30 dias.
          </Item>
          <Item t="C. Jalles sócio">Igual ao A, mas o dinheiro entra como capital (sem abatimento) e o Jalles fica com 20%.</Item>
        </dl>
      </Card>

      {!MODO_JALLES && (
      <Card titulo="Salvar e levar para outro aparelho">
        <p className="text-sm leading-relaxed text-slate-700">
          Os cenários ficam no navegador de cada aparelho. Para levar do PC para o celular (ou o contrário), use o menu <b>⋯</b> no topo →
          <b> Exportar cenários (JSON)</b>, envie o arquivo (WhatsApp, e-mail, Drive) e, no outro aparelho, <b>⋯ → Importar cenários</b>. A
          importação substitui os cenários do aparelho.
        </p>
      </Card>
      )}
    </div>
  )
}
