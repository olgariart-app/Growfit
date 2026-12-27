import './app/navigation'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/figtree/wght.css'
import './design/styles/tokens.css'
import './design/styles/palettes.css'
import './design/styles/base.css'
import { App } from './app/App'
import { requestPersistentStorage } from './core/pwa/platform'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

void requestPersistentStorage()
