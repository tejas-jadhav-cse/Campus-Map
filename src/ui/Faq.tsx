import { useId, useState } from 'react'
import { Plus } from 'lucide-react'

/** Questions that open and close smoothly, one at a time */
export default function Faq({ items }: { items: { q: string; a: string }[] }) {
  const [open, set] = useState<number | null>(null), id = useId()
  return <div className="faq">{items.map((f, i) => <div key={i} className={open === i ? 'on' : ''}>
    <h3><button aria-expanded={open === i} aria-controls={`${id}${i}`} onClick={() => set(open === i ? null : i)}>{f.q}<span><Plus size={18} /></span></button></h3>
    <div className="ans" id={`${id}${i}`} inert={open !== i}><div><p>{f.a}</p></div></div>
  </div>)}</div>
}
