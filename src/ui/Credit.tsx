import { useEffect, useRef, useState, type PointerEvent } from 'react'
import app from '../data/app.json'

/** "Created by …" with the small tilted card. Name and link come from "credit" in app.json. */
export default function Credit({ onHold }: { onHold?: (open: boolean) => void }) {
  const a = useRef<HTMLAnchorElement>(null), touch = useRef(false), [open, set] = useState(false), c = app.credit
  const show = (v: boolean) => { set(v); onHold?.(v) }
  useEffect(() => { if (!open) return; const f = (e: Event) => { if (!a.current?.contains(e.target as Node)) show(false) }; addEventListener('pointerdown', f); return () => removeEventListener('pointerdown', f) }, [open])
  const follow = (e: PointerEvent) => { const el = a.current!, r = el.getBoundingClientRect(), s = el.style, x = e.clientX - r.left; s.setProperty('--x', x + 'px'); s.setProperty('--y', e.clientY - r.top + 'px'); s.setProperty('--t', ((x / r.width - .5) * 14).toFixed(1) + 'deg') }
  return <span className="by">{c.text} <a ref={a} href={c.url} target="_blank" rel="noopener noreferrer" className={open ? 'on' : ''} aria-label={`${c.name}: ${c.hint}`}
    onPointerEnter={e => { if (e.pointerType !== 'touch') { follow(e); show(true) } }} onPointerMove={follow} onPointerLeave={e => { if (e.pointerType !== 'touch') show(false) }}
    onPointerDown={e => { touch.current = e.pointerType === 'touch' }} onFocus={() => { if (a.current?.matches(':focus-visible')) show(true) }} onBlur={() => show(false)}
    onClick={e => { if (touch.current && !open) { e.preventDefault(); show(true) } /* a finger cannot hover: first tap shows the card, second opens it */ }}>
    {c.name}
    <span className="cv" aria-hidden="true"><i /><b>{c.person}</b><small>{c.card}</small><u /><u /><u /><u /><u /></span><span className="tip" aria-hidden="true">{c.hint}</span>
  </a></span>
}
