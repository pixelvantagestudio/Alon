import { c } from '../lib/content'
import { FormEvent, ReactNode, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getSettings, supabase } from '../lib/supabase'
import { isEmail, isHttps } from '../lib/util'
import { label, PARTNER_CATS, SECTIONS } from '../lib/biz'
import { Rich } from '../components/Rich'
import { A } from '../components/Visual'
import { btn, Check, Field, inp, Msg, Note, useGuard } from '../components/ui'
type R = Record<string, any>
function useQ(fn: () => PromiseLike<{ data: any; error: any }>, deps: any[] = []) {
  const [d, setD] = useState<any>(null), [err, setErr] = useState(false)
  useEffect(() => { fn().then(({ data, error }) => { if (error) setErr(true); else setD(data ?? []) }) }, deps) // eslint-disable-line
  return { d, err }
}
const Wrap = ({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) => <div className="mx-auto max-w-3xl px-4 py-16"><h1 className="text-5xl font-extrabold">{title}</h1>{intro && <div className="mt-4 text-mist space-y-3">{intro}</div>}<div className="mt-10">{children}</div></div>
const Notice = ({ children }: { children: ReactNode }) => <p className="border-l-2 border-foam pl-3 text-sand text-sm">{children}</p>
const Item = ({ r }: { r: R }) => <div className="mb-5">{r.image_url && <img src={r.image_url} alt={r.title ?? ''} loading="lazy" className="mb-3 max-h-64 w-auto max-w-full object-contain"/>}{r.title && <h3 className="text-lg font-semibold">{r.title}</h3>}
  {r.body && <Rich className="mt-1 text-mist" text={r.body}/>}{r.link_url && /^(https:\/\/|\/(?!\/))/.test(r.link_url) && <A to={r.link_url} className="inline-block mt-2 text-sm text-foam underline">{r.image_url || !r.body ? 'Download / open' : 'Open link'}</A>}</div>
/** Renders published blocks of a page, grouped by section in the admin-defined order. Empty sections are hidden. `after` injects extra content under a section key. */
function Blocks({ page, blocks, skip = [], after = {} }: { page: string; blocks: R[]; skip?: string[]; after?: Record<string, ReactNode> }) {
  return <>{SECTIONS[page].filter(([k]) => !skip.includes(k)).map(([k, h]) => { const items = blocks.filter(b => b.section === k), extra = after[k]
    return items.length || extra ? <section key={k} id={k} className="mb-10"><h2 className="text-2xl font-bold mb-3">{h}</h2>{items.map(r => <Item key={r.id} r={r}/>)}{extra}</section> : null })}</>
}
const useBlocks = (page: string) => useQ(() => supabase.from('site_blocks').select('*').eq('page', page).order('sort_order').order('created_at'), [page])
const Status = ({ err, loading, empty }: { err: boolean; loading: boolean; empty: boolean }) => err ? <p className="text-red-400" role="alert">Could not load this page right now. Please try again later.</p> : loading ? <p className="text-mist">Loading…</p> : empty ? <p className="text-mist">Content for this page is being prepared.</p> : null
type FD = { k: string; label: string; t?: 'email' | 'area' | 'select' | 'url'; opts?: [string, string][]; req?: boolean; hint?: string }
const opt = (a: string[]): [string, string][] => a.map(x => [x, label(x)])
/** Config-driven public form. Submits through a validated, rate-limited database function (no direct table access). */
function InquiryForm({ id, title, fn, fields, consent, done, guard }: { id: string; title: string; fn: string; fields: FD[]; consent: React.ReactNode; done: string; guard: string }) {
  const init = Object.fromEntries(fields.map(d => [d.k, d.t === 'select' && d.req ? d.opts![0][0] : '']))
  const [f, setF] = useState<R>(init), [ok, setOk] = useState(false), [m, setM] = useState<Note>(null), [busy, setBusy] = useState(false), [c, setC] = useState(false), g = useGuard(guard)
  const submit = async (e: FormEvent) => { e.preventDefault(); setM(null)
    const r = g.check(); if (r === 'bot') return setOk(true); if (r === 'slow') return setM({ t: 'err', s: 'Please wait a few seconds and try again.' })
    for (const d of fields) { const v = f[d.k]; if (d.req && !String(v).trim()) return setM({ t: 'err', s: `${d.label} is required.` })
      if (d.t === 'email' && !isEmail(String(v).trim())) return setM({ t: 'err', s: 'Enter a valid email address.' }); if (d.t === 'url' && v && !isHttps(String(v).trim())) return setM({ t: 'err', s: 'Website must start with https://' }) }
    if (!c) return setM({ t: 'err', s: 'Please confirm your consent to continue.' })
    setBusy(true); const p: R = { consent: true }; fields.forEach(d => { p[d.k] = typeof f[d.k] === 'string' ? f[d.k].trim() : f[d.k] })
    const { error } = await supabase.rpc(fn, { p }); setBusy(false)
    if (error) return setM({ t: 'err', s: error.code === 'P0001' ? error.message : 'Could not send right now. Please check your details and try again.' }); g.mark(); setOk(true) }
  if (ok) return <div id={id} role="status" className="border border-foam/50 p-5"><p className="font-semibold text-sand">Thank you.</p><p className="text-mist mt-1">{done}</p></div>
  return <form id={id} onSubmit={submit} className="border border-mist/30 p-5" noValidate><h2 className="text-2xl font-bold mb-4">{title}</h2>{g.field}
    {fields.map(d => <Field key={d.k} label={d.label + (d.req ? ' *' : '')} hint={d.hint}>{d.t === 'area' ? <textarea className={inp} rows={4} maxLength={4000} value={f[d.k]} onChange={e => setF({ ...f, [d.k]: e.target.value })}/>
        : d.t === 'select' ? <select className={inp} value={f[d.k]} onChange={e => setF({ ...f, [d.k]: e.target.value })}>{!d.req && <option value="">—</option>}{d.opts!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          : <input className={inp} type={d.t === 'email' ? 'email' : 'text'} maxLength={d.t === 'url' ? 300 : 254} value={f[d.k]} onChange={e => setF({ ...f, [d.k]: e.target.value })}/>}</Field>)}
    <Check label={consent} checked={c} onChange={setC}/><button className={btn} disabled={busy}>{busy ? 'Sending…' : 'Send'}</button><Msg m={m}/></form>
}
const CONSENT = <>I agree that PixelVantage Studio™ may store and use these details to reply to this message, as described in the <Link className="underline" to="/privacy">Privacy Policy</Link>.</>
const base: FD[] = [{ k: 'org_name', label: 'Organization', req: true }, { k: 'contact_name', label: 'Contact person' }, { k: 'email', label: 'Email', t: 'email', req: true }, { k: 'phone', label: 'Phone (optional)' }, { k: 'website', label: 'Website (optional, https://…)', t: 'url' }]

function usePublicSettings() {
  const [settings, setSettings] = useState<Record<string, any>>({})
  useEffect(() => { getSettings().then(setSettings) }, [])
  return settings
}

export function Partnerships() {
  const { d, err } = useBlocks('partnerships'), pt = useQ(() => supabase.from('partners').select('id,name,url,description,logo_url,category').order('sort_order'))
  const settings = usePublicSettings()
  const blocks: R[] = d ?? [], p: R[] = pt.d ?? []
  return <Wrap title={c(settings, 'partnerships_page_title')} intro={<Rich text={c(settings, 'partnerships_page_subtitle')}/>}>
    <Status err={err} loading={!d} empty={!!d && !blocks.length && !p.length}/>
    <Blocks page="partnerships" blocks={blocks}/>
    {p.length > 0 && <section className="mb-10"><h2 className="text-2xl font-bold mb-3">Confirmed partners</h2>{PARTNER_CATS.map(c => { const x = p.filter(r => r.category === c); return x.length ? <div key={c} className="mb-6"><h3 className="text-sm uppercase tracking-widest text-mist mb-2">{label(c)}</h3>
      <ul className="grid gap-4 sm:grid-cols-2">{x.map(r => <li key={r.id} className="border border-mist/30 p-4">{r.logo_url && <img src={r.logo_url} alt={r.name} loading="lazy" className="h-12 w-auto max-w-full object-contain mb-2"/>}<p className="font-semibold">{r.name}</p>{r.description && <Rich className="text-sm text-mist mt-1" text={r.description}/>}
        {r.url && isHttps(r.url) && <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-sm text-foam underline">Website</a>}</li>)}</ul></div> : null })}</section>}
    <InquiryForm id="inquire" title="Partnership inquiry" fn="submit_partnership_inquiry" guard="partner" done="Your inquiry has been received. We will reply by email. Sending it does not create a partnership."
      consent={CONSENT} fields={[...base, { k: 'category', label: 'Partner type', t: 'select', req: true, opts: opt(PARTNER_CATS) }, { k: 'message', label: 'How would you like to work together?', t: 'area' }]}/></Wrap>
}
export function Sponsorships() {
  const { d, err } = useBlocks('sponsorships')
  const settings = usePublicSettings()
  const blocks: R[] = d ?? []
  return <Wrap title={c(settings, 'sponsorships_page_title')} intro={<><Rich text={c(settings, 'sponsorships_page_subtitle')}/><Notice>Alon is in development. Audience figures are shown only where published by us; nothing on this page is a guarantee of reach or performance.</Notice></>}>
    <Status err={err} loading={!d} empty={!!d && !blocks.length}/>
    <Blocks page="sponsorships" blocks={blocks}/>
    <InquiryForm id="inquire" title="Sponsorship inquiry" fn="submit_sponsorship_inquiry" guard="sponsor" done="Your inquiry has been received. We will reply by email with next steps. Sending it does not create a sponsorship or any payment obligation."
      consent={CONSENT} fields={[...base, { k: 'interest', label: 'Campaign idea or goals (short)' }, { k: 'message', label: 'Message', t: 'area' }]}/></Wrap>
}