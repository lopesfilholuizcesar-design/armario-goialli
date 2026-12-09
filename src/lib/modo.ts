/**
 * Versão para apresentar ao Jalles: abre com ?jalles no endereço e fica ativa
 * nesta aba até ela ser fechada (ou até abrir com ?completo).
 * Esconde a divisão da sobra entre os sócios, as telas Jalles sócio e
 * Negociação e o menu de exportação dos cenários.
 */
const CHAVE = 'armario-goialli:modo'

function detectar(): boolean {
  if (typeof window === 'undefined') return false
  const q = new URLSearchParams(window.location.search)
  try {
    if (q.has('completo')) sessionStorage.removeItem(CHAVE)
    else if (q.has('jalles')) sessionStorage.setItem(CHAVE, 'jalles')
    return sessionStorage.getItem(CHAVE) === 'jalles'
  } catch {
    return q.has('jalles')
  }
}

export const MODO_JALLES = detectar()

/** Nome da linha de pagamento ao Winston nesta versão. */
export const NOME_WINSTON = MODO_JALLES ? 'Investimento inicial' : 'Winston'
