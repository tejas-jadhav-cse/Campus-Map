import { useSyncExternalStore } from 'react'
type State = { offline: number | null; canInstall: boolean; installed: boolean }
let st: State = { offline: null, canInstall: false, installed: matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true }
const subs = new Set<() => void>(); const set = (p: Partial<State>) => { st = { ...st, ...p }; subs.forEach(f => f()) }
export const usePwa = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => st)
let prompt: any = null
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; set({ canInstall: true }) })
addEventListener('appinstalled', () => { prompt = null; set({ canInstall: false, installed: true }) })
export const install = async () => { if (!prompt) return false; prompt.prompt(); await prompt.userChoice; prompt = null; set({ canInstall: false }); return true }
export const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent)

export async function startOffline() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return
  try {
    await navigator.serviceWorker.register('./sw.js'); const reg = await navigator.serviceWorker.ready
    const save = async () => { // runs only after the first screen is up
      const { later } = await (await fetch('./offline.json')).json() as { later: string[] }
      const ch = new MessageChannel(); ch.port1.onmessage = e => set({ offline: e.data.failed && e.data.done === later.length ? null : Math.round(e.data.done / later.length * 100) })
      reg.active!.postMessage({ type: 'save', files: [...later] }, [ch.port2]) }
    const go = () => save().catch(() => {}); 'requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 4000 }) : setTimeout(go, 2500)
    addEventListener('online', () => { if (st.offline !== 100) go() })
  } catch { /* the app still works online */ }
}
