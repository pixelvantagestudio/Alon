import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { downloadCsv } from '../../lib/util'
import { btn2, inp } from '../../components/ui'
type L = { id: number; admin_email: string | null; admin_id: string | null; action: string; record: string | null; detail: any; created_at: string }
export default function Activity() {
  const [rows, setRows] = useState<L[] | null>(null), [err, setErr] = useState(''), [q, setQ] = useState(''), [who, setWho] = useState('all'), [from, setFrom] = useState('')
  useEffect(() => { supabase.from('activity_log').select('*').order('created_at', { ascending: false }).limit(1000).then(({ data, error }) => error ? setErr(error.message) : setRows(data as L[])) }, [])
  const admins = Array.from(new Set((rows ?? []).map(r => r.admin_email ?? r.admin_id ?? '—')))
  const list = (rows ?? []).filter(r => (who === 'all' || (r.admin_email ?? r.admin_id ?? '—') === who) && (!from || r.created_at >= from) &&
    (!q || (r.action + (r.record ?? '') + (r.admin_email ?? '') + JSON.stringify(r.detail ?? '')).toLowerCase().includes(q.toLowerCase())))
  return <><div className="flex flex-wrap items-center gap-3 mb-4"><h1 className="text-3xl font-bold mr-auto">Activity Log</h1>
    <button className={btn2} onClick={() => downloadCsv('activity-log', list.map(r => ({ time: r.created_at, admin: r.admin_email ?? r.admin_id, action: r.action, record: r.record })))}>Export CSV</button></div>
    <p className="text-sm text-mist mb-4">Admin-only. Shows the latest 1,000 actions. Passwords and payment credentials are never logged.</p>
    <div className="flex flex-wrap gap-3 mb-4"><input className={inp + ' !w-64'} placeholder="Search action or record" value={q} onChange={e => setQ(e.target.value)}/>
      <select className={inp + ' !w-auto'} value={who} onChange={e => setWho(e.target.value)} aria-label="Administrator"><option value="all">All admins</option>{admins.map(a => <option key={a}>{a}</option>)}</select>
      <input className={inp + ' !w-auto'} type="date" value={from} onChange={e => setFrom(e.target.value)} aria-label="From date"/></div>
    {err ? <p className="text-red-400" role="alert">{err}</p> : !rows ? <p className="text-mist">Loading…</p> : !list.length ? <p className="text-mist">No matching activity.</p>
      : <div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead className="text-mist"><tr><th className="py-2">When</th><th>Admin</th><th>Action</th><th>Record</th></tr></thead>
        <tbody>{list.map(r => <tr key={r.id} className="border-t border-mist/20 align-top"><td className="py-2 whitespace-nowrap">{new Date(r.created_at).toLocaleString()}</td><td>{r.admin_email ?? (r.admin_id ? r.admin_id.slice(0, 8) : '—')}</td><td>{r.action}</td><td className="break-all">{r.record ?? '—'}</td></tr>)}</tbody></table></div>}</>
}
