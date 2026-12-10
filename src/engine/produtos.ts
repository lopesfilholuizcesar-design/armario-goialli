import type { Mix } from './tipos'

export interface ItemProduto {
  id: 'pouch' | 'lata' | 'balde'
  nome: string
  /** % do cogumelo que vai para o produto */
  pct: number
  /** kg de cogumelo por unidade */
  kgUnidade: number
  /** preço de venda por unidade (R$) */
  preco: number
  unidades: number
  faturamento: number
}

export interface FaturamentoProdutos {
  kg: number
  itens: ItemProduto[]
  total: number
  /** faturamento por kg de cogumelo */
  porKg: number
  somaPct: number
}

/** Unidades e faturamento dos produtos feitos com `t` toneladas de cogumelo. */
export function faturamentoProdutos(mix: Mix, t: number): FaturamentoProdutos {
  const kg = Math.max(0, t) * 1000
  const base: Omit<ItemProduto, 'unidades' | 'faturamento'>[] = [
    { id: 'pouch', nome: 'Pouch 80 g', pct: mix.pouchPct, kgUnidade: mix.pouchKg, preco: mix.pouchPreco },
    { id: 'lata', nome: 'Lata ~180 g', pct: mix.lataPct, kgUnidade: mix.lataKg, preco: mix.lataPreco },
    { id: 'balde', nome: 'Balde 1 kg (restaurante)', pct: mix.baldePct, kgUnidade: mix.baldeKg, preco: mix.baldePreco },
  ]
  const itens = base.map((i) => {
    const unidades = i.kgUnidade > 0 ? (kg * i.pct) / 100 / i.kgUnidade : 0
    return { ...i, unidades, faturamento: unidades * i.preco }
  })
  const total = itens.reduce((s, i) => s + i.faturamento, 0)
  const porKg = base.reduce((s, i) => s + (i.kgUnidade > 0 ? (i.pct / 100 / i.kgUnidade) * i.preco : 0), 0)
  return { kg, itens, total, porKg, somaPct: mix.pouchPct + mix.lataPct + mix.baldePct }
}
