import { useEffect, useRef } from 'react'

/** Our own scroll bar: no track, only a rounded lime thumb. Browsers style theirs differently (iPhone not at all),
    so the built-in one is hidden and this one is drawn over whatever is scrolling. The space it keeps free at the
    top and bottom is the scroll-padding of that element. With a mouse it can be dragged. */
export default function Thumb() {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current!; let box: HTMLElement | null = null, id = 0, held = false, room = 1, from = 0, at = 0, a = 0, h = 0, top = 0, bottom = 0
    const hide = () => { if (!held) el.classList.remove('on') }
    const place = () => { if (box) el.style.transform = `translate3d(0,${a + top + (h - top - bottom - el.offsetHeight) * Math.min(1, Math.max(0, box.scrollTop / room))}px,0)` }
    const show = (b: HTMLElement) => {
      room = b.scrollHeight - b.clientHeight; if (room < 8) return
      if (b !== box || !el.classList.contains('on')) { // measured once per scroll, not on every frame
        const r = b.getBoundingClientRect(), s = getComputedStyle(b); if (!/auto|scroll/.test(s.overflowY)) return
        box = b; a = r.top; h = r.height; top = parseFloat(s.scrollPaddingTop) || 10; bottom = parseFloat(s.scrollPaddingBottom) || 10
        el.style.left = r.right - 14 + 'px'; el.style.height = Math.max(40, (h - top - bottom) * h / b.scrollHeight) + 'px'
      }
      place(); el.classList.add('on'); clearTimeout(id); id = window.setTimeout(hide, 900)
    }
    const scroll = (e: Event) => { if (e.target instanceof HTMLElement && !e.target.closest('[inert]')) show(e.target) }
    const over = (e: PointerEvent) => { if (e.pointerType !== 'mouse' || held) return; let b = e.target as HTMLElement | null; if (b === el) { clearTimeout(id); return } b = b?.closest?.<HTMLElement>('.page,.res,.body,.plist,.welcome') ?? null; if (b) show(b) }
    const down = (e: PointerEvent) => { if (!box) return; held = true; from = e.clientY; at = box.scrollTop; el.setPointerCapture(e.pointerId); e.preventDefault() }
    const move = (e: PointerEvent) => { if (held && box) box.scrollTop = at + (e.clientY - from) * room / Math.max(1, h - top - bottom - el.offsetHeight) }
    const up = (e: PointerEvent) => { if (held && e.type === 'pointerleave') return; held = false; clearTimeout(id); id = window.setTimeout(hide, 900) }
    document.addEventListener('scroll', scroll, { capture: true, passive: true }); document.addEventListener('pointerover', over)
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up)
    return () => { clearTimeout(id); document.removeEventListener('scroll', scroll, true); document.removeEventListener('pointerover', over) }
  }, [])
  return <i ref={ref} className="thumb" aria-hidden="true" />
}
