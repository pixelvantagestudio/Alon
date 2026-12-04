import { percentOf, pesos, validPhp } from '../../lib/fundraising'
import { validHref } from '../../lib/content'
import { useCallback, useEffect, useRef, useState } from 'react'
import { log, supabase } from '../../lib/supabase'
import { DEFAULT_PAYPAL_URL, downloadCsv, PAYPAL_RE } from '../../lib/util'
import { loadAdminSettings, saveSettings } from '../../lib/settings'
import { btn, btn2, Check, Field, inp, Msg, Note, RichEditor } from '../../components/ui'
const blankBudget = { category: '', planned: '', description: '' }
const blank = { title: '', description: '', cover_url: '', target: '', active: false, starts_on: '', ends_on: '' }
export default function CampaignsAdmin() {
  const [list, setList] = useState<any[]>([]), [f, setF] = useState<any>(blank), [edit, setEdit] = useState<string | null>(null), [m, setM] = useState<Note>(null), [pp, setPp] = useState(DEFAULT_PAYPAL_URL), [en, setEn] = useState(true), [showArch, setShowArch] = useState(false), [ms, setMs] = useState<Note>(null)
  const [sel, setSel] = useState<string | null>(null), [items, setItems] = useState<any[]>([]), [exp, setExp] = useState<any[]>([]), [m2, setM2] = useState<Note>(null)
  const [bi, setBi] = useState(blankBudget), [ex, setEx] = useState({ description: '', amount: '', item: '', date: new Date().toISOString().slice(0, 10), receipt: '' }), [eBi, setEBi] = useState<string | null>(null), [eEx, setEEx] = useState<string | null>(null), [tot, setTot] = useState<any>(null)
  const selected = useRef<string | null>(null)
  const request = useRef(0)
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('campaigns').select('*').order('created_at', { ascending: false })
    if (error) return setM({ t: 'err', s: error.message })
    setList(data)
  }, [])
  const loadSelected = useCallback(async () => {
    const id = selected.current
    if (!id) return
    const current = ++request.current
    const [budget, expenses, totals] = await Promise.all([
      supabase.from('campaign_budget_items').select('*').eq('campaign_id', id).order('created_at'),
      supabase.from('campaign_expenses').select('*').eq('campaign_id', id).order('paid_at', { ascending: false }),
      supabase.rpc('admin_campaign_totals'),
    ])
    if (selected.current !== id || current !== request.current) return
    const error = budget.error ?? expenses.error ?? totals.error
    if (error) return setM2({ t: 'err', s: error.message })
    setItems(budget.data ?? [])
    setExp(expenses.data ?? [])
    setTot((totals.data ?? []).find((row: any) => row.campaign_id === id) ?? null)
  }, [])
  useEffect(() => {
    load()
    loadAdminSettings().then(x => {
      if (typeof x.support_paypal_url === 'string') setPp(x.support_paypal_url)
      setEn(x.support_enabled !== false)
    })
  }, [load])
  useEffect(() => { void loadSelected() }, [sel, loadSelected])
  const save = async () => {
    if (!f.title.trim()) return setM({ t: 'err', s: 'Title required.' })
    if (f.cover_url && (!f.cover_url.trim().startsWith('https://') || !validHref(f.cover_url.trim()))) return setM({ t: 'err', s: 'Cover image URL must start with https://' })
    if (!validPhp(f.target || '0')) return setM({ t: 'err', s: 'Enter a valid peso target with up to two decimal places.' })
    if (f.starts_on && f.ends_on && f.starts_on > f.ends_on) return setM({ t: 'err', s: 'End date must be on or after the start date.' })
    const row = { title: f.title.trim(), description: f.description.trim() || null, cover_url: f.cover_url.trim() || null, target: Number(f.target || 0), starts_on: f.starts_on || null, ends_on: f.ends_on || null, active: f.active && !(edit && list.find(c => c.id === edit)?.archived) }
    const { error } = edit ? await supabase.from('campaigns').update(row).eq('id', edit) : await supabase.from('campaigns').insert(row)
    if (error) return setM({ t: 'err', s: error.message }); log(edit ? 'campaign updated' : 'campaign created', { title: row.title }); setF(blank); setEdit(null); setM({ t: 'ok', s: 'Saved.' }); load()
  }
  const del = async (c: any) => { if (!confirm('Delete campaign and its budget? Blocked if it has contributions or expenses.')) return
    const { error } = await supabase.from('campaigns').delete().eq('id', c.id); if (error) return setM({ t: 'err', s: 'Cannot delete (has contributions/expenses). Set inactive instead.' }); log('campaign deleted', { id: c.id }); if (selected.current === c.id) { selected.current = null; setSel(null) }; load() }
  const R = pesos
  const refresh = loadSelected
  const saveItem = async () => {
    if (!sel) return
     if (!bi.category.trim() || !validPhp(bi.planned || '0')) return setM2({ t: 'err', s: 'Category and a valid planned amount required.' })
    const row = { category: bi.category.trim(), planned: Number(bi.planned || 0), description: bi.description.trim() || null }
    const { error } = eBi ? await supabase.from('campaign_budget_items').update(row).eq('id', eBi).eq('campaign_id', sel) : await supabase.from('campaign_budget_items').insert({ campaign_id: sel, ...row })
    if (error) return setM2({ t: 'err', s: error.message }); log(eBi ? 'budget category updated' : 'budget category added', { id: eBi ?? undefined, title: row.category }); setBi(blankBudget); setEBi(null); setM2({ t: 'ok', s: 'Saved.' }); refresh() }
  const delItem = async (i: any) => { if (!confirm('Delete budget category? Its expenses are kept as uncategorized.')) return; const { error } = await supabase.from('campaign_budget_items').delete().eq('id', i.id); if (error) return setM2({ t: 'err', s: error.message }); log('budget category deleted', { id: i.id, title: i.category }); refresh() }
  const blankEx = { description: '', amount: '', item: '', date: new Date().toISOString().slice(0, 10), receipt: '' }
  const saveExp = async () => {
    if (!sel) return
     if (!ex.description.trim() || !validPhp(ex.amount) || Number(ex.amount) <= 0) return setM2({ t: 'err', s: 'Description and a valid amount required.' })
    const row = { description: ex.description.trim(), amount: Number(ex.amount), budget_item_id: ex.item || null, paid_at: ex.date, receipt_ref: ex.receipt.trim() || null }
    const { error } = eEx ? await supabase.from('campaign_expenses').update(row).eq('id', eEx).eq('campaign_id', sel) : await supabase.from('campaign_expenses').insert({ campaign_id: sel, ...row })
    if (error) return setM2({ t: 'err', s: error.message }); setEx(blankEx); setEEx(null); setM2({ t: 'ok', s: 'Saved.' }); refresh() }
  const delExp = async (e: any) => { if (!confirm('Delete this expense record? This is logged.')) return; const { error } = await supabase.from('campaign_expenses').delete().eq('id', e.id); if (error) return setM2({ t: 'err', s: error.message }); refresh() }
  const toggle = async (c: any, k: 'active' | 'archived') => { const v = !c[k]; if (k === 'archived' && v && !confirm('Archive this campaign? It will be hidden publicly; records are kept.')) return
    const { error } = await supabase.from('campaigns').update(k === 'archived' && v ? { archived: true, active: false } : k === 'active' && v ? { active: true, archived: false } : { [k]: v }).eq('id', c.id)
    if (error) return setM({ t: 'err', s: error.message }); log(`campaign ${k === 'archived' ? (v ? 'archived' : 'restored') : v ? 'activated' : 'deactivated'}`, { id: c.id, title: c.title }); load() }
  const exportCsv = async () => { const { data, error } = await supabase.rpc('admin_campaign_totals'); if (error) return setM({ t: 'err', s: error.message })
    downloadCsv('campaigns', list.map(x => { const r = (data ?? []).find((y: any) => y.campaign_id === x.id); return { title: x.title, status: x.archived ? 'archived' : x.active ? 'active' : 'inactive', target_php: x.target, gross_php: r?.gross ?? 0, fees_php: r?.fees ?? 0, net_php: r?.net ?? 0, expenses_php: r?.expenses ?? 0, remaining_php: r?.remaining ?? 0, pending_contributions: r?.pending ?? 0, created: x.created_at } })); log('campaigns exported') }
  const cur = list.find(c => c.id === sel)
  return <section className="border border-mist/30 p-4 mb-8"><h2 className="font-semibold mb-3">Shared PayPal link</h2>
    <p className="text-xs text-mist mb-2">One link used by every campaign's contribution button. Payments are matched to campaigns manually, never automatically.</p>
    <Field label="PayPal payment link"><input className={inp} value={pp} onChange={e => setPp(e.target.value)}/></Field>
    <Check label="Show the Support page on the site" checked={en} onChange={setEn}/>
    <button className={btn} onClick={async () => { if (!PAYPAL_RE.test(pp.trim())) return setMs({ t: 'err', s: 'Link must be an https paypal.com or paypal.me URL.' }); const e = await saveSettings({ support_paypal_url: pp.trim(), support_enabled: en }); setMs(e ? { t: 'err', s: e } : { t: 'ok', s: 'Saved.' }) }}>Save</button><Msg m={ms}/>
    <h2 className="font-semibold mt-8 mb-3">Fundraising campaigns (PHP)</h2>
    <Field label="Title"><input className={inp} value={f.title} onChange={e => setF({ ...f, title: e.target.value })}/></Field>
    <Field label="Description"><RichEditor rows={4} maxLength={3000} value={f.description} onChange={x => setF({ ...f, description: x })}/></Field>
    <Field label="Cover image URL"><input className={inp} value={f.cover_url} onChange={e => setF({ ...f, cover_url: e.target.value })}/></Field>
    <Field label="Funding target (PHP)"><input className={inp} inputMode="decimal" value={f.target} onChange={e => setF({ ...f, target: e.target.value })}/></Field>
    <div className="grid sm:grid-cols-2 gap-3">
      <Field label="Starts on (Philippine time, optional)"><input type="date" className={inp} value={f.starts_on} onChange={e => setF({ ...f, starts_on: e.target.value })}/></Field>
      <Field label="Ends on (inclusive, optional)"><input type="date" className={inp} value={f.ends_on} onChange={e => setF({ ...f, ends_on: e.target.value })}/></Field>
    </div>
    <Check label="Active (public during scheduled dates)" checked={f.active} onChange={v => setF({ ...f, active: v })}/>
    <button className={btn} onClick={save}>{edit ? 'Update campaign' : 'Create campaign'}</button> {edit && <button className={btn2} onClick={() => { setEdit(null); setF(blank) }}>Cancel</button>}<Msg m={m}/>
    <button className={btn2 + ' mt-4'} onClick={exportCsv}>Export campaigns CSV</button>
    <label className="ml-3 text-sm"><input type="checkbox" checked={showArch} onChange={e => setShowArch(e.target.checked)}/> Show archived</label>
    <ul className="mt-2 text-sm">{list.filter(c => showArch || !c.archived).map(c => <li key={c.id} className="border-t border-mist/20 py-2 flex flex-wrap gap-2 items-center"><span className="mr-auto">{c.title} · ₱{Number(c.target).toLocaleString()} · {c.archived ? 'Archived' : c.active ? 'Active' : 'Inactive'} · ref ALON-{c.id.slice(0, 6).toUpperCase()}</span>
      <button className={btn2} onClick={() => { setEdit(c.id); setF({ title: c.title, description: c.description ?? '', cover_url: c.cover_url ?? '', target: String(c.target), starts_on: c.starts_on ?? '', ends_on: c.ends_on ?? '', active: c.active }) }}>Edit</button>
      <button className={btn2} onClick={() => toggle(c, 'active')}>{c.active ? 'Deactivate' : 'Activate'}</button><button className={btn2} onClick={() => toggle(c, 'archived')}>{c.archived ? 'Restore' : 'Archive'}</button><button className={btn2} onClick={() => { if (sel !== c.id) { setItems([]); setExp([]); setTot(null); setBi(blankBudget); setEx(blankEx); setEBi(null); setEEx(null); setM2(null); selected.current = c.id; setSel(c.id) } }}>Budget &amp; expenses</button><button className={btn2} onClick={() => del(c)}>Delete</button></li>)}</ul>
    {cur && <div className="mt-4 border-t border-mist/30 pt-4"><h3 className="font-semibold mb-2">{cur.title}: budget &amp; expenses</h3>
      {tot && <p className="text-sm text-mist mb-3">Gross {R(tot.gross)} − fees {R(tot.fees)} = net {R(tot.net)} · expenses {R(tot.expenses)} · <span className={`font-semibold ${Number(tot.remaining) < 0 ? 'text-red-400' : 'text-sand'}`}>remaining {R(tot.remaining)}</span> · progress {Math.round(percentOf(tot.gross, cur.target))}% · {tot.pending} pending</p>}
      <Field label="Public allocation description"><RichEditor rows={3} maxLength={3000} value={bi.description} onChange={description => setBi({ ...bi, description })}/></Field>
      <div className="grid sm:grid-cols-3 gap-3"><Field label="Category"><input className={inp} value={bi.category} onChange={e => setBi({ ...bi, category: e.target.value })}/></Field>
        <Field label="Planned (PHP)"><input className={inp} inputMode="decimal" value={bi.planned} onChange={e => setBi({ ...bi, planned: e.target.value })}/></Field>
        <div className="self-end pb-3"><button className={btn} onClick={saveItem}>{eBi ? 'Update category' : 'Add category'}</button>{eBi && <button className={btn2 + ' ml-2'} onClick={() => { setEBi(null); setBi(blankBudget) }}>Cancel</button>}</div></div>
      <div className="overflow-x-auto mb-4"><table className="w-full text-sm text-left"><thead className="text-mist"><tr><th className="py-1">Category</th><th>Planned</th><th>Actual</th><th>Over/(under)</th><th/></tr></thead><tbody>
        {items.map(i => { const sp = exp.filter(e => e.budget_item_id === i.id).reduce((a, e) => a + +e.amount, 0); const v = sp - Number(i.planned); return <tr key={i.id} className="border-t border-mist/20"><td className="py-1">{i.category}</td><td>{R(i.planned)}{cur.target > 0 && ` · ${percentOf(i.planned, cur.target).toFixed(1)}%`}</td><td>{R(sp)}</td><td className={v > 0 ? 'text-red-400' : ''}>{v > 0 ? '+' : ''}{R(v)}</td>
          <td className="whitespace-nowrap"><button className={btn2} onClick={() => { setEBi(i.id); setBi({ category: i.category, planned: String(i.planned), description: i.description ?? '' }) }}>Edit</button> <button className={btn2} onClick={() => delItem(i)}>Delete</button></td></tr> })}
        {(() => { const pl = items.reduce((a, i) => a + +i.planned, 0), un = exp.filter(e => !e.budget_item_id).reduce((a, e) => a + +e.amount, 0), all = exp.reduce((a, e) => a + +e.amount, 0)
          return <>{un > 0 && <tr className="border-t border-mist/20"><td className="py-1">Uncategorized</td><td>—</td><td>{R(un)}</td><td/><td/></tr>}<tr className="border-t border-mist/40 font-semibold"><td className="py-1">Total</td><td>{R(pl)}{cur.target > 0 && ` · ${percentOf(pl, cur.target).toFixed(1)}%`}{pl > Number(cur.target) && <p className="text-red-400">Over target</p>}</td><td>{R(all)}</td><td className={all > pl ? 'text-red-400' : ''}>{all > pl ? '+' : ''}{R(all - pl)}</td><td/></tr></> })()}</tbody></table></div>
      <div className="grid sm:grid-cols-3 gap-3"><Field label="Expense (paid)"><input className={inp} value={ex.description} onChange={e => setEx({ ...ex, description: e.target.value })}/></Field>
        <Field label="Amount (PHP)"><input className={inp} inputMode="decimal" value={ex.amount} onChange={e => setEx({ ...ex, amount: e.target.value })}/></Field>
        <Field label="Category"><select className={inp} value={ex.item} onChange={e => setEx({ ...ex, item: e.target.value })}><option value="">Uncategorized</option>{items.map(i => <option key={i.id} value={i.id}>{i.category}</option>)}</select></Field>
        <Field label="Date paid"><input className={inp} type="date" value={ex.date} onChange={e => setEx({ ...ex, date: e.target.value })}/></Field>
        <Field label="Receipt reference (private)"><input className={inp} maxLength={200} value={ex.receipt} onChange={e => setEx({ ...ex, receipt: e.target.value })}/></Field></div>
      <button className={btn} onClick={saveExp}>{eEx ? 'Update expense' : 'Record expense'}</button>{eEx && <button className={btn2 + ' ml-2'} onClick={() => { setEEx(null); setEx(blankEx) }}>Cancel</button>}<Msg m={m2}/>
      <ul className="text-sm mt-3">{exp.map(e => <li key={e.id} className="flex flex-wrap gap-2 py-1 border-t border-mist/20"><span className="mr-auto break-words">{e.paid_at} · {e.description} · {R(e.amount)}{e.receipt_ref ? ` · receipt: ${e.receipt_ref}` : ''}</span>
        <button className={btn2} onClick={() => { setEEx(e.id); setEx({ description: e.description, amount: String(e.amount), item: e.budget_item_id ?? '', date: e.paid_at, receipt: e.receipt_ref ?? '' }) }}>Edit</button><button className={btn2} onClick={() => delExp(e)}>Delete</button></li>)}</ul></div>}
  </section>
}
