import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Start a refresh at the entrance while keeping direct chapter links and Back/Forward intact.
const navigation = performance.getEntriesByType('navigation')[0]?.type
const page = document.body.dataset.page || 'home'
const refreshing = page === 'home' && navigation === 'reload'
if (refreshing) {
  const restoration = history.scrollRestoration
  history.scrollRestoration = 'manual'
  if (location.hash) history.replaceState(history.state, '', location.pathname + location.search)
  window.addEventListener(
    'pageshow',
    () => {
      requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: 'instant' })
        history.scrollRestoration = restoration
      })
    },
    { once: true },
  )
}

const showIntro =
  page === 'home' &&
  navigation !== 'back_forward' &&
  (!location.hash || location.hash === '#top') &&
  !matchMedia('(prefers-reduced-motion: reduce)').matches

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App page={page} showIntro={showIntro} />
  </StrictMode>,
)
