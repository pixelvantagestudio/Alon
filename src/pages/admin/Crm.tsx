import { ReactNode, useCallback, useEffect, useState } from 'react'
import { log, supabase } from '../../lib/supabase'
import { downloadCsv, isEmail, isHttps } from '../../lib/util'
import { label } from '../../lib/biz'
import { btn, btn2, Field, inp, Msg, Note } from '../../components/ui'
export type F = { k: string; label: string; t: 'text' | 'area' | 'date' | 'num' | 'select' | 'multi' | 'url' | 'email'; opts?: string[]; req?: boolean; hint?: string }
type R = Record<string, any>
export const today = () => new Date().toISOString().slice(0, 10)
const inDays = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10)
/** Private communication history / meeting notes (admin only, table biz_notes). */
export function NotesPanel({ entity, id }: { entity: string; id: string }) {
  const [rows, setRows] = useState<R[]>([]), [f, setF] = useState({ kind: 'note', body: '', occurred_on: today() }), [m, setM] = useState<Note>(null)
  const load = useCallback(async () => { const { data, error } = await supabase.from('biz_notes').select('*').eq('entity', entity).eq('entity_id', id).order('occurred_on', { ascending: false }).order('created_at', { ascending: false }); if (error) setM({ t: 'err', s: error.message }); else setRows(data ?? []) }, [entity, id])
  useEffect(() => { load() }, [load])
  const add = async () => { if (!f.body.trim()) return setM({ t: 'err', s: 'Write something first.' }); const { error } = await supabase.from('biz_notes').insert({ entity, entity_id: id, kind: f.kind, body: f.body.trim(), occurred_on: f.occurred_on || today() })
    if (error) return setM({ t: 'err', s: error.message }); log(`${entity} note added`, { id }); setF({ ...f, body: '' }); setM({ t: 'ok', s: 'Added.' }); load() }
  const del = async (n: R) => { if (!confirm('Delete this entry?')) return; const { error } = await supabase.from('biz_notes').delete().eq('id', n.id); if (error) return setM({ t: 'err', s: error.message }); log(`${entity} note deleted`, { id }); load() }
  return <div className="mt-6"><h3 className="font-semibold mb-2">Communication history and meeting notes (private)</h3>
    <div className="flex flex-wrap gap-2 mb-2"><select className={inp + ' !w-auto'} aria-label="Type" value={f.kind} onChange={e => setF({ ...f, kind: e.target.value })}>{['note', 'meeting', 'email', 'call', 'message', 'other'].map(k => <option key={k}>{k}</option>)}</select>
      <input className={inp + ' !w-auto'} type="date" aria-label="Date" value={f.occurred_on} onChange={e => setF({ ...f, occurred_on: e.target.value })}/></div>
    <textarea className={inp} rows={3} maxLength={4000} aria-label="Note" placeholder="What was discussed or sent" value={f.body} onChange={e => setF({ ...f, body: e.target.value })}/>
    <button className={btn2 + ' mt-2'} onClick={add}>Add entry</button><Msg m={m}/>
    <ul className="mt-3 space-y-2 text-sm">{rows.map(n => <li key={n.id} className="border-t border-mist/20 pt-2"><span className="text-mist">{n.occurred_on} · {n.kind}</span> <button className="text-xs underline text-mist ml-2" onClick={() => del(n)}>delete</button><p className="whitespace-pre-wrap break-words">{n.body}</p></li>)}{!rows.length && <li className="text-mist">No entries yet.</li>}</ul></div>
}
export default function Crm({ title, intro, table, entity, fields, statuses, nameKey, cols, head, extra, validate, blank }: {
  title: string; intro: string; table: string; entity: string; fields: F[]; statuses: string[]; nameKey: string; cols: (r: R) => string; blank: R
  head?: (rows: R[]) => ReactNode; extra?: (r: R) => ReactNode; validate?: (f: R) => string | null }) {
  const [rows, setRows] = useState<R[] | null>(null), [f, setF] = useState<R>(blank), [edit, setEdit] = useState<string | null>(null), [open, setOpen] = useState(false), [m, setM] = useState<Note>(null)
  const [q, setQ] = useState(''), [fs, setFs] = useState('active'), [fu, setFu] = useState(false)
  const load = useCallback(async () => { const { data, error } = await supabase.from(table).select('*').order('created_at', { ascending: false }).limit(3000); if (error) { setM({ t: 'err', s: error.message }); setRows([]) } else setRows(data ?? []) }, [table])
  useEffect(() => { load() }, [load])
  const save = async () => {
    const body: R = {}
    for (const d of fields) { const x = f[d.k]; const s = typeof x === 'string' ? x.trim() : x
      if (d.req && (s == null || s === '' || (Array.isArray(s) && !s.length))) return setM({ t: 'err', s: `${d.label} is required.` })
      if (d.t === 'email' && !isEmail(s)) return setM({ t: 'err', s: 'Enter a valid email address.' })
      if (d.t === 'url' && s && !isHttps(s)) return setM({ t: 'err', s: `${d.label} must start with https://` })
      if (d.t === 'num' && s !== '' && s != null && !(Number(s) >= 0 && Number(s) <= 1e12)) return setM({ t: 'err', s: `${d.label} must be a number, 0 or more.` })
      body[d.k] = d.t === 'multi' ? (s ?? []) : d.t === 'num' ? (s === '' || s == null ? null : Number(s)) : s === '' || s == null ? null : s }
    const v = validate?.(body); if (v) return setM({ t: 'err', s: v })
    if (body.status === 'archived') body.archived = true
    const { error } = edit ? await supabase.from(table).update(body).eq('id', edit) : await supabase.from(table).insert(body)
    if (error) return setM({ t: 'err', s: error.message.includes('currency') ? 'Choose a valid currency.' : error.message })
    setM({ t: 'ok', s: 'Saved.' }); if (!edit) { setF(blank); setOpen(false) } load() }
  const flag = async (r: R, archived: boolean) => { const patch: R = { archived }; if (!archived && r.status === 'archived') patch.status = statuses[1]
    const { error } = await supabase.from(table).update(patch).eq('id', r.id); if (error) return setM({ t: 'err', s: error.message }); setM({ t: 'ok', s: archived ? 'Archived.' : 'Restored.' }); load() }
  const del = async (r: R) => { if (!confirm(`Permanently delete "${r[nameKey]}" and its notes? Prefer Archive.`)) return; const { error } = await supabase.from(table).delete().eq('id', r.id)
    if (error) return setM({ t: 'err', s: error.message }); await supabase.from('biz_notes').delete().eq('entity', entity).eq('entity_id', r.id); setM({ t: 'ok', s: 'Deleted.' }); if (edit === r.id) { setEdit(null); setOpen(false) } load() }
  const soon = inDays(14), list = (rows ?? []).filter(r => (fs === 'all' ? true : fs === 'active' ? !r.archived : fs === 'archived' ? r.archived : r.status === fs && !r.archived)
    && (!fu || (r.follow_up_date && r.follow_up_date <= soon)) && (!q || JSON.stringify(Object.values(r)).toLowerCase().includes(q.toLowerCase())))
  const exp = () => { if (!list.length) return setM({ t: 'err', s: 'Nothing to export.' }); downloadCsv(entity + '-records', list.map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v])))); log(`${entity} records exported`, { title: `${list.length} rows` }) }
  const cur = rows?.find(r => r.id === edit)
  return <div><div className="flex flex-wrap items-center gap-3 mb-2"><h1 className="text-3xl font-bold mr-auto">{title}</h1><button className={btn2} onClick={exp}>Export CSV</button>
    <button className={btn} onClick={() => { setEdit(null); setF(blank); setOpen(true); setM(null) }}>Add manually</button></div><p className="text-sm text-mist mb-4">{intro}</p>
    {rows && head?.(rows)}
    {open && <div className="border border-mist/30 p-4 mb-6 max-w-3xl"><h2 className="font-semibold mb-3">{edit ? `Edit: ${cur?.[nameKey] ?? ''}` : 'New record'}</h2>
      <div className="grid gap-x-4 sm:grid-cols-2">{fields.map(d => <div key={d.k} className={d.t === 'area' || d.t === 'multi' ? 'sm:col-span-2' : ''}><Field label={d.label + (d.req ? ' *' : '')} hint={d.hint}>
        {d.t === 'area' ? <textarea className={inp} rows={4} maxLength={8000} value={f[d.k] ?? ''} onChange={e => setF({ ...f, [d.k]: e.target.value })}/>
          : d.t === 'select' ? <select className={inp} value={f[d.k] ?? ''} onChange={e => setF({ ...f, [d.k]: e.target.value })}>{!d.req && <option value="">—</option>}{d.opts!.map(o => <option key={o} value={o}>{label(o)}</option>)}</select>
            : d.t === 'multi' ? <div className="flex flex-wrap gap-3">{d.opts!.map(o => <label key={o} className="text-sm flex gap-1"><input type="checkbox" checked={(f[d.k] ?? []).includes(o)} onChange={e => setF({ ...f, [d.k]: e.target.checked ? [...(f[d.k] ?? []), o] : (f[d.k] ?? []).filter((x: string) => x !== o) })}/>{label(o)}</label>)}</div>
              : <input className={inp} type={d.t === 'date' ? 'date' : d.t === 'email' ? 'email' : 'text'} inputMode={d.t === 'num' ? 'decimal' : undefined} value={f[d.k] ?? ''} onChange={e => setF({ ...f, [d.k]: e.target.value })}/>}</Field></div>)}</div>
      <button className={btn} onClick={save}>{edit ? 'Update' : 'Add'}</button><button className={btn2 + ' ml-3'} onClick={() => { setOpen(false); setEdit(null) }}>Close</button><Msg m={m}/>
      {edit && cur && <>{extra?.(cur)}<NotesPanel entity={entity} id={edit}/></>}</div>}
    {!open && <Msg m={m}/>}
    <div className="flex flex-wrap gap-3 mb-3"><input className={inp + ' !w-56'} placeholder="Search" aria-label="Search" value={q} onChange={e => setQ(e.target.value)}/>
      <select className={inp + ' !w-auto'} aria-label="Status filter" value={fs} onChange={e => setFs(e.target.value)}><option value="active">Active (not archived)</option><option value="all">All</option><option value="archived">Archived only</option>{statuses.filter(s => s !== 'archived').map(s => <option key={s} value={s}>{label(s)}</option>)}</select>
      <label className="text-sm flex items-center gap-2"><input type="checkbox" checked={fu} onChange={e => setFu(e.target.checked)}/>Follow-up due within 14 days</label></div>
    {!rows ? <p className="text-mist">Loading…</p> : !list.length ? <p className="text-mist">No records{q || fs !== 'active' || fu ? ' match' : ' yet'}.</p> :
      <ul className="space-y-2">{list.map(r => <li key={r.id} className="border border-mist/30 p-3 flex flex-wrap items-center gap-2"><div className="mr-auto min-w-0"><p className="font-semibold break-words">{r[nameKey]}</p>
        <p className="text-xs text-mist break-words">{label(r.status)}{r.archived ? ' · archived' : ''} · {cols(r)}{r.follow_up_date ? ` · follow-up ${r.follow_up_date}` : ''} · {r.source === 'public' ? 'public form' : 'manual'}</p></div>
        <button className={btn2} onClick={() => { setEdit(r.id); setF({ ...blank, ...Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v ?? blank[k] ?? ''])) }); setOpen(true); setM(null); scrollTo({ top: 0 }) }}>Open</button>
        {r.archived ? <button className={btn2} onClick={() => flag(r, false)}>Restore</button> : <button className={btn2} onClick={() => flag(r, true)}>Archive</button>}<button className={btn2} onClick={() => del(r)}>Delete</button></li>)}</ul>}</div>
}
