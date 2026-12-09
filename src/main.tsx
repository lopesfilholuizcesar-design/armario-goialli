import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { ProvedorEstado } from './state/store'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ProvedorEstado>
      <App />
    </ProvedorEstado>
  </StrictMode>,
)

// PWA: registra o service worker (funcionamento offline). Ignora ambientes que não permitem.
// Quando uma versão nova é publicada, o app recarrega sozinho uma vez para mostrá-la.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const jaTinhaVersao = !!navigator.serviceWorker.controller
  let recarregou = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!jaTinhaVersao || recarregou) return
    recarregou = true
    window.location.reload()
  })
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => {
        // procura atualização sempre que o app volta para a frente da tela
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') reg.update().catch(() => {})
        })
      })
      .catch(() => {})
  })
}
