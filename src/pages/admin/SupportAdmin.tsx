import { useCallback, useEffect, useState } from 'react'
import { log, supabase } from '../../lib/supabase'
import { CURRENCIES, downloadCsv } from '../../lib/util'
import { btn, btn2, Field, inp, Msg, Note } from '../../components/ui'
import CampaignsAdmin from './CampaignsAdmin'
type C = { id: string; amount: number; fee: number; currency: string; contributor_name: string | null; contributor_email: string | null; public_display_consent: boolean
  paypal_reference: string | null; campaign_id: string | null; status: string; is_duplicate: boolean; notes: string | null; received_at: string }
const STATUSES = ['pending', 'verified', 'rejected', 'refunded']
const blank = { amount: '', fee: '0', currency: 'PHP', name: '', email: '', ref: '', notes: '', date: new Date().toISOString().slice(0, 10), consent: false, status: 'pending', campaign: '' }
const R = (n: any) => `₱${Number(n ?? 0).toLocaleString()}`
const norm = (s: string | null) => (s ?? '').replace(/\s/g, '').toUpperCase()
export default function SupportAdmin() {
  const [camps, setCamps] = useState<any[]>([]), [rows, setRows] = useState<C[]>([]), [f, setF] = useState(blank), [m2, setM2] = useState<Note>(null), [tot, setTot] = useState<any[]>([])
  const [cf, setCf] = useState('all'), [cq, setCq] = useState(''), [fc, setFc] = useState('all'), [from, setFrom] = useState(''), [to, setTo] = useState('')
  const load = useCallback(async () => { const { data } = await supabase.from('contributions').select('*').order('received_at', { ascending: false }).limit(3000); setRows((data as C[]) ?? [])
    const c = await supabase.from('campaigns').select('id,title,target,active,archived').order('created_at', { ascending: false }); setCamps(c.data ?? [])
    const t = await supabase.rpc('admin_campaign_totals', { p_from: from || null, p_to: to || null }); setTot(t.data ?? []) }, [from, to])
  useEffect(() => { load() }, [load])
  const ct = (id: string | null) => camps.find(c => c.id === id)?.title ?? 'Unassigned'
  const add = async () => {
    const amount = Number(f.amount), fee = Number(f.fee || 0), ref = f.ref.trim()
    if (!(amount > 0) || amount > 1e8) return setM2({ t: 'err', s: 'Enter a valid amount.' }); if (!(fee >= 0) || fee > amount) return setM2({ t: 'err', s: 'Fee must be between 0 and the amount.' })
    if (f.campaign && f.currency !== 'PHP') return setM2({ t: 'err', s: 'Campaign contributions must be in PHP.' })
    if (ref && rows.some(r => !r.is_duplicate && norm(r.paypal_reference) === norm(ref))) return setM2({ t: 'err', s: 'A contribution with this PayPal transaction ID already exists.' })
    const { error } = await supabase.from('contributions').insert({ amount, fee, currency: f.currency, contributor_name: f.name || null, contributor_email: f.email || null, paypal_reference: ref || null,
      notes: f.notes || null, received_at: f.date, public_display_consent: f.consent, status: f.status, campaign_id: f.campaign || null })
    if (error) return setM2({ t: 'err', s: error.code === '23505' ? 'Duplicate PayPal transaction ID.' : error.message }); log('contribution recorded', { amount, currency: f.currency }); setF(blank); setM2({ t: 'ok', s: 'Recorded.' }); load()
  }
  // Status/campaign/duplicate-flag changes are written to the activity log by database triggers.
  const setStatus = async (r: C, status: string) => { if (status === r.status) return
    if ((status === 'refunded' || status === 'rejected') && !confirm(`Mark this contribution ${status}? It will no longer count toward funding totals.`)) return
    const { error } = await supabase.from('contributions').update({ status }).eq('id', r.id); if (error) return setM2({ t: 'err', s: error.message }); setM2({ t: 'ok', s: `Marked ${status}.` }); load() }
  const assign = async (r: C, id: string) => { const to2 = id || null; if (to2 === r.campaign_id) return
    if (to2 && r.currency !== 'PHP') return setM2({ t: 'err', s: 'Only PHP contributions can be assigned to a campaign.' })
    if (!confirm(`Change attribution from "${ct(r.campaign_id)}" to "${ct(to2)}"? This is logged.`)) return
    const { error } = await supabase.from('contributions').update({ campaign_id: to2 }).eq('id', r.id); if (error) return setM2({ t: 'err', s: error.message }); setM2({ t: 'ok', s: 'Attribution updated.' }); load() }
  const unflag = async (r: C) => { if (!confirm('Clear the duplicate flag? It will count toward totals again if verified. Only do this if the transaction ID is genuinely different.')) return
    const { error } = await supabase.from('contributions').update({ is_duplicate: false }).eq('id', r.id); setM2(error ? { t: 'err', s: error.code === '23505' ? 'Another contribution already uses this transaction ID.' : error.message } : { t: 'ok', s: 'Flag cleared.' }); load() }
  const del = async (r: C) => { if (!confirm('Delete this record? Financial records should normally be kept (use Rejected or Refunded instead).')) return; await supabase.from('contributions').delete().eq('id', r.id); load() }
  const inRange = (d: string) => (!from || d >= from) && (!to || d <= to)
  const shown = rows.filter(r => (fc === 'all' || (fc === 'none' ? !r.campaign_id : r.campaign_id === fc)) && inRange(r.received_at) &&
    (cf === 'all' || (cf === 'duplicates' ? r.is_duplicate : cf === 'unassigned' ? !r.campaign_id : r.status === cf)) &&
    (!cq || ((r.contributor_name ?? '') + (r.paypal_reference ?? '') + (r.contributor_email ?? '')).toLowerCase().includes(cq.toLowerCase())))
  const vt = shown.filter(r => r.status === 'verified' && !r.is_duplicate).reduce<Record<string, number[]>>((a, r) => { const t = a[r.currency] ?? [0, 0]; t[0] += +r.amount; t[1] += +r.fee; a[r.currency] = t; return a }, {})
  const dups = rows.filter(r => r.is_duplicate).length, pend = rows.filter(r => r.status === 'pending' && !r.is_duplicate).length
  const tr = tot.filter(t => fc === 'all' || t.campaign_id === fc), sum = (k: string) => tr.reduce((a, t) => a + Number(t[k]), 0)
  const campCsv = async (c: any) => { const [a, b] = await Promise.all([supabase.from('contributions').select('*').eq('campaign_id', c.id), supabase.from('campaign_expenses').select('*, campaign_budget_items(category)').eq('campaign_id', c.id)])
    if (a.error || b.error) return setM2({ t: 'err', s: (a.error ?? b.error)!.message })
    const out = [...(a.data ?? []).filter((r: any) => inRange(r.received_at)).map((r: any) => ({ type: 'contribution', date: r.received_at, status: r.status + (r.is_duplicate ? ' (duplicate, excluded)' : ''), amount: r.amount, fee: r.fee, category: '', reference: r.paypal_reference, description: r.contributor_name, receipt: '' })),
      ...(b.data ?? []).filter((r: any) => inRange(r.paid_at)).map((r: any) => ({ type: 'expense', date: r.paid_at, status: 'paid', amount: r.amount, fee: '', category: r.campaign_budget_items?.category ?? '', reference: '', description: r.description, receipt: r.receipt_ref }))].sort((x, y) => x.date.localeCompare(y.date))
    if (!out.length) return setM2({ t: 'err', s: 'No records in this range.' }); downloadCsv(`campaign-${c.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`, out); log('campaign records exported', { id: c.id, title: c.title }) }
  return <div className="max-w-4xl"><h1 className="text-3xl font-bold mb-2">Fundraising</h1>
    <p className="text-sm text-mist mb-4">Campaigns share one PayPal link. Only <b>verified</b> contributions count (not pending, rejected, refunded or flagged duplicates), and only toward a campaign once you assign them. Gross − fees = net; net − paid expenses = remaining (shown even if negative).</p>
    <div className="flex flex-wrap gap-3 mb-4 items-end"><label className="text-xs text-mist">Campaign<select className={inp + ' !w-48'} value={fc} onChange={e => setFc(e.target.value)}><option value="all">All campaigns</option><option value="none">Unassigned</option>{camps.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
      <label className="text-xs text-mist">From<input className={inp + ' !w-auto'} type="date" value={from} onChange={e => setFrom(e.target.value)}/></label><label className="text-xs text-mist">To<input className={inp + ' !w-auto'} type="date" value={to} onChange={e => setTo(e.target.value)}/></label>
      {(from || to || fc !== 'all') && <button className={btn2} onClick={() => { setFrom(''); setTo(''); setFc('all') }}>Clear filters</button>}</div>
    <section className="border border-mist/30 p-4 mb-8"><h2 className="font-semibold mb-3">Financial summary (campaigns, PHP)</h2>
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4 mb-3">{[['Verified (gross)', R(sum('gross'))], ['Processing fees', R(sum('fees'))], ['Net contributions', R(sum('net'))], ['Paid expenses', R(sum('expenses'))], ['Remaining funds', R(sum('remaining'))], ['Pending verification', pend],
        ['Campaigns', `${camps.filter(c => c.active && !c.archived).length} active · ${camps.filter(c => !c.active && !c.archived).length} inactive · ${camps.filter(c => c.archived).length} archived`]].map(([k, v]) =>
        <div key={String(k)} className="border border-mist/20 p-3"><p className="text-xs text-mist">{k}</p><p className={`font-bold break-words ${k === 'Remaining funds' && sum('remaining') < 0 ? 'text-red-400' : ''}`}>{v}</p></div>)}</div>
      {dups > 0 && <p className="text-sm text-yellow-300 mb-3" role="status">{dups} historical duplicate contribution(s) are flagged and excluded from totals. They are kept; review them below (filter “duplicates”).</p>}
      <div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead className="text-mist"><tr><th className="py-1">Campaign</th><th>Gross</th><th>Fees</th><th>Net</th><th>Expenses</th><th>Remaining</th><th>Pending</th><th/></tr></thead>
        <tbody>{tr.map(t => { const c = camps.find(x => x.id === t.campaign_id); return c ? <tr key={t.campaign_id} className="border-t border-mist/20"><td className="py-1">{c.title}{c.archived ? ' (archived)' : !c.active ? ' (inactive)' : ''}</td><td>{R(t.gross)}</td><td>{R(t.fees)}</td><td>{R(t.net)}</td><td>{R(t.expenses)}</td>
          <td className={Number(t.remaining) < 0 ? 'text-red-400' : ''}>{R(t.remaining)}</td><td>{t.pending}</td><td><button className={btn2} onClick={() => campCsv(c)}>CSV</button></td></tr> : null })}</tbody></table>
        {!tr.length && <p className="text-mist mt-2">No campaigns.</p>}</div></section>
    <CampaignsAdmin/>
    <section className="border border-mist/30 p-4"><div className="flex items-center gap-3 mb-3"><h2 className="font-semibold mr-auto">Contributions</h2>
      <button className={btn2} onClick={() => downloadCsv('contributions', shown.map(r => ({ date: r.received_at, amount: r.amount, fee: r.fee, net: (r.amount - r.fee).toFixed(2), currency: r.currency, campaign: ct(r.campaign_id), status: r.status, duplicate_excluded: r.is_duplicate, name: r.contributor_name,
        email: r.contributor_email, reference: r.paypal_reference, public_ok: r.public_display_consent, notes: r.notes })))}>Export CSV (filtered)</button></div>
      <p className="text-sm text-mist mb-4">Verified in view: {Object.entries(vt).map(([c, [a, fee]]) => `${a.toLocaleString()} ${c} gross, ${fee.toLocaleString()} fees, ${(a - fee).toLocaleString()} net`).join(' · ') || 'none'}</p>
      <div className="grid sm:grid-cols-3 gap-3 mb-2"><Field label="Amount"><input className={inp} inputMode="decimal" value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })}/></Field>
        <Field label="PayPal fee"><input className={inp} inputMode="decimal" value={f.fee} onChange={e => setF({ ...f, fee: e.target.value })}/></Field>
        <Field label="Currency"><select className={inp} value={f.currency} onChange={e => setF({ ...f, currency: e.target.value })}>{CURRENCIES.map(c => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Campaign"><select className={inp} value={f.campaign} onChange={e => setF({ ...f, campaign: e.target.value })}><option value="">Unassigned</option>{camps.map(c => <option key={c.id} value={c.id}>{c.title}{c.archived ? ' (archived)' : ''}</option>)}</select></Field>
        <Field label="Status" hint="Verify only after matching it in your PayPal account."><select className={inp} value={f.status} onChange={e => setF({ ...f, status: e.target.value })}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Date received"><input className={inp} type="date" value={f.date} onChange={e => setF({ ...f, date: e.target.value })}/></Field>
        <Field label="Name"><input className={inp} value={f.name} onChange={e => setF({ ...f, name: e.target.value })}/></Field>
        <Field label="Email"><input className={inp} type="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })}/></Field>
        <Field label="PayPal transaction ID"><input className={inp} value={f.ref} onChange={e => setF({ ...f, ref: e.target.value })}/></Field>
        <div className="sm:col-span-2"><Field label="Notes"><input className={inp} value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })}/></Field></div>
        <label className="flex items-center gap-2 text-sm self-center"><input type="checkbox" checked={f.consent} onChange={e => setF({ ...f, consent: e.target.checked })}/>Agreed to public display</label></div>
      <button className={btn} onClick={add}>Record contribution</button><Msg m={m2}/>
      <div className="flex flex-wrap gap-3 mt-6"><input className={inp + ' !w-56'} placeholder="Search name, email, reference" value={cq} onChange={e => setCq(e.target.value)}/>
        <select className={inp + ' !w-auto'} aria-label="Payment status" value={cf} onChange={e => setCf(e.target.value)}><option value="all">All statuses</option>{STATUSES.map(s => <option key={s}>{s}</option>)}<option value="unassigned">unassigned</option><option value="duplicates">duplicates</option></select></div>
      <div className="overflow-x-auto mt-3"><table className="w-full text-sm text-left"><thead className="text-mist"><tr><th className="py-2">Date</th><th>Amount</th><th>Fee</th><th>From</th><th>Campaign</th><th>Status</th><th/></tr></thead>
        <tbody>{shown.map(r => <tr key={r.id} className={`border-t border-mist/20 ${r.is_duplicate ? 'opacity-60' : ''}`}><td className="py-2">{r.received_at}</td><td>{r.amount} {r.currency}</td><td>{r.fee}</td><td>{r.contributor_name ?? '—'}</td>
          <td><select className={inp + ' !py-1 !w-40'} aria-label="Campaign" value={r.campaign_id ?? ''} onChange={e => assign(r, e.target.value)}><option value="">Unassigned</option>{camps.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select></td>
          <td><select className={inp + ' !py-1 !w-28'} aria-label="Status" value={r.status} onChange={e => setStatus(r, e.target.value)}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>{r.is_duplicate && <span className="block text-xs text-yellow-300">duplicate · excluded</span>}</td>
          <td className="whitespace-nowrap">{r.is_duplicate && <button className={btn2} onClick={() => unflag(r)}>Unflag</button>} <button className={btn2} onClick={() => del(r)}>Delete</button></td></tr>)}</tbody></table>
        {!shown.length && <p className="text-mist mt-2">No contributions to show.</p>}</div></section></div>
}
