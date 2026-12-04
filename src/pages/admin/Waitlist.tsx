import { useCallback, useEffect, useState } from 'react'
import { log, supabase } from '../../lib/supabase'
import { downloadCsv } from '../../lib/util'
import { btn2, inp, Msg, Note } from '../../components/ui'
type L = { id: string; name: string | null; email: string; referral_source: string | null; created_at: string }
export default function Waitlist() {
  const [rows, setRows] = useState<L[]>([]), [q, setQ] = useState(''), [sort, setSort] = useState('new'), [m, setM] = useState<Note>(null)
  const load = useCallback(async () => { const { data, error } = await supabase.from('listener_waitlist').select('id,name,email,referral_source,created_at').order('created_at', { ascending: false }).limit(5000)
    if (error) setM({ t: 'err', s: error.message }); else setRows(data as L[]) }, [])
  useEffect(() => { load() }, [load])
  const del = async (r: L) => { if (!confirm(`Remove ${r.email}?`)) return
    const { error } = await supabase.from('listener_waitlist').delete().eq('id', r.id)
    if (error) return setM({ t: 'err', s: error.message }); log('waitlist entry deleted', { id: r.id }); load() }
  const list = rows.filter(r => !q || (r.email + (r.name ?? '')).toLowerCase().includes(q.toLowerCase())).sort((a, b) => sort === 'old' ? a.created_at.localeCompare(b.created_at) : sort === 'email' ? a.email.localeCompare(b.email) : b.created_at.localeCompare(a.created_at))
  return <><div className="flex flex-wrap items-center gap-3 mb-4"><h1 className="text-3xl font-bold mr-auto">Listener Waitlist ({rows.length})</h1>
    <button className={btn2} onClick={() => downloadCsv('listener-waitlist', list.map(r => ({ name: r.name, email: r.email, source: r.referral_source, joined: r.created_at })))}>Export CSV</button></div>
    <div className="flex flex-wrap gap-3 mb-4"><input className={inp + ' !w-64'} placeholder="Search" value={q} onChange={e => setQ(e.target.value)}/><select className={inp + ' !w-auto'} aria-label="Sort" value={sort} onChange={e => setSort(e.target.value)}><option value="new">Newest first</option><option value="old">Oldest first</option><option value="email">Email A–Z</option></select></div><Msg m={m}/>
    {!list.length ? <p className="text-mist">No entries.</p> : <div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead className="text-mist"><tr><th className="py-2">Name</th><th>Email</th><th>Source</th><th>Joined</th><th/></tr></thead>
      <tbody>{list.map(r => <tr key={r.id} className="border-t border-mist/20"><td className="py-2">{r.name}</td><td>{r.email}</td><td>{r.referral_source}</td><td>{new Date(r.created_at).toLocaleDateString()}</td>
        <td><button className={btn2} onClick={() => del(r)}>Delete</button></td></tr>)}</tbody></table></div>}</>
}
