import { useEffect, useLayoutEffect, useRef, type PointerEvent } from 'react'

/** Filters in one sliding line. Swipe it, drag it or use the mouse wheel; the chosen one moves into view. */
export default function Chips<T extends string>({ items, value, onPick, label }: { items: { id: T | null; name: string }[]; value: T | null; onPick: (id: T | null) => void; label: string }) {
  const box = useRef<HTMLDivElement>(null), drag = useRef<{ x: number; s: number } | null>(null), moved = useRef(false), mark = useRef<HTMLElement>(null)
  const edges = () => { const e = box.current; if (e) { e.classList.toggle('l', e.scrollLeft > 4); e.classList.toggle('r', e.scrollLeft < e.scrollWidth - e.clientWidth - 4) } }
  useEffect(() => { const e = box.current!, ro = new ResizeObserver(edges); ro.observe(e)
    const wheel = (w: WheelEvent) => { if (e.scrollWidth > e.clientWidth && Math.abs(w.deltaY) > Math.abs(w.deltaX)) { w.preventDefault(); e.scrollLeft += w.deltaY } }
    e.addEventListener('wheel', wheel, { passive: false }); return () => { ro.disconnect(); e.removeEventListener('wheel', wheel) } }, [])
  const names = items.map(i => i.name).join()
  const slide = () => { const b = box.current?.querySelector<HTMLElement>('[aria-pressed=true]'), m = mark.current; if (b && m) { m.style.width = b.offsetWidth + 'px'; m.style.transform = `translateX(${b.offsetLeft}px)` } }
  useLayoutEffect(() => { slide(); edges(); document.fonts?.ready.then(slide) }, [value, names])
  useEffect(() => { // bring the chosen one to the middle, at the same pace as the marker
    const e = box.current!, b = e.querySelector<HTMLElement>('[aria-pressed=true]'); if (!b) return; const from = e.scrollLeft, to = Math.max(0, Math.min(e.scrollWidth - e.clientWidth, b.offsetLeft - (e.clientWidth - b.offsetWidth) / 2)), t0 = performance.now(); let raf = 0
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { e.scrollLeft = to; return }
    const go = (t: number) => { const k = Math.min(1, Math.max(0, (t - t0) / 420)); e.scrollLeft = from + (to - from) * (1 - (1 - k) ** 4); if (k < 1) raf = requestAnimationFrame(go) }; if (Math.abs(to - from) > 1) raf = requestAnimationFrame(go)
    const stop = () => cancelAnimationFrame(raf); e.addEventListener('pointerdown', stop); return () => { stop(); e.removeEventListener('pointerdown', stop) } }, [value, names])
  const down = (e: PointerEvent) => { moved.current = false; if (e.pointerType === 'mouse') drag.current = { x: e.clientX, s: box.current!.scrollLeft } }
  const move = (e: PointerEvent) => { const d = drag.current; if (!d) return; if (!e.buttons) { drag.current = null; return } const dx = e.clientX - d.x; if (Math.abs(dx) > 5) moved.current = true; if (moved.current) box.current!.scrollLeft = d.s - dx }
  return <div className="chips"><div ref={box} role="group" aria-label={label} onScroll={edges} onPointerDown={down} onPointerMove={move} onPointerUp={() => { drag.current = null; setTimeout(() => { moved.current = false }) }}>
    <i ref={mark} />{items.map(i => <button key={i.id ?? 'all'} aria-pressed={value === i.id} onClick={() => { if (!moved.current) onPick(i.id !== null && i.id === value ? null : i.id) }}>{i.name}</button>)}
  </div></div>
}
