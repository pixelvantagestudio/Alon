import { useCallback, useEffect, useState } from 'react'
import { log, supabase } from '../../lib/supabase'
import { downloadCsv } from '../../lib/util'
import { btn2, inp, Msg, Note } from '../../components/ui'
type I = { id: string; name: string; email: string; subject: string; category: string; message: string; status: string; created_at: string; copyright_notice: { work: string; location: string; authority: string; good_faith: boolean } | null }
export default function Inquiries() {
  const [rows, setRows] = useState<I[]>([]), [fs, setFs] = useState('active'), [q, setQ] = useState(''), [open, setOpen] = useState<string | null>(null), [m, setM] = useState<Note>(null), [sort, setSort] = useState('new'), [category, setCategory] = useState('all')
  const load = useCallback(async () => { const { data, error } = await supabase.from('inquiries').select('*').order('created_at', { ascending: false }).limit(2000); if (error) setM({ t: 'err', s: error.message }); else setRows(data as I[]) }, [])
  useEffect(() => { load() }, [load])
  const set = async (r: I, status: string) => { const { error } = await supabase.from('inquiries').update({ status }).eq('id', r.id)
    if (error) return setM({ t: 'err', s: error.message }); log(`inquiry marked ${status}`, { id: r.id }); setM({ t: 'ok', s: `Marked ${status}.` }); load() }
  const toggle = (r: I) => { setOpen(open === r.id ? null : r.id); if (open !== r.id && r.status === 'unread') set(r, 'read') }
  const del = async (r: I) => { if (!confirm('Permanently delete this inquiry?')) return; const { error } = await supabase.from('inquiries').delete().eq('id', r.id)
    if (error) return setM({ t: 'err', s: error.message }); log('inquiry deleted', { id: r.id }); setM({ t: 'ok', s: 'Deleted.' }); load() }
  const list = rows.filter(r => (category === 'all' || r.category === category) && (fs === 'all' ? true : fs === 'active' ? r.status !== 'archived' : r.status === fs) && (!q || (r.name + r.email + r.subject + r.message).toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => sort === 'old' ? a.created_at.localeCompare(b.created_at) : b.created_at.localeCompare(a.created_at))
  const unread = rows.filter(r => r.status === 'unread').length
  return <><div className="flex flex-wrap items-center gap-3 mb-4"><h1 className="text-3xl font-bold mr-auto">Inquiries ({unread} unread)</h1>
    <button className={btn2} onClick={() => downloadCsv('inquiries', list.map(r => ({ received: r.created_at, name: r.name, email: r.email, category: r.category, subject: r.subject, status: r.status, message: r.message, reported_work: r.copyright_notice?.work, reported_location: r.copyright_notice?.location, reporter_authority: r.copyright_notice?.authority, good_faith_confirmed: r.copyright_notice?.good_faith })))}>Export CSV</button></div>
    <div className="flex flex-wrap gap-3 mb-4"><select className={inp + ' !w-auto'} value={fs} onChange={e => setFs(e.target.value)} aria-label="Status">{['active', 'unread', 'read', 'resolved', 'archived', 'all'].map(s => <option key={s}>{s}</option>)}</select>
      <select className={inp + ' !w-auto'} value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort"><option value="new">Newest first</option><option value="old">Oldest first</option></select>
      <select className={inp + ' !w-auto'} value={category} onChange={e => setCategory(e.target.value)} aria-label="Inquiry category">
        <option value="all">All categories</option><option value="privacy">Privacy inquiries</option><option value="copyright">Copyright complaints</option>
      </select>
      <input className={inp + ' !w-64'} placeholder="Search" value={q} onChange={e => setQ(e.target.value)}/></div><Msg m={m}/>
    {!list.length && <p className="text-mist">No inquiries.</p>}
    <ul className="space-y-3">{list.map(r => <li key={r.id} className="border border-mist/30 p-4"><div className="flex flex-wrap items-center gap-2">
      <button className={`text-left ${r.status === 'unread' ? 'font-bold' : 'font-semibold'}`} aria-expanded={open === r.id} onClick={() => toggle(r)}>{r.subject}</button>
      <span className="text-xs text-mist">{r.name} · {r.email} · {r.category.replace('_', ' ')} · {new Date(r.created_at).toLocaleString()}</span><span className="text-xs border border-mist/40 px-2">{r.status}</span></div>
      {open === r.id && <><p className="mt-3 whitespace-pre-wrap break-words text-sm">{r.message}</p>
        {r.copyright_notice && <dl className="mt-3 text-sm whitespace-pre-wrap break-words">
          <dt className="font-semibold">Reported work</dt><dd>{r.copyright_notice.work}</dd>
          <dt className="font-semibold">Reported location</dt><dd>{r.copyright_notice.location}</dd>
          <dt className="font-semibold">Claimed authority</dt><dd>{r.copyright_notice.authority}</dd>
          <dt className="font-semibold">Good faith confirmed</dt><dd>{r.copyright_notice.good_faith ? 'Yes' : 'No'}</dd>
        </dl>}
        <div className="mt-3 flex flex-wrap gap-2">
        <a className={btn2} href={`mailto:${r.email}?subject=${encodeURIComponent('Re: ' + r.subject)}`}>Reply by email</a>
        {r.status !== 'unread' && <button className={btn2} onClick={() => set(r, 'unread')}>Mark unread</button>}{r.status !== 'read' && <button className={btn2} onClick={() => set(r, 'read')}>Mark read</button>}
        {r.status !== 'resolved' && <button className={btn2} onClick={() => set(r, 'resolved')}>Resolve</button>}{r.status !== 'archived' && <button className={btn2} onClick={() => set(r, 'archived')}>Archive</button>}
        <button className={btn2} onClick={() => del(r)}>Delete</button></div></>}</li>)}</ul></>
}
