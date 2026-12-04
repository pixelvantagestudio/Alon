import { percentOf, pesos } from '../lib/fundraising'
import { c } from '../lib/content'
import { Img } from '../components/Visual'
import { useEffect, useState } from 'react'
import { Rich } from '../components/Rich'
import { getSettings, supabase } from '../lib/supabase'
import { DEFAULT_PAYPAL_URL, PAYPAL_RE } from '../lib/util'
export default function Support() {
  const [s, setS] = useState<Record<string, any> | null>(null), [camps, setCamps] = useState<any[] | null>(null), [err, setErr] = useState(false)
  useEffect(() => { getSettings().then(setS); supabase.rpc('campaigns_public').then(({ data, error }) => { if (error) setErr(true); setCamps(Array.isArray(data) ? data : []) }) }, [])
  if (!s || !camps) return <p className="p-8 text-mist">Loading…</p>
  if (s.support_enabled === false) return <p className="mx-auto max-w-3xl p-8 text-mist">Fundraising is not open right now.</p>
  const pay = typeof s.support_paypal_url === 'string' && PAYPAL_RE.test(s.support_paypal_url) ? s.support_paypal_url : DEFAULT_PAYPAL_URL
  const fmtP = pesos
  const cls = 'inline-block bg-teal px-6 py-3 font-semibold hover:bg-foam hover:text-tide'
  return <div className="mx-auto max-w-3xl px-4 py-16">
    <h1 className="text-5xl font-extrabold">{c(s, 'support_headline')}</h1>
    {s.support_subtitle && <p className="mt-3 text-xl text-mist">{c(s, 'support_subtitle')}</p>}
    {s.img_support && <Img s={s} slot="support" icon="disc" className="mt-5 aspect-video"/>}
    <Rich className="mt-5 text-mist" text={c(s, 'support_description')}/>
    <p className="mt-4 text-sm text-mist">Contributions are voluntary and one-time. They are separate from the future ₱49/month Alon Supporter plan and are not tax-deductible charitable donations. Payments are handled by PayPal; Alon never sees your card details. Contributions are counted only after we verify them manually.</p>
    <div className="mt-6 border border-mist/30 p-4 text-sm text-mist"><p className="text-sand font-semibold mb-1">How to choose your campaign</p>
      <p>All campaigns use the same PayPal link, so PayPal can't tell which campaign you meant. Please write the campaign title or its reference code (shown on each campaign) in the PayPal note, or <a href="/contact" className="text-sand underline">message us</a> with your transaction ID and the campaign. We verify each payment by hand and assign it to the campaign you name. Payments are never assigned automatically, and any payment without a clear campaign stays unassigned until confirmed.</p></div>
    <Rich className="mt-4 text-mist" text={c(s, 'support_campaign_instructions')}/>
    {err && <p className="mt-8 text-red-400" role="alert">Campaigns could not be loaded right now.</p>}
    {!err && !camps.length && <p className="mt-8 text-mist">There are no active campaigns right now. Check back soon.</p>}
    {camps.map(c => { const pct = Math.min(100, percentOf(c.gross ?? c.verified, c.target))
      return <article key={c.id} className="mt-8 border border-mist/30 p-4">{c.cover_url && <img src={c.cover_url} alt="" loading="lazy" className="mb-4 w-full max-h-64 object-cover"/>}
        <h2 className="text-2xl font-semibold">{c.title}</h2><p className="text-xs text-mist mt-1"><span className="border border-mist/50 px-2 py-0.5 uppercase tracking-widest mr-2">{c.status ?? 'Active'}</span>Reference code: ALON-{String(c.id).slice(0, 6).toUpperCase()}</p>
        {(c.starts_on || c.ends_on) && <p className="mt-2 text-sm text-mist">{c.starts_on && <>From <time dateTime={c.starts_on}>{c.starts_on}</time>{' '}</>}{c.ends_on && <>through <time dateTime={c.ends_on}>{c.ends_on}</time></>} · Philippine time</p>}
        {c.description && <Rich className="mt-2 text-mist" text={c.description}/>}
        {c.target > 0 && <div className="mt-4 h-2 bg-mist/20" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><div className="h-2 bg-foam" style={{ width: `${pct}%` }}/></div>}
        <dl className="mt-4 grid grid-cols-2 gap-2 text-sm"><dt className="text-mist">Funding target</dt><dd>{fmtP(c.target)}</dd><dt className="text-mist">Verified contributions (gross)</dt><dd>{fmtP(c.gross ?? c.verified)}{c.target > 0 ? ` · ${Math.round(percentOf(c.gross ?? c.verified, c.target))}% of target` : ''}</dd>
          <dt className="text-mist">Processing fees</dt><dd>{fmtP(c.fees)}</dd><dt className="text-mist">Net contributions</dt><dd>{fmtP(c.net ?? Number(c.verified) - Number(c.fees))}</dd><dt className="text-mist">Expenses paid</dt><dd>{fmtP(c.expenses)}</dd><dt className="text-mist">Remaining funds</dt><dd className={`font-semibold ${Number(c.remaining) < 0 ? 'text-red-400' : 'text-sand'}`}>{fmtP(c.remaining)}</dd></dl>
        {c.budget.length > 0 && <table className="mt-4 w-full text-sm text-left"><thead className="text-mist"><tr><th className="py-1">Budget</th><th>Planned</th><th>Spent</th></tr></thead><tbody>{c.budget.map((b: any, i: number) => <tr key={i} className="border-t border-mist/20"><td className="py-1">{b.category}<Rich text={b.description} className="text-xs text-mist"/></td><td>{fmtP(b.planned)}{c.target > 0 && ` · ${percentOf(b.planned, c.target).toFixed(1)}%`}</td><td>{fmtP(b.spent)}</td></tr>)}{Number(c.expenses) - c.budget.reduce((a: number, b: any) => a + Number(b.spent), 0) > 0.004 && <tr className="border-t border-mist/20"><td className="py-1">Other / uncategorized</td><td>—</td><td>{fmtP(Number(c.expenses) - c.budget.reduce((a: number, b: any) => a + Number(b.spent), 0))}</td></tr>}</tbody></table>}
        <a href={pay} target="_blank" rel="noopener noreferrer" className={cls + ' mt-4'}>{c(s, 'support_button_label')}</a>
        <p className="mt-2 text-xs text-mist">Include “{c.title}” or ALON-{String(c.id).slice(0, 6).toUpperCase()} in your PayPal note.</p></article> })}
  </div>
}
