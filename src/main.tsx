import '@fontsource-variable/noto-sans-tc'
import '@fontsource-variable/noto-serif-tc'
import { createRoot } from 'react-dom/client'
import App from './App'
import { preferences } from './store'
import './app.css'
import './practice.css'

document.documentElement.dataset.theme = preferences().theme
createRoot(document.getElementById('root')!).render(<App />)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}
