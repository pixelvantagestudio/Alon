import { validHref } from '../lib/content'
import { ReactNode, useRef, useState } from 'react'
import { Rich } from './Rich'
export const inp = 'w-full bg-tide border border-mist/40 px-3 py-2 text-sand placeholder:text-mist/60'
export const btn = 'bg-teal px-4 py-2 font-semibold hover:bg-foam hover:text-tide disabled:opacity-50'
export const btn2 = 'border border-mist/40 px-3 py-1 text-sm hover:border-foam disabled:opacity-40'
export type Note = { t: 'ok' | 'err'; s: string } | null
export const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) =>
  <label className="block mb-4"><span className="block text-sm mb-1">{label}</span>{children}{hint && <span className="block text-xs text-mist mt-1">{hint}</span>}</label>
export const Msg = ({ m }: { m: Note }) => m ? <p role="status" className={`my-3 text-sm ${m.t === 'ok' ? 'text-foam' : 'text-red-400'}`}>{m.s}</p> : null
export const Check = ({ label, checked, onChange }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void }) =>
  <label className="flex items-start gap-2 mb-3 text-sm"><input type="checkbox" className="mt-1" checked={checked} onChange={e => onChange(e.target.checked)}/><span>{label}</span></label>
/** Basic spam guard: hidden honeypot, minimum fill time, per-browser throttle. Server-side limits live in the DB. */
export function useGuard(key: string) {
  const t0 = useRef(Date.now()); const [hp, setHp] = useState('')
  const field = <div aria-hidden="true" style={{ position: 'absolute', left: -9999 }}><label>Website<input tabIndex={-1} autoComplete="off" value={hp} onChange={e => setHp(e.target.value)}/></label></div>
  const check = (): 'ok' | 'bot' | 'slow' => {
    if (hp) return 'bot'
    try { if (Date.now() - Number(localStorage.getItem('g_' + key) ?? 0) < 30000) return 'slow' } catch { /* ignore */ }
    return Date.now() - t0.current < 3000 ? 'slow' : 'ok'
  }
  const mark = () => { try { localStorage.setItem('g_' + key, String(Date.now())) } catch { /* ignore */ } }
  return { field, check, mark }
}

/** Textarea with basic formatting buttons and a preview that uses the same renderer as the public site. Stores plain text. */
export function RichEditor({ value, onChange, rows = 5, placeholder, maxLength = 5000 }: { value: string; onChange: (v: string) => void; rows?: number; placeholder?: string; maxLength?: number }) {
  const ta = useRef<HTMLTextAreaElement>(null), [pv, setPv] = useState(false)
  const edit = (fn: (sel: string, a: number, b: number) => [string, number, number]) => {
    const el = ta.current; if (!el) return; const a = el.selectionStart, b = el.selectionEnd, [txt, s, e] = fn(value.slice(a, b), a, b)
    onChange(value.slice(0, a) + txt + value.slice(b)); setTimeout(() => { el.focus(); el.setSelectionRange(s, e) })
  }
  const wrap = (m: string, ph: string) => edit((sel, a) => [m + (sel || ph) + m, a + m.length, a + m.length + (sel || ph).length])
  const block = (fn: (i: number) => string) => { const el = ta.current; if (!el) return; const a = el.selectionStart, b = el.selectionEnd, st = value.lastIndexOf('\n', a - 1) + 1
    const out = value.slice(st, b).split('\n').map((l, i) => fn(i) + l.replace(/^(#{1,3}\s+|[-•]\s+|\d+[.)]\s+)/, '')).join('\n'); onChange(value.slice(0, st) + out + value.slice(b)); setTimeout(() => { el.focus(); el.setSelectionRange(st, st + out.length) }) }
  const link = () => { const u = prompt('Link address (https://…, /page or mailto:…)'); if (!u) return; if (!validHref(u.trim(), true)) return alert('Link must start with https://, / or mailto:')
    edit((sel, a) => { const x = `[${sel || 'link text'}](${u.trim()})`; return [x, a + 1, a + 1 + (sel || 'link text').length] }) }
  const tb = 'border border-mist/40 px-2 py-1 text-xs hover:border-foam'
  return <div><div className="flex flex-wrap gap-1 mb-1" role="toolbar" aria-label="Formatting">
    <button type="button" className={tb} disabled={pv} onClick={() => wrap('**', 'bold text')}><b>B</b></button><button type="button" className={tb} disabled={pv} onClick={() => wrap('*', 'italic text')}><i>I</i></button><button type="button" className={tb} disabled={pv} onClick={() => wrap('__', 'underlined text')}><u>U</u></button>
    <button type="button" className={tb} disabled={pv} onClick={() => block(() => '## ')}>Heading</button><button type="button" className={tb} disabled={pv} onClick={() => block(() => '')}>Paragraph</button><button type="button" className={tb} disabled={pv} onClick={() => block(() => '- ')}>• List</button>
    <button type="button" className={tb} disabled={pv} onClick={() => block(i => `${i + 1}. `)}>1. List</button><button type="button" className={tb} disabled={pv} onClick={link}>Link</button>
    <button type="button" className={tb + ' ml-auto'} onClick={() => setPv(!pv)}>{pv ? 'Edit' : 'Preview'}</button></div>
    {pv ? <div className="border border-mist/40 bg-tide p-3 text-mist min-h-[6rem]">{(value.trim() || placeholder) ? <Rich text={value.trim() || placeholder}/> : <p className="text-mist/60">Nothing to preview (public site will use its default).</p>}</div>
      : <textarea ref={ta} className={inp} rows={rows} maxLength={maxLength} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)}/>}</div>
}
