import { createRoot } from 'react-dom/client'
import { lazy, Suspense } from 'react'
import '@fontsource-variable/manrope/wght.css'
import '@fontsource-variable/anek-devanagari/wght.css'
import '@fontsource-variable/anek-kannada/wght.css'
import './style.css'
import App from './App'
import { startOffline } from './lib/pwa'
const Posters = lazy(() => import('./ui/Posters'))
const q = new URLSearchParams(location.search)
createRoot(document.getElementById('root')!).render(q.has('posters') ? <Suspense><Posters /></Suspense> : <App />)
addEventListener('touchstart', () => {}, { passive: true }) // iPhone shows pressed buttons only when someone listens
addEventListener('load', startOffline)
