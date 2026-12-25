// Printable QR signs: open /?posters and print. Each code opens the map at that spot.
import { useEffect, useState } from 'react'
import QR from 'qrcode'
import app from '../data/app.json'
import { places } from '../lib/geo'
const list = places.filter(p => p.confirmed !== false && (p.cat === 'gate' || p.no)).sort((a, b) => (a.no ?? 0) - (b.no ?? 0))
export default function Posters() {
  const [codes, set] = useState<Record<string, string>>({})
  useEffect(() => { Promise.all(list.map(async p => [p.id, await QR.toDataURL(`${location.origin}${location.pathname}?from=${p.id}`, { width: 900, margin: 1, errorCorrectionLevel: 'Q', color: { dark: '#16211d', light: '#ffffff' } })])).then(e => set(Object.fromEntries(e))) }, [])
  return <div className="posters"><div className="noprint"><h1>QR signs</h1><p>These codes use the address you are on now: <b>{location.origin}</b>. Print them from the live website.</p><button className="btn primary" onClick={() => print()}>Print signs</button></div>
    {list.map(p => <section key={p.id}><small>{app.university} · {app.event.name}</small><h2>{p.no ? <i>{p.no}</i> : null}{p.name[0]}</h2><h3>{p.name[1]}</h3>{codes[p.id] && <img src={codes[p.id]} alt={`QR code for ${p.name[0]}`} />}<p>Scan to find your way<br />रास्ता खोजने के लिए स्कैन करें · मार्ग शोधण्यासाठी स्कॅन करा</p></section>)}</div>
}
