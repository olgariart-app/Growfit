import './app/navigation'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/hanken-grotesk/wght.css'
import './design/styles/tokens.css'
import './design/styles/base.css'
import { App } from './app/App'
import { requestPersistentStorage } from './core/pwa/platform'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

void requestPersistentStorage()
