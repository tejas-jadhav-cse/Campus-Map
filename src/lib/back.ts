import { useEffect, useRef } from 'react'

/**
 * Makes the phone's Back button (or back swipe) close what is open, one step at a time, instead of leaving the app.
 * depth: how many things are open now. close: closes the top one.
 */
export function useBack(depth: number, close: () => void) {
  const S = useRef({ cur: 0, want: 0, wait: false, close }); S.current.want = depth; S.current.close = close
  const sync = () => { const s = S.current; if (s.wait) return
    while (s.cur < s.want) history.pushState({ d: ++s.cur }, '')
    if (s.cur > s.want) { s.wait = true; history.go(s.want - s.cur) } }
  useEffect(() => { history.replaceState({ d: 0 }, '')
    const pop = (e: PopStateEvent) => { const s = S.current, d = e.state?.d ?? 0; s.cur = d; if (s.wait) { s.wait = false; sync(); return } if (d < s.want) s.close(); else sync() }
    addEventListener('popstate', pop); return () => removeEventListener('popstate', pop) }, [])
  useEffect(sync, [depth])
}
