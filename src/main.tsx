import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { StoreProvider } from './store'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider>
      <App />
    </StoreProvider>
  </StrictMode>,
)

// background worker: makes the CRM installable and shows phone notifications
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}) })
  navigator.serviceWorker.addEventListener('message', (e) => { const h = e.data?.open; if (typeof h === 'string' && h.startsWith('#')) location.hash = h })
}
