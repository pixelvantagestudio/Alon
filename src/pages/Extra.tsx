import { manilaToday } from '../lib/legal'
import EffectiveDate from '../components/EffectiveDate'
import { c } from '../lib/content'
import { ReactNode, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getSettings, supabase } from '../lib/supabase'
import { Rich } from '../components/Rich'
// Shared loader for simple public lists: loading / error / empty states.
function useList(table: string, order: string, asc = true) {
  const [rows, setRows] = useState<any[] | null>(null), [err, setErr] = useState(false)
  useEffect(() => { supabase.from(table).select('*').eq('status', 'published').or(`effective_on.is.null,effective_on.lte.${manilaToday()}`).order(order, { ascending: asc }).then(({ data, error }) => { if (error) setErr(true); else setRows(data ?? []) }) }, [table, order, asc])
  return { rows, err }
}
const Wrap = ({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) => <div className="mx-auto max-w-3xl px-4 py-16"><h1 className="text-5xl font-extrabold">{title}</h1>{intro && <div className="mt-4 text-mist">{intro}</div>}<div className="mt-10">{children}</div></div>
const State = ({ rows, err, empty }: { rows: any[] | null; err: boolean; empty: string }) => err ? <p className="text-red-400" role="alert">Could not load this page right now. Please try again later.</p> : !rows ? <p className="text-mist">Loading…</p> : !rows.length ? <p className="text-mist">{empty}</p> : null
export function Faq() {
  const { rows, err } = useList('faq_items', 'sort_order')
  const groups: [string, string][] = [['listeners', 'Listeners'], ['artists', 'Artists'], ['fundraising', 'Fundraising'], ['general', 'General']]
  const [settings, setSettings] = useState<Record<string, any>>({})
  useEffect(() => { getSettings().then(setSettings) }, [])
  return <Wrap title={c(settings, 'faq_page_title')} intro={<Rich text={c(settings, 'faq_page_subtitle')}/>}>
    <EffectiveDate value={settings.faq_effective_on}/>
    <State rows={rows} err={err} empty="Answers are coming soon."/>
    {groups.map(([k, label]) => { const items = (rows ?? []).filter(r => r.category === k); return items.length ? <section key={k} className="mb-10"><h2 className="text-2xl font-bold mb-3">{label}</h2>
      {items.map(r => <details key={r.id} className="border-t border-mist/25 py-3"><summary className="cursor-pointer font-semibold">{r.question}</summary><EffectiveDate value={r.effective_on}/><Rich className="mt-3 text-mist" text={r.answer}/></details>)}</section> : null })}</Wrap>
}
export function NotFound() {
  return <div className="mx-auto max-w-xl px-4 py-24 text-center"><p className="font-sora font-extrabold text-8xl text-foam">404</p><h1 className="mt-4 text-4xl font-extrabold">This wave didn't land.</h1>
    <p className="mt-4 text-mist">The page you're looking for doesn't exist or has moved.</p>
    <div className="mt-8 flex justify-center gap-3"><Link to="/" className="bg-teal px-6 py-3 font-semibold hover:bg-foam hover:text-tide">Back to homepage</Link><Link to="/faq" className="border border-mist/40 px-6 py-3 hover:border-foam">Read the FAQ</Link></div></div>
}
