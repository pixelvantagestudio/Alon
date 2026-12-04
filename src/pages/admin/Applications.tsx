import ArtistSupportAdmin from './ArtistSupportAdmin'
import FoundingSettings from './FoundingSettings'
import FoundingProfile, { Profile } from './FoundingProfile'
import { useCallback, useEffect, useState } from 'react'
import { log, supabase } from '../../lib/supabase'
import { downloadCsv, isHttps } from '../../lib/util'
import { btn2, inp, Msg, Note } from '../../components/ui'
type App = { id: string; artist_name: string; artist_type: string; email: string; genre: string; bio: string; music_links: string[]; instagram_url: string | null; tiktok_url: string | null
  facebook_url: string | null; other_links: string[]; status: string; is_founding: boolean; admin_notes: string | null; archived: boolean; referral_source: string | null; marketing_consent: boolean; created_at: string; public_listing: boolean; photo_path: string | null; public_profile: Profile | null }
const Link = ({ u }: { u: string | null }) => u && isHttps(u) ? <a className="block text-foam underline break-all" href={u} target="_blank" rel="noopener noreferrer nofollow">{u}</a> : null
export default function Applications({ founding = false }: { founding?: boolean }) {
  const [rows, setRows] = useState<App[]>([]), [filter, setFilter] = useState(founding ? 'approved' : 'pending'), [q, setQ] = useState(''), [open, setOpen] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [m, setM] = useState<Note>(null), [showArch, setShowArch] = useState(false)
  const load = useCallback(async () => {
    const all: App[] = []
    const pageSize = 500
    for (let offset = 0; ; offset += pageSize) {
      const query = supabase.from('artist_applications').select('*').order('created_at', { ascending: false }).order('id')
      if (founding) query.or('status.eq.approved,is_founding.eq.true')
      const { data, error } = await query.range(offset, offset + pageSize - 1)
      if (error) { setM({ t: 'err', s: error.message }); return }
      all.push(...data as App[])
      if (data.length < pageSize) break
    }
    setRows(all)
    setLoaded(true)
  }, [founding])
  useEffect(() => { load() }, [load])
  const act = async (a: App, patch: Partial<App>, what: string) => {
    const { error } = await supabase.from('artist_applications').update(patch).eq('id', a.id).select('id').single()
    if (error) return setM({ t: 'err', s: error.message })
    log(what, { id: a.id, artist: a.artist_name }); setM({ t: 'ok', s: `${a.artist_name}: ${what}` }); load()
  }
  const correct = async (artist: App, value: boolean) => {
    const reason = prompt(value ? 'Reason for granting founding status as a correction' : 'Reason for removing founding status as a correction')
    if (!reason?.trim()) return
    const { error } = await supabase.rpc('correct_founding_artist', { p_id: artist.id, p_founding: value, p_reason: reason })
    if (error) return setM({ t: 'err', s: error.message })
    setM({ t: 'ok', s: 'Founding status corrected and logged.' })
    void load()
  }
  const fc = rows.filter(r => r.is_founding && r.status === 'approved' && !r.archived).length
  const list = rows.filter(r => (showArch || !r.archived) && (founding ? (r.status === 'approved' || r.is_founding) : filter === 'all' || r.status === filter) &&
    (!q || (r.artist_name + r.email + r.genre).toLowerCase().includes(q.toLowerCase())))
  return <><div className="flex flex-wrap items-center gap-3 mb-4"><h1 className="text-3xl font-bold mr-auto">{founding ? loaded ? `Founding Artists (${fc})` : 'Founding Artists' : 'Artist Applications'}</h1>
    <button className={btn2} onClick={() => downloadCsv('artist-applications', rows.map(r => ({ name: r.artist_name, type: r.artist_type, email: r.email, genre: r.genre, status: r.status, founding: r.is_founding,
      music: r.music_links, instagram: r.instagram_url, tiktok: r.tiktok_url, facebook: r.facebook_url, referral: r.referral_source, applied: r.created_at })))}>Export CSV</button></div>
    {founding && <FoundingSettings/>}
    <div className="flex flex-wrap gap-3 mb-4">{!founding && <select className={inp + ' !w-auto'} value={filter} onChange={e => setFilter(e.target.value)} aria-label="Status">
      {['pending', 'approved', 'waitlisted', 'rejected', 'all'].map(s => <option key={s}>{s}</option>)}</select>}
      <input className={inp + ' !w-64'} placeholder="Search name, email, genre" value={q} onChange={e => setQ(e.target.value)}/>
      <label className="text-sm flex items-center gap-2"><input type="checkbox" checked={showArch} onChange={e => setShowArch(e.target.checked)}/>Show archived</label></div>
    {founding && <p className="mb-3 text-sm text-mist">Expand an artist to edit their public profile and listing permission.</p>}
    <Msg m={m}/>{loaded && !list.length && <p className="text-mist">Nothing here.</p>}{!loaded && !m && <p className="text-mist">Loading applications…</p>}
    <ul className="space-y-3">{list.map(a => <li key={a.id} className="border border-mist/30 p-4">
      <div className="flex flex-wrap items-center gap-2"><button className="font-semibold text-left" onClick={() => setOpen(open === a.id ? null : a.id)} aria-expanded={open === a.id}>{a.artist_name}</button>
        <span className="text-xs text-mist">{a.artist_type} · {a.genre} · {a.email}</span>
        <span className="text-xs border border-mist/40 px-2">{a.status}</span>{a.is_founding && <span className="text-xs bg-teal px-2">Founding</span>}{a.archived && <span className="text-xs text-mist">archived</span>}</div>
      <div className="mt-3 flex flex-wrap gap-2">
        {!founding && a.status !== 'approved' && <button className={btn2} onClick={() => act(a, { status: 'approved' }, 'approved')}>Approve</button>}
        {a.is_founding ? <button className={btn2} onClick={() => void correct(a, false)}>Correct: remove founding status</button>
          : a.status === 'approved' && <button className={btn2} onClick={() => void correct(a, true)}>Correct: grant founding status</button>}
        {!founding && a.status !== 'waitlisted' && <button className={btn2} onClick={() => act(a, { status: 'waitlisted' }, 'waitlisted')}>Waitlist</button>}
        {!founding && a.status !== 'rejected' && <button className={btn2} onClick={() => act(a, { status: 'rejected' }, 'rejected')}>Reject</button>}
        <button className={btn2} onClick={() => act(a, { archived: !a.archived }, a.archived ? 'unarchived' : 'archived')}>{a.archived ? 'Unarchive' : 'Archive'}</button></div>
      {open === a.id && <div className="mt-4 text-sm space-y-2 border-t border-mist/20 pt-3">
        <p className="whitespace-pre-wrap">{a.bio}</p>
        <div>{(a.music_links ?? []).map(u => <Link key={u} u={u}/>)}<Link u={a.instagram_url}/><Link u={a.tiktok_url}/><Link u={a.facebook_url}/>{(a.other_links ?? []).map(u => <Link key={u} u={u}/>)}</div>
        <p className="text-mist">Applied {new Date(a.created_at).toLocaleString()} · Marketing consent: {a.marketing_consent ? 'yes' : 'no'}{a.referral_source ? ` · Source: ${a.referral_source}` : ''}</p>
        {a.status === 'approved' && <FoundingProfile id={a.id} listed={a.public_listing} reload={() => void load()} initial={a.public_profile ?? {
          name: a.artist_name, genre: a.genre, bio: a.bio, photo: a.photo_path?.startsWith('https://') ? a.photo_path : '', label: '',
          links: [a.instagram_url, a.tiktok_url, a.facebook_url, ...(a.music_links ?? []), ...(a.other_links ?? [])].filter((url): url is string => Boolean(url)),
        }}/>}
        {a.status === 'approved' && <ArtistSupportAdmin key={a.id} artistId={a.id} listed={a.public_listing && !a.archived}/>}
        <Notes a={a} save={n => act(a, { admin_notes: n || null }, 'notes saved')}/></div>}
    </li>)}</ul></>
}
function Notes({ a, save }: { a: App; save: (n: string) => void }) {
  const [n, setN] = useState(a.admin_notes ?? '')
  return <div><textarea className={inp} rows={2} maxLength={1000} placeholder="Private admin notes" value={n} onChange={e => setN(e.target.value)}/><button className={btn2 + ' mt-2'} onClick={() => save(n)}>Save notes</button></div>
}
