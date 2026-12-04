import { ReactNode, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Disc3, Headphones, Mic2, Music2, Radio } from 'lucide-react'
import { safeHref } from '../lib/content'
export function Reveal({ children, className = '', d = 0 }: { children: ReactNode; className?: string; d?: 0 | 1 | 2 | 3 }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current; if (!el) return
    if (!('IntersectionObserver' in window)) { el.classList.add('in'); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('in'); io.disconnect() } }, { threshold: 0.12 })
    io.observe(el); return () => io.disconnect()
  }, [])
  return <div ref={ref} className={`reveal ${d ? 'd' + d : ''} ${className}`}>{children}</div>
}
const wave = (amp: number, len: number, w: number) => { let p = `M0 ${amp + 4}`; for (let x = 0; x <= w; x += 10) p += ` L${x} ${amp + 4 + Math.sin((x / len) * Math.PI * 2) * amp}`; return p }
export function Waves({ className = '' }: { className?: string }) {
  return <div className={`pointer-events-none overflow-hidden ${className}`} aria-hidden="true">
    <svg className="wave-drift w-[200%] h-24" viewBox="0 0 2400 80" preserveAspectRatio="none" fill="none">
      <path d={wave(14, 300, 2400)} stroke="#6ADBC3" strokeOpacity=".35"/><path d={wave(10, 180, 2400)} stroke="#16877D" strokeOpacity=".6" transform="translate(0 14)"/>
      <path d={wave(6, 120, 2400)} stroke="#829CA4" strokeOpacity=".3" transform="translate(0 26)"/></svg></div>
}
export const Eq = ({ n = 5 }: { n?: number }) => <div className="eq flex items-end gap-[3px] h-4" aria-hidden="true">{Array.from({ length: n }, (_, i) => <span key={i} style={{ height: 16, animationDelay: `${i * 0.17}s` }}/>)}</div>
const ICONS = { mic: Mic2, music: Music2, phones: Headphones, radio: Radio, disc: Disc3 }
/** Configurable photo slot. With no image set it renders an abstract placeholder (never a fake photo). */
export function Img({ s, slot, icon = 'music', className = '' }: { s: Record<string, any>; slot: string; icon?: keyof typeof ICONS; className?: string }) {
  const url: string = s['img_' + slot] ?? '', [bad, setBad] = useState(false), Icon = ICONS[icon]
  const alt: string = s['img_' + slot + '_alt'] ?? '', credit: string = s['img_' + slot + '_credit'] ?? ''
  if (url.startsWith('https://') && !bad) return <figure className={`relative overflow-hidden ${className}`}>
    <img src={url} alt={alt} loading="lazy" decoding="async" onError={() => setBad(true)} className="h-full w-full object-cover"/>
    <div className="absolute inset-0 bg-gradient-to-t from-tide/70 via-transparent to-transparent"/>
    {credit && <figcaption className="absolute bottom-2 left-3 text-[10px] text-sand/70">{credit}</figcaption>}</figure>
  return <div aria-hidden="true" className={`relative overflow-hidden bg-gradient-to-br from-teal/50 via-tide to-tide ${className}`}>
    <div className="absolute inset-0 grain"/><div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-foam/20 blur-3xl"/>
    <Waves className="absolute bottom-0 left-0 right-0 opacity-80"/><Icon className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-foam/40" size={72} strokeWidth={1}/></div>
}
export function A({ to, className, children }: { to: string; className?: string; children: ReactNode }) {
  const h = safeHref(to)
  return h.startsWith('/') ? <Link to={h} className={className}>{children}</Link> : <a href={h} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
}
