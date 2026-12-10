import { describe, expect, it } from 'vitest'
import { custoSubstratoKg, custoVariavelPorKg, kgVendavelPorSaco } from './derivados'
import { brl, lerNumero, rotuloMes } from './formato'
import { simularFluxo } from './fluxo'
import { mesTipico, pontoEquilibrioT, precoMinimo } from './mesTipico'
import { adiantamentoMinimo } from './negociacao'
import { resumoOrcamento } from './orcamento'
import { capacidade } from './capacidade'
import { faturamentoProdutos } from './produtos'
import { cenarioA, cenarioB, cenarioC } from './padrao'
import type { Cenario } from './tipos'

const TOL = 5
const perto = (v: number, esperado: number, tol = TOL) => expect(Math.abs(v - esperado)).toBeLessThanOrEqual(tol)
const mesDe = (r: ReturnType<typeof simularFluxo>, rot: string) => r.linhas.find((l) => l.rotulo === rot)!
const luiz = (r: ReturnType<typeof simularFluxo>, rot: string) => mesDe(r, rot).porSocio[r.socios.findIndex((s) => s.id === 'luiz')]
const rotulo = (n: number | null) => (n === null ? null : rotuloMes(n))

describe('derivados', () => {
  it('cogumelo vendável por saco = 0,495 kg', () => {
    expect(kgVendavelPorSaco(cenarioA().premissas)).toBeCloseTo(0.495, 6)
  })
  it('custo do substrato vem da receita (R$ 0,297/kg) e o custo variável é ≈ R$ 3,845/kg', () => {
    const p = cenarioA().premissas
    expect(custoSubstratoKg(p)).toBeCloseTo(0.297, 6)
    expect(custoVariavelPorKg(p)).toBeCloseTo(3.845, 3)
  })
})

describe('Cenário A – plano original', () => {
  const r = simularFluxo(cenarioA())

  it('quitação em dez/27', () => expect(rotulo(r.quitacao)).toBe('dez/27'))
  it('caixa da empresa em dez/27 ≈ R$ 201.107', () => perto(r.caixaFimPrimeiroAno, 201107))
  it('faturamento 2027 = R$ 1.027.800 e 2028 = R$ 1.274.400', () => {
    perto(r.faturamentoPorAno[0].valor, 1027800, 0.01)
    perto(r.faturamentoPorAno[1].valor, 1274400, 0.01)
  })
  it('Luiz recebe ≈ R$ 4.865 em mai/27 e ≈ R$ 13.171 em jun/28', () => {
    perto(luiz(r, 'mai/27'), 4865)
    perto(luiz(r, 'jun/28'), 13171)
  })
  it('total dos sócios em 24 meses ≈ R$ 547.992', () => perto(r.totalDividido, 547992))
  it('a divisão nunca deixa o caixa negativo', () => {
    for (const l of r.linhas) if (l.dividido > 0) expect(l.caixa).toBeGreaterThanOrEqual(-1e-6)
  })
  it('saldo do adiantamento termina em zero', () => perto(r.linhas[23].saldoAdiantamento, 0, 0.01))
})

describe('Orçamento padrão', () => {
  const o = resumoOrcamento(cenarioA())
  it('total de janeiro de R$ 82.764 (mín.) a R$ 90.670 (máx.)', () => {
    perto(o.primeiroMes.min, 82764)
    perto(o.primeiroMes.max, 90670)
  })
  it('reserva de 15% sobre o subtotal', () => {
    perto(o.reserva.max, o.subtotal.max * 0.15, 0.01)
    perto(o.total.max, o.subtotal.max * 1.15, 0.01)
  })
})

describe('Cenário A com R$ 16, equipe R$ 5.500 e transporte e energia zerados', () => {
  const c = cenarioA()
  c.premissas.preco = 16
  c.premissas.goialliForneceFuncionarios = true
  c.orcamento = c.orcamento.map((it) => (it.chave === 'transporte' || it.chave === 'energia' ? { ...it, precoMin: 0, precoMax: 0 } : it))
  const r = simularFluxo(c)

  it('quitação em jan/28', () => expect(rotulo(r.quitacao)).toBe('jan/28'))
  it('Luiz ≈ R$ 4.465 em mai/27 e ≈ R$ 12.151 em jun/28', () => {
    perto(luiz(r, 'mai/27'), 4465)
    perto(luiz(r, 'jun/28'), 12151)
  })
  it('total dos sócios ≈ R$ 489.590', () => perto(r.totalDividido, 489590))
})

describe('Adiantamento mínimo (R$ 16, equipe R$ 5.500, transporte/energia/câmara pela Goialli, liberação única)', () => {
  const b = cenarioB()
  it('prazo 0 dias: ≈ R$ 24.000, quitação mai/27', () => {
    const r = adiantamentoMinimo(b, 0, 1000)!
    expect(r.arredondado).toBe(24000)
    expect(r.exato).toBeGreaterThan(23000)
    expect(rotulo(r.quitacao)).toBe('mai/27')
    expect(r.menorCaixa).toBeGreaterThanOrEqual(0)
  })
  it('prazo 30 dias: ≈ R$ 80.000, quitação ago/27', () => {
    const r = adiantamentoMinimo(b, 30, 1000)!
    expect(r.arredondado).toBe(80000)
    expect(r.exato).toBeGreaterThan(79000)
    expect(rotulo(r.quitacao)).toBe('ago/27')
  })
})

describe('Preço mínimo de empate (equipe 5.500, aluguel 800, Winston 13.000, durante a quitação)', () => {
  const p = cenarioB().premissas
  it.each([
    [5.9, 10.62],
    [4, 12.94],
    [3.5, 13.97],
  ])('%s t → ≈ R$ %s/kg', (t, esperado) => {
    expect(precoMinimo(p, t, { quitado: false })!).toBeCloseTo(esperado, 2)
  })
  it('com o preço mínimo, a sobra do mês típico é zero', () => {
    const pm = precoMinimo(p, 4, { quitado: false })!
    perto(mesTipico({ ...p, preco: pm }, 4, { quitado: false }).sobra, 0, 0.01)
  })
  it('ponto de equilíbrio é coerente com o preço mínimo', () => {
    const pm = precoMinimo(p, 4, { quitado: false })!
    expect(pontoEquilibrioT({ ...p, preco: pm }, { quitado: false })!).toBeCloseTo(4, 6)
  })
})

describe('Mês típico', () => {
  it('unidades do mix para 5,9 t', () => {
    const m = mesTipico(cenarioA().premissas, 5.9, { quitado: true })
    expect(m.pouch).toBeCloseTo((5900 * 0.6) / 0.11, 6)
    expect(m.lata).toBeCloseTo((5900 * 0.3) / 0.25, 6)
    expect(m.balde).toBeCloseTo((5900 * 0.1) / 1.4, 6)
  })
})

describe('Cenário C – Jalles sócio', () => {
  const r = simularFluxo(cenarioC())
  it('sem abatimento nem quitação', () => {
    expect(r.quitacao).toBeNull()
    expect(r.linhas.every((l) => l.abatimento === 0)).toBe(true)
  })
  it('Jalles fica com 20% e os demais são diluídos', () => {
    const pcts = Object.fromEntries(r.socios.map((s) => [s.id, s.pct]))
    expect(pcts.investidor).toBe(20)
    expect(pcts.winston).toBeCloseTo(44, 9)
    expect(pcts.luiz).toBeCloseTo(28, 9)
    expect(pcts.rafael).toBeCloseTo(8, 9)
  })
  it('soma das partes = total dividido', () => {
    perto(r.porSocio.reduce((s, x) => s + x.total, 0), r.totalDividido, 0.01)
  })
})

describe('Prazo de 30 dias desloca o recebimento', () => {
  it('nota de fev recebida em mar', () => {
    const c: Cenario = cenarioA()
    c.premissas.prazoPagamentoDias = 30
    const r = simularFluxo(c)
    expect(r.linhas[1].recebido).toBe(0)
    expect(r.linhas[2].recebido).toBe(r.linhas[1].nota)
  })
})

describe('Capacidade', () => {
  it('autoclave com 1 massada/dia: 550 × 1 × 22 = 12.100 sacos ≈ 5,99 t, gargalo da fase 2', () => {
    const f2 = capacidade(cenarioA().premissas, 2)
    expect(f2.gargalo.nome).toBe('Autoclave da Goialli')
    expect(f2.gargalo.sacosMes).toBe(12100)
    expect(f2.gargalo.toneladasMes).toBeCloseTo(5.9895, 4)
    expect(f2.gargalo.toneladasMes).toBeGreaterThanOrEqual(5.9)
  })
})

describe('formato brasileiro', () => {
  it('moeda, meses e leitura', () => {
    expect(brl(1234.56, 2)).toBe('R$ 1.234,56')
    expect(rotuloMes(1)).toBe('jan/27')
    expect(rotuloMes(24)).toBe('dez/28')
    expect(lerNumero('1.234,56')).toBe(1234.56)
    expect(lerNumero('0,495')).toBe(0.495)
    expect(lerNumero('0.495')).toBe(0.495)
    expect(lerNumero('100.000')).toBe(100000)
    expect(lerNumero('R$ 13.000')).toBe(13000)
  })
})

describe('Adiantamento mínimo por período', () => {
  it('cenário B, notas em 30 dias: 3 meses pedem menos que 24, mas o caixa fica negativo depois', () => {
    const r3 = adiantamentoMinimo(cenarioB(), 30, 1000, 3)!
    const r24 = adiantamentoMinimo(cenarioB(), 30, 1000, 24)!
    expect(r3.arredondado).toBe(66000)
    expect(r24.arredondado).toBe(80000)
    expect(r3.menorCaixa).toBeGreaterThanOrEqual(0)
    expect(r3.menorCaixaHorizonte).toBeLessThan(0)
  })
})

describe('Item feito na fábrica', () => {
  it('não entra no subtotal do Armário nem no fluxo, e soma à parte', () => {
    const base = cenarioB()
    const c: Cenario = { ...base, orcamento: base.orcamento.map((i) => (i.id === 'prateleiras' ? { ...i, pagador: 'fabrica' as const } : i)) }
    const o0 = resumoOrcamento(base)
    const o1 = resumoOrcamento(c)
    expect(o1.fabrica.max).toBeCloseTo(16000, 2)
    expect(o0.subtotal.max - o1.subtotal.max).toBeCloseTo(16000, 2)
    expect(o1.goialli.max).toBeCloseTo(o0.goialli.max, 2)
    const eq0 = simularFluxo(base).linhas.reduce((s, l) => s + l.equipamentos, 0)
    const eq1 = simularFluxo(c).linhas.reduce((s, l) => s + l.equipamentos, 0)
    expect(eq0 - eq1).toBeCloseTo(16000, 2)
  })
})

describe('Faturamento dos produtos', () => {
  it('unidades e faturamento pelo mix e pelos preços', () => {
    const mix = cenarioA().premissas.mix
    const f = faturamentoProdutos(mix, 5.9)
    expect(f.itens[0].unidades).toBeCloseTo((5900 * 0.6) / 0.11, 6)
    expect(f.itens[1].unidades).toBeCloseTo((5900 * 0.3) / 0.25, 6)
    expect(f.itens[2].unidades).toBeCloseTo((5900 * 0.1) / 1.4, 6)
    expect(f.total).toBeCloseTo(f.itens.reduce((s, i) => s + i.unidades * i.preco, 0), 6)
    expect(f.porKg).toBeCloseTo(f.total / 5900, 9)
    // preços padrão ≈ referência de R$ 52,98 por kg
    expect(Math.abs(f.porKg - 52.98)).toBeLessThan(0.1)
    expect(faturamentoProdutos(mix, 0).total).toBe(0)
  })
})
