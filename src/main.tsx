import { createRoot } from 'react-dom/client'
import { lazy, Suspense } from 'react'
import '@fontsource-variable/baloo-2/wght.css'
import '@fontsource-variable/baloo-tamma-2/wght.css'
import './style.css'
import App from './App'
import { startOffline } from './lib/pwa'
const Posters = lazy(() => import('./ui/Posters'))
const q = new URLSearchParams(location.search)
createRoot(document.getElementById('root')!).render(q.has('posters') ? <Suspense><Posters /></Suspense> : <App />)
addEventListener('load', startOffline)
