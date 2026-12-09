import { useMemo } from 'react'
import { simularFluxo } from '../engine/fluxo'
import type { Cenario } from '../engine/tipos'

export function useResultado(c: Cenario) {
  return useMemo(() => simularFluxo(c), [c])
}
