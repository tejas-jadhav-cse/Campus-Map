import { ArrowUpRight } from 'lucide-react'
import app from '../data/app.json'

/** "Created by …": one tap opens the portfolio. Text and link come from "credit" in app.json. */
export default function Credit({ onHold }: { onHold?: (over: boolean) => void }) {
  const c = app.credit
  return <a className="by" href={c.url} target="_blank" rel="noopener" onPointerEnter={e => { if (e.pointerType === 'mouse') onHold?.(true) }} onPointerLeave={() => onHold?.(false)} onFocus={() => onHold?.(true)} onBlur={() => onHold?.(false)}>
    <span>{c.text}</span> <b>{c.name}</b><ArrowUpRight size={16} aria-hidden="true" />
  </a>
}
